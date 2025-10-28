#!/bin/bash
# Script de diagnóstico - Security Headers Check
# Uso: ./audit/scripts/check-security-headers.sh [URL]

URL="${1:-http://localhost:5000}"

echo "🔒 GSA - Security Headers Diagnostic"
echo "===================================="
echo "Target: $URL"
echo ""

# Check if server is running
if ! curl -s --head "$URL" > /dev/null; then
    echo "❌ Server not reachable at $URL"
    echo "   Start the server first: bun run dev"
    exit 1
fi

echo "📡 Fetching headers..."
HEADERS=$(curl -sI "$URL")

echo ""
echo "🔍 Security Headers Check:"
echo "--------------------------"

# CSP
if echo "$HEADERS" | grep -qi "Content-Security-Policy"; then
    echo "✅ Content-Security-Policy: PRESENT"
    echo "$HEADERS" | grep -i "Content-Security-Policy" | sed 's/^/   /'
else
    echo "❌ Content-Security-Policy: MISSING (SEC-001)"
fi

# HSTS
if echo "$HEADERS" | grep -qi "Strict-Transport-Security"; then
    echo "✅ Strict-Transport-Security: PRESENT"
    echo "$HEADERS" | grep -i "Strict-Transport-Security" | sed 's/^/   /'
else
    echo "❌ Strict-Transport-Security: MISSING (SEC-002)"
fi

# X-Frame-Options
if echo "$HEADERS" | grep -qi "X-Frame-Options"; then
    echo "✅ X-Frame-Options: PRESENT"
    echo "$HEADERS" | grep -i "X-Frame-Options" | sed 's/^/   /'
else
    echo "❌ X-Frame-Options: MISSING (SEC-003)"
fi

# X-Content-Type-Options
if echo "$HEADERS" | grep -qi "X-Content-Type-Options"; then
    echo "✅ X-Content-Type-Options: PRESENT"
else
    echo "⚠️  X-Content-Type-Options: MISSING (recommended)"
fi

# X-XSS-Protection
if echo "$HEADERS" | grep -qi "X-XSS-Protection"; then
    echo "✅ X-XSS-Protection: PRESENT"
else
    echo "⚠️  X-XSS-Protection: MISSING (legacy, but good to have)"
fi

echo ""
echo "🔍 Other Headers:"
echo "$HEADERS" | grep -E "^(Server|X-Powered-By):" || echo "   (none found)"

echo ""
echo "💡 Recommendations:"
grep -q "❌" <<< "$HEADERS" && {
    echo "   Fix critical headers in server/index.ts:"
    echo "   - Enable CSP in Helmet config"
    echo "   - Add HSTS with maxAge: 31536000"
    echo "   - Set frameguard: { action: 'deny' }"
}

echo ""
