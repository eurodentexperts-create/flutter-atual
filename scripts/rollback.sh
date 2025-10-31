#!/bin/bash

# ================================
# GSA AUTOMOTIVE - ROLLBACK STRATEGY
# ================================
# Script de rollback seguro para emergências
# SLA: Rollback completo em <30 min

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
BACKUP_DIR="backups/rollback"
LOG_FILE="logs/rollback-$(date +%Y%m%d-%H%M%S).log"
CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)

# Functions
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

# Create necessary directories
mkdir -p "$BACKUP_DIR"
mkdir -p "logs"

# Header
echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}GSA AUTOMOTIVE - ROLLBACK TOOL${NC}"
echo -e "${BLUE}================================${NC}\n"

# Check if we're in a git repository
if [ ! -d .git ]; then
    error "Not a git repository. Please run this script from the project root."
fi

# Function to list recent tags
list_recent_tags() {
    echo -e "\n${GREEN}📋 Last 10 releases/tags:${NC}\n"
    
    # Get last 10 tags sorted by date
    tags=$(git tag -l --sort=-creatordate | head -n 10)
    
    if [ -z "$tags" ]; then
        warning "No tags found in repository."
        echo "To create a tag, use: ./scripts/release.sh"
        return 1
    fi
    
    # Display tags with details
    count=1
    while IFS= read -r tag; do
        # Get tag date and message
        tag_date=$(git log -1 --format=%ai "$tag" 2>/dev/null || echo "Unknown date")
        tag_msg=$(git tag -l -n1 "$tag" | sed "s/^$tag[[:space:]]*//")
        commit=$(git rev-parse --short "$tag" 2>/dev/null || echo "???")
        
        # Check if it's the current version
        current_tag=$(git describe --tags --exact-match 2>/dev/null || echo "")
        marker=""
        if [ "$tag" = "$current_tag" ]; then
            marker=" ${GREEN}← CURRENT${NC}"
        fi
        
        printf "${YELLOW}%2d)${NC} ${BLUE}%-15s${NC} [%s] %s%s\n" \
            "$count" "$tag" "$commit" "${tag_msg:0:50}" "$marker"
        echo "    Date: $tag_date"
        echo ""
        
        ((count++))
    done <<< "$tags"
    
    return 0
}

# Function to create backup before rollback
create_backup() {
    local tag=$1
    local backup_name="backup-before-rollback-to-$tag-$(date +%Y%m%d-%H%M%S)"
    local backup_file="$BACKUP_DIR/$backup_name.tar.gz"
    
    log "Creating backup before rollback..."
    
    # Backup current state
    git stash push -u -m "Auto-stash before rollback to $tag" 2>/dev/null || true
    
    # Create tarball of current codebase (excluding node_modules, .git, etc.)
    tar -czf "$backup_file" \
        --exclude='node_modules' \
        --exclude='.git' \
        --exclude='dist' \
        --exclude='build' \
        --exclude='backups' \
        --exclude='logs' \
        --exclude='attached_assets' \
        --exclude='flutter_app/build' \
        --exclude='flutter_app/.dart_tool' \
        . 2>/dev/null || warning "Some files could not be backed up"
    
    log "✓ Backup created: $backup_file"
    echo "$backup_file" > "$BACKUP_DIR/latest-rollback-backup.txt"
}

# Function to perform rollback
perform_rollback() {
    local tag=$1
    
    # Verify tag exists
    if ! git rev-parse "$tag" >/dev/null 2>&1; then
        error "Tag '$tag' does not exist"
    fi
    
    log "Starting rollback to $tag..."
    
    # Create backup first
    create_backup "$tag"
    
    # Stash any uncommitted changes
    if ! git diff-index --quiet HEAD -- 2>/dev/null; then
        warning "Uncommitted changes detected. Stashing..."
        git stash push -u -m "Auto-stash before rollback to $tag"
    fi
    
    # Checkout the tag
    log "Checking out tag $tag..."
    git checkout "$tag" || error "Failed to checkout tag $tag"
    
    # Install dependencies
    log "Installing dependencies..."
    if [ -f "package.json" ]; then
        if command -v bun >/dev/null 2>&1; then
            bun install || warning "Bun install had issues"
        else
            npm install || warning "NPM install had issues"
        fi
    fi
    
    log "✓ Rollback to $tag completed"
}

