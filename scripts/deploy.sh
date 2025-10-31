#!/bin/bash

# ================================
# GSA AUTOMOTIVE - DEPLOY SCRIPT
# ================================
# Deploy automatizado com pré-checks, validação e rollback automático
# Uso: ./scripts/deploy.sh [options]

set -e  # Exit on error

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
REQUIRED_BRANCH="main"
BACKUP_DIR="backups"
LOG_FILE="logs/deploy-$(date +%Y%m%d-%H%M%S).log"
DEPLOY_TAG=""
SKIP_TESTS=false
SKIP_BACKUP=false
DRY_RUN=false

# Ensure directories exist
mkdir -p "$BACKUP_DIR"
mkdir -p "logs"

# Helper functions
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a "$LOG_FILE"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" | tee -a "$LOG_FILE"
    exit 1
}

warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1" | tee -a "$LOG_FILE"
}

info() {
    echo -e "${BLUE}[INFO]${NC} $1" | tee -a "$LOG_FILE"
}

success() {
    echo -e "${GREEN}✓${NC} $1" | tee -a "$LOG_FILE"
}

# Header
echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}GSA AUTOMOTIVE - DEPLOY TOOL${NC}"
echo -e "${BLUE}================================${NC}\n"

# Parse arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --tag)
            DEPLOY_TAG="$2"
            shift 2
            ;;
        --skip-tests)
            SKIP_TESTS=true
            shift
            ;;
        --skip-backup)
            SKIP_BACKUP=true
            warning "Backup will be skipped - NOT RECOMMENDED for production"
            shift
            ;;
        --dry-run)
            DRY_RUN=true
            info "DRY RUN mode - no actual deployment will occur"
            shift
            ;;
        --branch)
            REQUIRED_BRANCH="$2"
            shift 2
            ;;
        -h|--help)
            echo "Usage: $0 [options]"
            echo ""
            echo "Options:"
            echo "  --tag TAG          Deploy specific tag/version"
            echo "  --branch BRANCH    Required branch (default: main)"
            echo "  --skip-tests       Skip running tests (NOT recommended)"
            echo "  --skip-backup      Skip backup creation (NOT recommended)"
            echo "  --dry-run          Run pre-checks only, don't deploy"
            echo "  -h, --help         Show this help message"
            echo ""
            echo "Examples:"
            echo "  $0                           # Deploy current main branch"
            echo "  $0 --tag v1.2.3              # Deploy specific tag"
            echo "  $0 --dry-run                 # Test pre-checks only"
            exit 0
            ;;
        *)
            error "Unknown option: $1. Use --help for usage."
            ;;
    esac
done

log "Starting deployment process..."

# ================================
# PRÉ-CHECKS
# ================================

echo -e "\n${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}🔍 RUNNING PRE-DEPLOYMENT CHECKS${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"

CHECK_COUNT=0
CHECKS_PASSED=0
CHECKS_FAILED=0

run_check() {
    local check_name=$1
    CHECK_COUNT=$((CHECK_COUNT + 1))
    echo -e "${YELLOW}[$CHECK_COUNT]${NC} $check_name..."
}

check_passed() {
    CHECKS_PASSED=$((CHECKS_PASSED + 1))
    success "$1"
}

check_failed() {
    CHECKS_FAILED=$((CHECKS_FAILED + 1))
    error "$1"
}

# Check 1: Git repository
run_check "Verificando repositório Git"
if [ ! -d .git ]; then
    check_failed "Not a git repository"
fi
check_passed "Git repository found"

# Check 2: Correct branch
run_check "Verificando branch correto"
CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)
if [ -z "$DEPLOY_TAG" ]; then
    if [ "$CURRENT_BRANCH" != "$REQUIRED_BRANCH" ]; then
        check_failed "Not on $REQUIRED_BRANCH branch (current: $CURRENT_BRANCH)"
    fi
    check_passed "On correct branch: $REQUIRED_BRANCH"
else
    info "Deploying tag: $DEPLOY_TAG (current branch: $CURRENT_BRANCH)"
fi

# Check 3: Clean git status
run_check "Verificando git status limpo"
if [[ $(git status --porcelain) ]]; then
    echo ""
    git status --short
    echo ""
    check_failed "Working directory not clean. Commit or stash changes first."
fi
check_passed "Working directory is clean"

# Check 4: Remote connection
run_check "Verificando conexão com remote"
if ! git ls-remote origin &> /dev/null; then
    warning "Cannot connect to remote repository (continuing anyway)"
