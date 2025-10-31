#!/bin/bash

##
# SPRINT 2.3: Manual Concurrency Test for Refresh Token
# 
# This script tests the token lock system by sending multiple
# simultaneous refresh requests with the same token.
#
# Expected results:
# - Only 1 request should succeed (200 OK)
# - Other 4 requests should fail (401 Invalid token)
# - No race conditions or duplicate tokens
##

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "=========================================="
echo "  Refresh Token Concurrency Test"
echo "=========================================="
echo ""

# Configuration
API_URL="http://localhost:5000"
USERNAME="admin"
PASSWORD="admin123"

# Step 1: Login to get a refresh token
echo -e "${YELLOW}Step 1: Logging in to get refresh token...${NC}"
LOGIN_RESPONSE=$(curl -s -X POST "${API_URL}/api/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"${USERNAME}\",\"password\":\"${PASSWORD}\"}")

# Extract refresh token
REFRESH_TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"refreshToken":"[^"]*' | cut -d'"' -f4)

if [ -z "$REFRESH_TOKEN" ]; then
  echo -e "${RED}❌ Failed to get refresh token${NC}"
  echo "Response: $LOGIN_RESPONSE"
  exit 1
fi

echo -e "${GREEN}✓ Got refresh token: ${REFRESH_TOKEN:0:20}...${NC}"
echo ""

# Step 2: Send 5 concurrent refresh requests
echo -e "${YELLOW}Step 2: Sending 5 concurrent refresh requests...${NC}"
echo "This will test the token lock system"
echo ""

# Create a temp directory for responses
TEMP_DIR=$(mktemp -d)
trap "rm -rf $TEMP_DIR" EXIT

# Function to make refresh request
make_request() {
  local id=$1
  local token=$2
  local output_file="${TEMP_DIR}/response_${id}.txt"
  
  # Make request and save status code and body
  HTTP_CODE=$(curl -s -w "%{http_code}" -X POST "${API_URL}/api/auth/refresh" \
    -H "Content-Type: application/json" \
    -d "{\"refreshToken\":\"${token}\"}" \
    -o "${output_file}")
  
  # Save status code to separate file
  echo "$HTTP_CODE" > "${TEMP_DIR}/status_${id}.txt"
  
  echo "Request $id completed with status: $HTTP_CODE"
}

# Launch 5 concurrent requests
echo "Launching concurrent requests..."
for i in {1..5}; do
  make_request $i "$REFRESH_TOKEN" &
done

# Wait for all requests to complete
wait

echo ""
echo -e "${YELLOW}Step 3: Analyzing results...${NC}"
echo ""

# Count successes and failures
SUCCESS_COUNT=0
FAIL_COUNT=0

for i in {1..5}; do
  STATUS=$(cat "${TEMP_DIR}/status_${i}.txt")
  
  if [ "$STATUS" -eq 200 ]; then
    SUCCESS_COUNT=$((SUCCESS_COUNT + 1))
    echo -e "${GREEN}Request $i: SUCCESS (200)${NC}"
  elif [ "$STATUS" -eq 401 ]; then
    FAIL_COUNT=$((FAIL_COUNT + 1))
    echo -e "${RED}Request $i: FAILED (401 - Invalid token)${NC}"
  else
    echo -e "${YELLOW}Request $i: UNEXPECTED ($STATUS)${NC}"
  fi
done

echo ""
echo "=========================================="
echo "  Results Summary"
echo "=========================================="
echo -e "Successful refreshes: ${GREEN}${SUCCESS_COUNT}${NC}"
echo -e "Failed refreshes:     ${RED}${FAIL_COUNT}${NC}"
echo ""

# Verify expected behavior
if [ "$SUCCESS_COUNT" -eq 1 ] && [ "$FAIL_COUNT" -eq 4 ]; then
  echo -e "${GREEN}✅ TEST PASSED!${NC}"
  echo "The token lock system is working correctly:"
  echo "  - Only 1 request succeeded (token was refreshed once)"
  echo "  - 4 requests failed (token was already used)"
  echo "  - No race conditions detected"
  exit 0
else
  echo -e "${RED}❌ TEST FAILED!${NC}"
  echo "Expected: 1 success, 4 failures"
  echo "Got: $SUCCESS_COUNT successes, $FAIL_COUNT failures"
  echo ""
  echo "This indicates a potential race condition!"
  exit 1
fi
