#!/bin/bash
export PATH=/home/runner/.local/bin:$PATH
cd /home/runner/workspace
NODE_ENV=development exec ./node_modules/.bin/tsx server/index.ts