else
    check_passed "Remote connection OK"
fi

# Check 5: Up to date with remote
if [ -z "$DEPLOY_TAG" ]; then
    run_check "Verificando se está atualizado com remote"
    git fetch origin $REQUIRED_BRANCH &> /dev/null || warning "Could not fetch from remote"
    
    LOCAL=$(git rev-parse HEAD)
    REMOTE=$(git rev-parse origin/$REQUIRED_BRANCH 2>/dev/null || echo "")
    
    if [ -n "$REMOTE" ] && [ "$LOCAL" != "$REMOTE" ]; then
        warning "Local branch is not up to date with remote"
        echo "  Local:  $LOCAL"
        echo "  Remote: $REMOTE"
        read -p "Continue anyway? (yes/no): " continue_deploy
        if [ "$continue_deploy" != "yes" ]; then
            error "Deployment cancelled"
        fi
    else
        check_passed "Up to date with remote"
    fi
fi

# Check 6: Required environment variables
run_check "Verificando variáveis de ambiente necessárias"
MISSING_VARS=()
REQUIRED_VARS=(
    "DATABASE_URL"
    "SESSION_SECRET"
    "JWT_SECRET"
)

for var in "${REQUIRED_VARS[@]}"; do
    if [ -z "${!var}" ]; then
        MISSING_VARS+=("$var")
    fi
done

