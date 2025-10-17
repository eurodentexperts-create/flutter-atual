#!/usr/bin/env bash
set -e

# Set library path for bcrypt native module
export LD_LIBRARY_PATH="/nix/store/xvzz97yk73hw03v5dhhz3j47ggwf1yq1-gcc-13.2.0-lib/lib:${LD_LIBRARY_PATH}"

# Run server with bun
cd /home/runner/workspace
exec bun run server/index.ts
