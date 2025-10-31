#!/bin/bash

# ================================
# GSA AUTOMOTIVE - SMOKE TESTS
# ================================
# Testes pós-deploy para verificar endpoints críticos
# Exit code 0 = sucesso, 1 = falha

set -o pipefail  # Fail on pipe errors

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
TIMEOUT=30  # Timeout per test in seconds
BASE_URL="${BASE_URL:-http://localhost:5000}"
LOG_FILE="logs/smoke-tests-$(date +%Y%m%d-%H%M%S).log"

# Test credentials (configurable via environment)
TEST_USERNAME="${TEST_USERNAME:-admin}"
TEST_PASSWORD="${TEST_PASSWORD:-admin}"

# Counters
PASSED=0
FAILED=0
TOTAL=0

# Create logs directory
mkdir -p "logs"

# Functions
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a "$LOG_FILE"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" | tee -a "$LOG_FILE"
}

warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1" | tee -a "$LOG_FILE"
}

info() {
    echo -e "${BLUE}[INFO]${NC} $1" | tee -a "$LOG_FILE"
}

success() {
    echo -e "${GREEN}✓${NC} $1" | tee -a "$LOG_FILE"
    ((PASSED++))
}

fail() {
    echo -e "${RED}✗${NC} $1" | tee -a "$LOG_FILE"
    ((FAILED++))
}

# Header
echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}GSA AUTOMOTIVE - SMOKE TESTS${NC}"
echo -e "${BLUE}================================${NC}\n"
info "Base URL: $BASE_URL"
info "Timeout: ${TIMEOUT}s per test"
echo ""

# Check if curl is available
if ! command -v curl >/dev/null 2>&1; then
    error "curl is required but not installed. Please install curl."
    exit 1
fi

# Test 1: Health Check
test_health_check() {
    ((TOTAL++))
    echo -e "\n${YELLOW}[Test 1/$TOTAL] Health Check${NC}"
    info "Testing: GET /health"
    
    local response=$(curl -s -w "\n%{http_code}" \
        --max-time $TIMEOUT \
        "$BASE_URL/health" 2>&1)
    
    local http_code=$(echo "$response" | tail -n1)
    local body=$(echo "$response" | head -n-1)
    
    if [ "$http_code" = "200" ]; then
        success "Health check passed (HTTP $http_code)"
        info "Response: $body"
        return 0
    else
        fail "Health check failed (HTTP $http_code)"
        error "Response: $body"
        return 1
    fi
}

# Test 2: Authentication
test_authentication() {
    ((TOTAL++))
    echo -e "\n${YELLOW}[Test 2/$TOTAL] Authentication${NC}"
    info "Testing: POST /api/login"
    
    local response=$(curl -s -w "\n%{http_code}" \
        --max-time $TIMEOUT \
        -X POST \
        -H "Content-Type: application/json" \
        -d "{\"username\":\"$TEST_USERNAME\",\"password\":\"$TEST_PASSWORD\"}" \
        "$BASE_URL/api/login" 2>&1)
    
    local http_code=$(echo "$response" | tail -n1)
    local body=$(echo "$response" | head -n-1)
    
    if [ "$http_code" = "200" ]; then
        # Extract access token from response
        ACCESS_TOKEN=$(echo "$body" | grep -o '"accessToken":"[^"]*' | cut -d'"' -f4)
        
        if [ -n "$ACCESS_TOKEN" ]; then
            success "Authentication passed (HTTP $http_code)"
            info "Access token obtained (${#ACCESS_TOKEN} chars)"
            return 0
        else
            fail "Authentication failed: no access token in response"
            error "Response: $body"
            return 1
        fi
    else
        fail "Authentication failed (HTTP $http_code)"
        error "Response: $body"
        warning "Check TEST_USERNAME and TEST_PASSWORD environment variables"
        return 1
    fi
}

# Test 3: Service Orders Endpoint
test_service_orders() {
    ((TOTAL++))
    echo -e "\n${YELLOW}[Test 3/$TOTAL] Service Orders Endpoint${NC}"
    info "Testing: GET /api/service-orders (authenticated)"
    
    if [ -z "$ACCESS_TOKEN" ]; then
        fail "Service orders test skipped: no access token available"
        return 1
    fi
    
    local response=$(curl -s -w "\n%{http_code}" \
        --max-time $TIMEOUT \
        -H "Authorization: Bearer $ACCESS_TOKEN" \
        "$BASE_URL/api/service-orders" 2>&1)
    
    local http_code=$(echo "$response" | tail -n1)
    local body=$(echo "$response" | head -n-1)
    
    if [ "$http_code" = "200" ]; then
        success "Service orders endpoint passed (HTTP $http_code)"
        
        # Try to count records if response is JSON array
        local count=$(echo "$body" | grep -o '\[' | wc -l)
        if [ "$count" -gt 0 ]; then
            info "Response appears to be valid JSON"
        fi
        return 0
    else
        fail "Service orders endpoint failed (HTTP $http_code)"
        error "Response: $body"
        return 1
    fi
}

