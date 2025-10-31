#!/bin/bash

# ================================
# GSA AUTOMOTIVE - RUN SMOKE TESTS
# ================================
# Wrapper script para executar smoke tests TypeScript
# Tempo máximo: <30s

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
BASE_URL="${BASE_URL:-http://localhost:5000}"
LOG_FILE="logs/smoke-tests-$(date +%Y%m%d-%H%M%S).log"

# Create logs directory
mkdir -p "logs"

# Functions
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a "$LOG_FILE"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" | tee -a "$LOG_FILE"
}

info() {
    echo -e "${BLUE}[INFO]${NC} $1" | tee -a "$LOG_FILE"
}

# Header
echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}GSA AUTOMOTIVE - SMOKE TESTS${NC}"
echo -e "${BLUE}================================${NC}\n"

info "Base URL: $BASE_URL"
info "Test file: tests/smoke/smoke.test.ts"
echo ""

# Check if vitest is available
if ! command -v bun >/dev/null 2>&1; then
    error "bun is required but not installed"
    exit 1
fi

# Check if test file exists
if [ ! -f "tests/smoke/smoke.test.ts" ]; then
    error "Smoke test file not found: tests/smoke/smoke.test.ts"
    exit 1
fi

# Wait for server to be ready
wait_for_server() {
    echo -e "${YELLOW}Waiting for server to be ready...${NC}"
    local max_attempts=30
    local attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        if curl -s --max-time 2 "$BASE_URL/health" >/dev/null 2>&1; then
            log "✓ Server is ready"
            return 0
        fi
        
        echo -n "."
        sleep 1
        ((attempt++))
    done
    
    echo ""
    error "Server did not become ready after ${max_attempts}s"
    info "Make sure the server is running: bun run dev"
    exit 1
}

# Run TypeScript smoke tests
run_smoke_tests() {
    log "Running smoke tests..."
    
    # Set environment variable for tests
    export BASE_URL
    
    # Run vitest with timeout
    if timeout 30s bun run vitest run tests/smoke/smoke.test.ts --reporter=verbose 2>&1 | tee -a "$LOG_FILE"; then
        echo ""
        log "✓ All smoke tests passed!"
        return 0
    else
        echo ""
        error "✗ Some smoke tests failed"
        return 1
    fi
}

# Main execution
main() {
    # Check if server URL is accessible
    if ! curl -s --max-time 5 "$BASE_URL" >/dev/null 2>&1; then
        info "Server at $BASE_URL is not responding"
        info "Attempting to wait for server startup..."
        wait_for_server
    fi
    
    # Run tests
    local start_time=$(date +%s)
    
    if run_smoke_tests; then
        local end_time=$(date +%s)
        local duration=$((end_time - start_time))
        
        echo ""
        echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
        echo -e "${GREEN}✓ Smoke tests completed successfully!${NC}"
        echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
        echo -e "Duration: ${duration}s"
        echo -e "${BLUE}Log file: $LOG_FILE${NC}"
        echo ""
        
        exit 0
    else
        local end_time=$(date +%s)
        local duration=$((end_time - start_time))
        
        echo ""
        echo -e "${RED}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
        echo -e "${RED}✗ Smoke tests failed${NC}"
        echo -e "${RED}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
        echo -e "Duration: ${duration}s"
        echo -e "${BLUE}Log file: $LOG_FILE${NC}"
        echo ""
        
        exit 1
    fi
}

# Handle script arguments
if [ "$1" = "--help" ] || [ "$1" = "-h" ]; then
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "Run smoke tests for GSA Automotive deployment"
    echo ""
    echo "Options:"
    echo "  --help, -h          Show this help message"
    echo ""
    echo "Environment Variables:"
    echo "  BASE_URL            Server URL (default: http://localhost:5000)"
    echo ""
    echo "Examples:"
    echo "  $0                                    # Test local server"
    echo "  BASE_URL=https://example.com $0       # Test production server"
    echo ""
    exit 0
fi

# Run main function
main "$@"