# Function to run sanity checks
run_sanity_checks() {
    log "Running post-rollback sanity checks..."
    
    # Check 1: Package.json exists
    if [ ! -f "package.json" ]; then
        error "package.json not found after rollback"
    fi
    log "✓ package.json exists"
    
    # Check 2: Node modules installed
    if [ ! -d "node_modules" ]; then
        warning "node_modules not found, running install..."
        if command -v bun >/dev/null 2>&1; then
            bun install
        else
            npm install
        fi
    fi
    log "✓ Dependencies installed"
    
    # Check 3: Environment file
    if [ ! -f ".env" ]; then
        warning ".env file not found - you may need to configure it"
    else
        log "✓ .env file exists"
    fi
    
    # Check 4: Critical files
    critical_files=(
        "server/index.ts"
        "client/src/App.tsx"
        "shared/schema.ts"
    )
    
    for file in "${critical_files[@]}"; do
        if [ ! -f "$file" ]; then
            error "Critical file missing: $file"
        fi
    done
    log "✓ All critical files present"
    
    # Check 5: Run smoke tests if available
    if [ -f "scripts/smoke-tests.sh" ]; then
        log "Running smoke tests..."
        if bash scripts/smoke-tests.sh; then
            log "✓ Smoke tests passed"
        else
            warning "Smoke tests failed - manual verification required"
        fi
    else
        warning "smoke-tests.sh not found - skipping automated tests"
    fi
    
    log "✓ Sanity checks completed"
}

# Function to display rollback info
show_rollback_info() {
    local tag=$1
    
    echo -e "\n${YELLOW}Rollback Summary:${NC}"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "Target Tag:    $tag"
    echo "Current Branch: $CURRENT_BRANCH"
    echo "Backup Dir:    $BACKUP_DIR"
    echo "Log File:      $LOG_FILE"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    
    # Get tag details
    if git rev-parse "$tag" >/dev/null 2>&1; then
        commit=$(git rev-parse --short "$tag")
        tag_date=$(git log -1 --format=%ai "$tag")
        echo ""
        echo "Commit:  $commit"
        echo "Date:    $tag_date"
    fi
    echo ""
}

# Main script logic
main() {
    # List recent tags
    if ! list_recent_tags; then
        exit 1
    fi
    
    # If no arguments, interactive mode
    if [ $# -eq 0 ]; then
        echo -e "${YELLOW}Enter tag name to rollback (or 'q' to quit):${NC}"
        read -r target_tag
        
        if [ "$target_tag" = "q" ] || [ -z "$target_tag" ]; then
            log "Rollback cancelled"
            exit 0
        fi
    else
        target_tag=$1
    fi
    
    # Show rollback info
    show_rollback_info "$target_tag"
    
    # Confirmation
    echo -e "${RED}⚠️  WARNING: This will rollback your code to $target_tag${NC}"
    echo -e "${YELLOW}A backup will be created before rollback.${NC}"
    echo ""
    read -p "Are you sure you want to continue? (yes/no): " confirm
    
    if [ "$confirm" != "yes" ]; then
        log "Rollback cancelled by user"
        exit 0
    fi
    
    # Perform rollback
    perform_rollback "$target_tag"
    
    # Run sanity checks
    run_sanity_checks
    
    # Success message
    echo ""
    echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${GREEN}✓ Rollback completed successfully!${NC}"
    echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""
    echo -e "${YELLOW}Next steps:${NC}"
    echo "1. Review the rollback: git log --oneline -5"
    echo "2. Start the application: bun run dev"
    echo "3. Run smoke tests: ./scripts/smoke-tests.sh"
    echo "4. If issues occur, restore from backup: tar -xzf $BACKUP_DIR/$(cat $BACKUP_DIR/latest-rollback-backup.txt 2>/dev/null | xargs basename)"
    echo ""
    echo -e "${BLUE}Log file: $LOG_FILE${NC}"
}

# Run main function
main "$@"
