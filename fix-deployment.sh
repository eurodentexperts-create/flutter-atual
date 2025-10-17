#!/usr/bin/env bash
# Automated deployment fix script
# Attempts to fix the npm not found error

set -e

echo "🔧 Fixing Replit Deployment Configuration..."
echo ""

# Check if .replit file exists
if [ ! -f ".replit" ]; then
    echo "❌ Error: .replit file not found"
    exit 1
fi

echo "📋 Current deployment configuration:"
grep -A 2 "\[deployment\]" .replit
echo ""

# Create backup
echo "💾 Creating backup..."
cp .replit .replit.backup
echo "✓ Backup created: .replit.backup"
echo ""

# Show what will change
echo "🔄 Will change:"
echo "  FROM: build = [\"npm\", \"run\", \"build\"]"
echo "  TO:   build = [\"bun\", \"run\", \"build\"]"
echo ""
echo "  FROM: run = [\"npm\", \"run\", \"start\"]"
echo "  TO:   run = [\"bun\", \"run\", \"start\"]"
echo ""

read -p "Apply this fix? (y/N): " -n 1 -r
echo ""

if [[ $REPLY =~ ^[Yy]$ ]]; then
    # Apply the fix
    sed -i 's/build = \["npm", "run", "build"\]/build = ["bun", "run", "build"]/' .replit
    sed -i 's/run = \["npm", "run", "start"\]/run = ["bun", "run", "start"]/' .replit
    
    echo "✅ Fix applied successfully!"
    echo ""
    echo "📋 New deployment configuration:"
    grep -A 2 "\[deployment\]" .replit
    echo ""
    echo "🚀 Next steps:"
    echo "  1. Test locally: bun run build"
    echo "  2. Test start: bun run start"
    echo "  3. If both work, redeploy your app"
    echo ""
    echo "💡 If it doesn't work, restore backup with:"
    echo "   cp .replit.backup .replit"
else
    echo "❌ Fix cancelled. No changes made."
    echo ""
    echo "To fix manually, edit .replit file:"
    echo "  - Change 'npm' to 'bun' in build and run commands"
    echo "  - See DEPLOYMENT_FIX_SUMMARY.md for details"
fi
