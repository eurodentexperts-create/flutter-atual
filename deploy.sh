#!/usr/bin/env bash
# Deployment build script for Replit
# Ensures proper environment setup regardless of package manager

set -e  # Exit on error

echo "🚀 Starting deployment build..."

# Check if bun is available, otherwise use node/npm
if command -v bun &> /dev/null; then
    echo "✓ Using Bun for build"
    bun run build
else
    echo "✓ Using npm for build"
    npm run build
fi

echo "✅ Build completed successfully!"