# Test 4: Clients Endpoint
test_clients() {
    ((TOTAL++))
    echo -e "\n${YELLOW}[Test 4/$TOTAL] Clients Endpoint${NC}"
    info "Testing: GET /api/clients (authenticated)"
    
    if [ -z "$ACCESS_TOKEN" ]; then
        fail "Clients test skipped: no access token available"
        return 1
    fi
    
    local response=$(curl -s -w "\n%{http_code}" \
        --max-time $TIMEOUT \
        -H "Authorization: Bearer $ACCESS_TOKEN" \
        "$BASE_URL/api/clients" 2>&1)
    
    local http_code=$(echo "$response" | tail -n1)
    local body=$(echo "$response" | head -n-1)
    
    if [ "$http_code" = "200" ]; then
        success "Clients endpoint passed (HTTP $http_code)"
        
        # Try to count records if response is JSON array
        local count=$(echo "$body" | grep -o '\[' | wc -l)
        if [ "$count" -gt 0 ]; then
            info "Response appears to be valid JSON"
        fi
        return 0
    else
        fail "Clients endpoint failed (HTTP $http_code)"
        error "Response: $body"
        return 1
    fi
}

# Wait for server to be ready
wait_for_server() {
    echo -e "\n${YELLOW}Waiting for server to be ready...${NC}"
    local max_attempts=30
    local attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        if curl -s --max-time 2 "$BASE_URL/health" >/dev/null 2>&1; then
            success "Server is ready"
            return 0
        fi
        
        echo -n "."
        sleep 1
        ((attempt++))
    done
    
    echo ""
    error "Server did not become ready after ${max_attempts}s"
    warning "Make sure the server is running: bun run dev"
    exit 1
}

# Run all tests
run_all_tests() {
    # Wait for server
    wait_for_server
    
    # Initialize TOTAL counter properly
    TOTAL=0
    
    # Run tests
    test_health_check
    test_authentication
    test_service_orders
    test_clients
    
    # Summary
    echo ""
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${BLUE}SMOKE TESTS SUMMARY${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "Total Tests:   $TOTAL"
    echo -e "${GREEN}Passed:        $PASSED${NC}"
    
    if [ $FAILED -gt 0 ]; then
        echo -e "${RED}Failed:        $FAILED${NC}"
    else
        echo -e "Failed:        $FAILED"
    fi
    
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    
    # Calculate success rate
    if [ $TOTAL -gt 0 ]; then
        local success_rate=$((PASSED * 100 / TOTAL))
        echo -e "Success Rate:  ${success_rate}%"
    fi
    
    echo ""
    echo -e "${BLUE}Log file: $LOG_FILE${NC}"
    echo ""
    
    # Return exit code based on results
    if [ $FAILED -eq 0 ]; then
        echo -e "${GREEN}✓ All smoke tests passed!${NC}"
        return 0
    else
        echo -e "${RED}✗ Some smoke tests failed${NC}"
        return 1
    fi
}

# Main execution
main() {
    # Check if server URL is accessible
    if ! curl -s --max-time 5 "$BASE_URL" >/dev/null 2>&1; then
        warning "Server at $BASE_URL is not responding"
        info "Attempting to wait for server startup..."
    fi
    
    # Run tests
    if run_all_tests; then
        exit 0
    else
        exit 1
    fi
}

# Handle script arguments
if [ "$1" = "--help" ] || [ "$1" = "-h" ]; then
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "Smoke tests for GSA Automotive deployment"
    echo ""
    echo "Options:"
    echo "  --help, -h          Show this help message"
    echo ""
    echo "Environment Variables:"
    echo "  BASE_URL            Server URL (default: http://localhost:5000)"
    echo "  TEST_USERNAME       Test user username (default: admin)"
    echo "  TEST_PASSWORD       Test user password (default: admin)"
    echo ""
    echo "Examples:"
    echo "  $0                                    # Test local server"
    echo "  BASE_URL=https://example.com $0       # Test production server"
    echo "  TEST_USERNAME=test TEST_PASSWORD=pass $0  # Use custom credentials"
    echo ""
    exit 0
fi

# Run main function
main "$@"