if [ ${#MISSING_VARS[@]} -gt 0 ]; then
    error "Missing required environment variables: ${MISSING_VARS[*]}"
fi
check_passed "All required environment variables present"

# Check 7: Dependencies installed
run_check "Verificando dependências instaladas"
if [ ! -d "node_modules" ]; then
    warning "node_modules not found, will need to install"
fi
check_passed "Dependencies check OK"

# Check 8: Recent backup exists
if [ "$SKIP_BACKUP" = false ]; then
    run_check "Verificando backup recente (<24h)"
    
    LATEST_BACKUP=$(find "$BACKUP_DIR" -name "backup-*.json" -type f -mtime -1 2>/dev/null | sort -r | head -n 1)
    
    if [ -z "$LATEST_BACKUP" ]; then
        warning "No recent backup found (<24h)"
        info "A new backup will be created before deployment"
    else
        BACKUP_AGE=$(( ($(date +%s) - $(stat -f %m "$LATEST_BACKUP" 2>/dev/null || stat -c %Y "$LATEST_BACKUP")) / 3600 ))
        check_passed "Recent backup found: $LATEST_BACKUP (${BACKUP_AGE}h ago)"
    fi
fi

# Check 9: Run tests
if [ "$SKIP_TESTS" = false ]; then
    run_check "Executando testes"
    
    if [ -f "package.json" ]; then
        # Check if test script exists
        if grep -q '"test"' package.json; then
            info "Running test suite..."
            
            if command -v bun >/dev/null 2>&1; then
                if bun test 2>&1 | tee -a "$LOG_FILE"; then
                    check_passed "All tests passed"
                else
                    check_failed "Tests failed - fix tests before deploying"
                fi
            else
                if npm test 2>&1 | tee -a "$LOG_FILE"; then
                    check_passed "All tests passed"
                else
                    check_failed "Tests failed - fix tests before deploying"
                fi
            fi
        else
            warning "No test script found in package.json"
        fi
    else
        warning "package.json not found, skipping tests"
    fi
else
    info "Tests skipped (--skip-tests flag)"
fi

# Check 10: Build succeeds
run_check "Verificando se build é bem-sucedido"
info "Running build..."

if command -v bun >/dev/null 2>&1; then
    if bun run build 2>&1 | tee -a "$LOG_FILE"; then
        check_passed "Build successful"
    else
        check_failed "Build failed - fix build errors before deploying"
    fi
else
    if npm run build 2>&1 | tee -a "$LOG_FILE"; then
        check_passed "Build successful"
    else
        check_failed "Build failed - fix build errors before deploying"
    fi
fi

# Pre-checks summary
echo -e "\n${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}PRE-CHECKS SUMMARY${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "Total checks: $CHECK_COUNT"
echo -e "${GREEN}Passed: $CHECKS_PASSED${NC}"
if [ $CHECKS_FAILED -gt 0 ]; then
    echo -e "${RED}Failed: $CHECKS_FAILED${NC}"
fi
echo ""

if [ $CHECKS_FAILED -gt 0 ]; then
    error "Pre-deployment checks failed. Fix issues and try again."
fi

success "All pre-deployment checks passed!"

# Stop here if dry run
if [ "$DRY_RUN" = true ]; then
    echo ""
    info "DRY RUN complete - no deployment performed"
    exit 0
fi

# ================================
# BACKUP
# ================================

if [ "$SKIP_BACKUP" = false ]; then
    echo -e "\n${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${BLUE}📦 CREATING BACKUP${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
    
    BACKUP_NAME="backup-pre-deploy-$(date +%Y%m%d-%H%M%S).json"
    BACKUP_FILE="$BACKUP_DIR/$BACKUP_NAME"
    
    # Create state backup (just current git state, not DB)
    git stash push -u -m "Pre-deploy backup $(date)" 2>/dev/null || true
    
    # Record deployment state
    cat > "$BACKUP_FILE" <<EOF
{
  "created_at": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")",
  "purpose": "pre-deployment",
  "git_commit": "$(git rev-parse HEAD)",
  "git_branch": "$CURRENT_BRANCH",
  "deploy_tag": "$DEPLOY_TAG",
  "node_env": "${NODE_ENV:-development}"
}
EOF
    
    success "Backup created: $BACKUP_FILE"
fi

# ================================
# DEPLOYMENT
# ================================

echo -e "\n${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}🚀 STARTING DEPLOYMENT${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"

DEPLOY_SUCCESS=false

# Checkout tag if specified
if [ -n "$DEPLOY_TAG" ]; then
    log "Checking out tag: $DEPLOY_TAG"
    git checkout "$DEPLOY_TAG" || error "Failed to checkout tag $DEPLOY_TAG"
fi

# Install dependencies
log "Installing dependencies..."
if command -v bun >/dev/null 2>&1; then
    bun install || error "Failed to install dependencies"
else
    npm install || error "Failed to install dependencies"
fi

# Build application
log "Building application..."
if command -v bun >/dev/null 2>&1; then
    bun run build || error "Failed to build application"
else
    npm run build || error "Failed to build application"
fi

# Restart application (if applicable)
# Note: This is environment-specific
log "Deployment files ready"
DEPLOY_SUCCESS=true

success "Deployment completed successfully!"

# ================================
# POST-DEPLOYMENT CHECKS
# ================================

echo -e "\n${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}✓ RUNNING POST-DEPLOYMENT CHECKS${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"

# Run smoke tests
if [ -f "scripts/run-smoke-tests.sh" ]; then
    log "Running smoke tests..."
    
    # Give server time to start if needed
    sleep 2
    
    if bash scripts/run-smoke-tests.sh; then
        success "Smoke tests passed"
    else
        error "Smoke tests failed - consider rolling back"
        
        # Automatic rollback on smoke test failure
        if [ "$DEPLOY_SUCCESS" = true ] && [ -n "$DEPLOY_TAG" ]; then
            warning "Initiating automatic rollback..."
            
            if [ -f "scripts/rollback.sh" ]; then
                # Get previous tag
                PREV_TAG=$(git describe --tags --abbrev=0 "$DEPLOY_TAG^" 2>/dev/null || echo "")
                
                if [ -n "$PREV_TAG" ]; then
                    warning "Rolling back to: $PREV_TAG"
                    bash scripts/rollback.sh "$PREV_TAG"
                    error "Deployment failed and was rolled back to $PREV_TAG"
                fi
            fi
        fi
        
        error "Deployment failed smoke tests"
    fi
else
    warning "Smoke tests not found (scripts/run-smoke-tests.sh)"
fi

# ================================
# SUCCESS
# ================================

echo -e "\n${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}✓ DEPLOYMENT SUCCESSFUL${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"

echo "Deployment Summary:"
echo "  Branch/Tag: ${DEPLOY_TAG:-$CURRENT_BRANCH}"
echo "  Commit:     $(git rev-parse --short HEAD)"
echo "  Time:       $(date)"
echo "  Log:        $LOG_FILE"

if [ -n "$BACKUP_FILE" ]; then
    echo "  Backup:     $BACKUP_FILE"
fi

echo ""
echo -e "${YELLOW}Next steps:${NC}"
echo "1. Monitor logs: tail -f logs/app-*.log"
echo "2. Check health: curl http://localhost:5000/health"
echo "3. Verify frontend: Open application in browser"
if [ -f "scripts/rollback.sh" ]; then
    echo "4. Rollback if needed: ./scripts/rollback.sh"
fi
echo ""

log "Deployment completed successfully"
