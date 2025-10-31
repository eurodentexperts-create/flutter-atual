#!/bin/bash

# ==============================================================================
# GSA Backend Smoke Tests
# ==============================================================================
# Validates critical backend functionality after deployment
# Exit codes: 0 = success, 1 = failure
# ==============================================================================

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
BASE_URL="${BASE_URL:-http://localhost:5000}"
API_PREFIX="/api"
TIMEOUT=10
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

# Test credentials (should be set via environment variables)
TEST_EMAIL="${TEST_EMAIL:-admin@gsa.com}"
TEST_PASSWORD="${TEST_PASSWORD:-admin123}"

# ==============================================================================
# Helper Functions
# ==============================================================================

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[✓]${NC} $1"
    ((PASSED_TESTS++))
}

log_error() {
    echo -e "${RED}[✗]${NC} $1"
    ((FAILED_TESTS++))
}

log_warning() {
    echo -e "${YELLOW}[!]${NC} $1"
}

# Make HTTP request with timeout
http_request() {
    local method=$1
    local endpoint=$2
    local data=${3:-}
    local cookie=${4:-}
    
    local url="${BASE_URL}${endpoint}"
    local response
    local http_code
    
    if [ -n "$cookie" ]; then
        if [ -n "$data" ]; then
            response=$(curl -s -w "\n%{http_code}" -X "$method" \
                -H "Content-Type: application/json" \
                -H "Cookie: $cookie" \
                -d "$data" \
                --max-time "$TIMEOUT" \
                "$url" 2>/dev/null || echo "000")
        else
            response=$(curl -s -w "\n%{http_code}" -X "$method" \
                -H "Cookie: $cookie" \
                --max-time "$TIMEOUT" \
                "$url" 2>/dev/null || echo "000")
        fi
    else
        if [ -n "$data" ]; then
            response=$(curl -s -w "\n%{http_code}" -X "$method" \
                -H "Content-Type: application/json" \
                -d "$data" \
                --max-time "$TIMEOUT" \
                "$url" 2>/dev/null || echo "000")
        else
            response=$(curl -s -w "\n%{http_code}" -X "$method" \
                --max-time "$TIMEOUT" \
                "$url" 2>/dev/null || echo "000")
        fi
    fi
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    echo "$http_code|$body"
}

# Parse response
parse_response() {
    local response=$1
    echo "$response" | cut -d'|' -f2
}

parse_status_code() {
    local response=$1
    echo "$response" | cut -d'|' -f1
}

# ==============================================================================
# Test Cases
# ==============================================================================

test_health_check() {
    ((TOTAL_TESTS++))
    log_info "Testing health check endpoint..."
    
    local response=$(http_request "GET" "/health")
    local status=$(parse_status_code "$response")
    
    if [ "$status" = "200" ]; then
        log_success "Health check endpoint responding"
        return 0
    else
        log_error "Health check failed (HTTP $status)"
        return 1
    fi
}

test_authentication() {
    ((TOTAL_TESTS++))
    log_info "Testing authentication..."
    
    local login_data="{\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASSWORD\"}"
    local response=$(http_request "POST" "${API_PREFIX}/login" "$login_data")
    local status=$(parse_status_code "$response")
    local body=$(parse_response "$response")
    
    if [ "$status" = "200" ] || [ "$status" = "201" ]; then
        # Extract session cookie from response
        SESSION_COOKIE=$(curl -s -i -X POST \
            -H "Content-Type: application/json" \
            -d "$login_data" \
            "${BASE_URL}${API_PREFIX}/login" \
            --max-time "$TIMEOUT" 2>/dev/null | \
            grep -i "set-cookie" | \
            head -n1 | \
            sed 's/.*: //' | \
            cut -d';' -f1)
        
        if [ -n "$SESSION_COOKIE" ]; then
            log_success "Authentication successful"
            return 0
        else
            log_error "Authentication succeeded but no session cookie received"
            return 1
        fi
    else
        log_error "Authentication failed (HTTP $status)"
        return 1
    fi
}

test_service_orders_list() {
    ((TOTAL_TESTS++))
    log_info "Testing service orders list..."
    
    local response=$(http_request "GET" "${API_PREFIX}/service-orders" "" "$SESSION_COOKIE")
    local status=$(parse_status_code "$response")
    local body=$(parse_response "$response")
    
    if [ "$status" = "200" ]; then
        # Check if response is valid JSON array
        if echo "$body" | jq -e '. | type == "array"' > /dev/null 2>&1; then
            log_success "Service orders list accessible"
            return 0
        else
            log_error "Service orders list returned invalid data format"
            return 1
        fi
    else
        log_error "Service orders list failed (HTTP $status)"
        return 1
    fi
}

test_clients_list() {
    ((TOTAL_TESTS++))
    log_info "Testing clients list..."
    
    local response=$(http_request "GET" "${API_PREFIX}/clients" "" "$SESSION_COOKIE")
    local status=$(parse_status_code "$response")
    local body=$(parse_response "$response")
    
    if [ "$status" = "200" ]; then
        if echo "$body" | jq -e '. | type == "array"' > /dev/null 2>&1; then
            log_success "Clients list accessible"
            return 0
        else
            log_error "Clients list returned invalid data format"
            return 1
        fi
    else
        log_error "Clients list failed (HTTP $status)"
        return 1
    fi
}

test_technicians_list() {
    ((TOTAL_TESTS++))
    log_info "Testing technicians list..."
    
    local response=$(http_request "GET" "${API_PREFIX}/technicians" "" "$SESSION_COOKIE")
    local status=$(parse_status_code "$response")
    local body=$(parse_response "$response")
    
    if [ "$status" = "200" ]; then
        if echo "$body" | jq -e '. | type == "array"' > /dev/null 2>&1; then
            log_success "Technicians list accessible"
            return 0
        else
            log_error "Technicians list returned invalid data format"
            return 1
        fi
    else
        log_error "Technicians list failed (HTTP $status)"
        return 1
    fi
}

