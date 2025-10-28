#!/bin/bash
# Script de diagnóstico - Bundle Size Analysis
# Uso: ./audit/scripts/check-bundle-size.sh

echo "🔍 GSA - Bundle Size Diagnostic"
echo "================================"
echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "❌ node_modules not found. Run 'bun install' first."
    exit 1
fi

echo "📦 Building production bundle..."
bun run build 2>&1 | tee /tmp/build-output.txt

echo ""
echo "📊 Bundle Analysis:"
echo "-------------------"

# Extract bundle sizes
grep -E "dist/.*.js" /tmp/build-output.txt | while read line; do
    echo "$line"
done

echo ""
echo "📈 Summary:"
total_size=$(grep -oP '\d+\.\d+ kB' /tmp/build-output.txt | awk '{sum+=$1} END {print sum}')
echo "Total Bundle Size: ${total_size} kB"

if (( $(echo "$total_size > 500" | bc -l) )); then
    echo "❌ FAIL: Bundle exceeds 500KB limit"
    echo "   Current: ${total_size}KB"
    echo "   Limit: 500KB"
    echo "   Overage: $(echo "$total_size - 500" | bc)KB (+$(echo "scale=1; ($total_size - 500) / 500 * 100" | bc)%)"
else
    echo "✅ PASS: Bundle within 500KB limit"
fi

echo ""
echo "🔍 Largest chunks:"
grep -E "dist/.*.js" /tmp/build-output.txt | sort -t'│' -k3 -rn | head -10

echo ""
echo "💡 Recommendations:"
echo "   1. Implement code splitting (vite.config.ts)"
echo "   2. Add React.lazy to large components"
echo "   3. Use dynamic imports for heavy libraries"
echo ""