test_financial_overview() {
    ((TOTAL_TESTS++))
    log_info "Testing financial overview..."
    
    local response=$(http_request "GET" "${API_PREFIX}/finances/overview" "" "$SESSION_COOKIE")
    local status=$(parse_status_code "$response")
    local body=$(parse_response "$response")
    
    if [ "$status" = "200" ]; then
        # Check if response contains expected financial data structure
        if echo "$body" | jq -e '.totalRevenue' > /dev/null 2>&1; then
            log_success "Financial overview accessible"
            return 0
        else
            log_error "Financial overview missing expected data structure"
            return 1
        fi
    else
        log_error "Financial overview failed (HTTP $status)"
        return 1
    fi
}

test_reports_endpoint() {
    ((TOTAL_TESTS++))
    log_info "Testing reports endpoint..."
    
    # Test with minimal parameters
    local start_date=$(date -u -d '7 days ago' +%Y-%m-%d 2>/dev/null || date -u -v-7d +%Y-%m-%d)
    local end_date=$(date -u +%Y-%m-%d)
    
    local response=$(http_request "GET" "${API_PREFIX}/reports/services?startDate=${start_date}&endDate=${end_date}" "" "$SESSION_COOKIE")
    local status=$(parse_status_code "$response")
    
    if [ "$status" = "200" ]; then
        log_success "Reports endpoint accessible"
        return 0
    else
        log_error "Reports endpoint failed (HTTP $status)"
        return 1
    fi
}

test_audit_logs() {
    ((TOTAL_TESTS++))
    log_info "Testing audit logs..."
    
    local response=$(http_request "GET" "${API_PREFIX}/audit" "" "$SESSION_COOKIE")
    local status=$(parse_status_code "$response")
    local body=$(parse_response "$response")
    
    if [ "$status" = "200" ]; then
        if echo "$body" | jq -e '. | type == "array"' > /dev/null 2>&1; then
            log_success "Audit logs accessible"
            return 0
        else
            log_error "Audit logs returned invalid data format"
            return 1
        fi
    elif [ "$status" = "403" ]; then
        log_warning "Audit logs require admin permissions (expected for non-admin users)"
        ((PASSED_TESTS++))
        ((FAILED_TESTS--))
        return 0
    else
        log_error "Audit logs failed (HTTP $status)"
        return 1
    fi
}

test_database_connection() {
    ((TOTAL_TESTS++))
    log_info "Testing database connection..."
    
    # Implicitly tested through other endpoints, but we can add a specific check
    local response=$(http_request "GET" "${API_PREFIX}/service-orders?limit=1" "" "$SESSION_COOKIE")
    local status=$(parse_status_code "$response")
    
    if [ "$status" = "200" ]; then
        log_success "Database connection working"
        return 0
    else
        log_error "Database connection test failed (HTTP $status)"
        return 1
    fi
}

test_static_assets() {
    ((TOTAL_TESTS++))
    log_info "Testing static assets serving..."
    
    # Test if frontend is being served
    local response=$(http_request "GET" "/")
    local status=$(parse_status_code "$response")
    local body=$(parse_response "$response")
    
    if [ "$status" = "200" ]; then
        if echo "$body" | grep -q "<!DOCTYPE html>" || echo "$body" | grep -q "<html"; then
            log_success "Static assets serving correctly"
            return 0
        else
            log_error "Static assets not serving HTML"
            return 1
        fi
    else
        log_error "Static assets test failed (HTTP $status)"
        return 1
    fi
}

# ==============================================================================
# Main Execution
# ==============================================================================

main() {
    echo ""
    echo "╔════════════════════════════════════════════════════════════════╗"
    echo "║         GSA Backend Smoke Tests - Post-Deployment             ║"
    echo "╚════════════════════════════════════════════════════════════════╝"
    echo ""
    log_info "Target: $BASE_URL"
    log_info "Timeout: ${TIMEOUT}s per request"
    echo ""
    
    # Check prerequisites
    if ! command -v curl &> /dev/null; then
        log_error "curl is required but not installed"
        exit 1
    fi
    
    if ! command -v jq &> /dev/null; then
        log_warning "jq not found - some validations will be skipped"
    fi
    
    # Run tests in order
    test_health_check || true
    test_static_assets || true
    
    # Authentication required for remaining tests
    if test_authentication; then
        test_service_orders_list || true
        test_clients_list || true
        test_technicians_list || true
        test_financial_overview || true
        test_reports_endpoint || true
        test_database_connection || true
        test_audit_logs || true
    else
        log_error "Authentication failed - skipping authenticated tests"
        ((TOTAL_TESTS+=6))
        ((FAILED_TESTS+=6))
    fi
    
    # Summary
    echo ""
    echo "╔════════════════════════════════════════════════════════════════╗"
    echo "║                      Test Summary                              ║"
    echo "╚════════════════════════════════════════════════════════════════╝"
    echo ""
    echo -e "Total Tests:  ${BLUE}$TOTAL_TESTS${NC}"
    echo -e "Passed:       ${GREEN}$PASSED_TESTS${NC}"
    echo -e "Failed:       ${RED}$FAILED_TESTS${NC}"
    
    if [ $FAILED_TESTS -eq 0 ]; then
        echo ""
        log_success "All smoke tests passed! ✨"
        exit 0
    else
        echo ""
        log_error "Some tests failed. Please investigate."
        exit 1
    fi
}

# Run main function
main "$@"
