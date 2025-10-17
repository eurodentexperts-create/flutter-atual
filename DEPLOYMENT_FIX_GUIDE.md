# 🔧 Replit Deployment Fix Guide

## Problem

The deployment is failing with: **"npm command not found during build process"**

This happens because:
1. The `.replit` file is configured to use `npm` for deployment
2. The deployment environment doesn't have `npm` in PATH
3. The project uses **Bun**, not npm

## Root Cause

The `.replit` file contains:

```toml
[deployment]
deploymentTarget = "autoscale"
build = ["npm", "run", "build"]
run = ["npm", "run", "start"]
```

But the deployment environment can't find `npm`.

## ✅ Solutions (Choose One)

### Solution 1: Update .replit File (RECOMMENDED)

You need to manually edit the `.replit` file to use Bun instead of npm:

1. Open `.replit` file
2. Find the `[deployment]` section (around line 9-12)
3. Change from:
   ```toml
   [deployment]
   deploymentTarget = "autoscale"
   build = ["npm", "run", "build"]
   run = ["npm", "run", "start"]
   ```
   
4. To:
   ```toml
   [deployment]
   deploymentTarget = "autoscale"
   build = ["bun", "run", "build"]
   run = ["bun", "run", "start"]
   ```

5. Save and redeploy

### Solution 2: Fix Module Order

Alternatively, ensure Node.js is the primary runtime:

1. Open `.replit` file
2. Change line 1 from:
   ```toml
   modules = ["nodejs-20", "web", "postgresql-16", "java-21", "bun"]
   ```
   
3. To (move bun to first):
   ```toml
   modules = ["bun", "nodejs-20", "web", "postgresql-16", "java-21"]
   ```

4. Keep deployment using npm (it will use the symlink)

### Solution 3: Use Wrapper Scripts

The project now includes `npm` wrapper scripts that redirect to `bun`:

- `./npm` - npm wrapper in project root
- `./node_modules/.bin/npm` - npm wrapper in node_modules
- `./deploy.sh` - deployment build script

Update `.replit` deployment to:

```toml
[deployment]
deploymentTarget = "autoscale"  
build = ["./deploy.sh"]
run = ["bun", "run", "start"]
```

### Solution 4: Use Direct Node.js

If you want to use actual npm/node instead of Bun:

1. Ensure `nodejs-20` is first in modules list
2. Run: `npm install` (to create proper node_modules)
3. Update deployment to use `npm` (should work with proper node install)

## 🧪 Testing the Fix

After applying any solution, test deployment:

1. Go to Replit Console
2. Run: `npm run build` (should work)
3. Run: `npm run start` (should work)
4. If both work, deployment should succeed

## 📋 Files Created

Helper files created to assist deployment:

| File | Purpose |
|------|---------|
| `npm` | Wrapper script that redirects to bun |
| `npx` | Symlink to npm wrapper |
| `deploy.sh` | Smart deployment script (detects bun/npm) |
| `.profile` | Environment setup for deployment |
| `.replitrc` | Alternative environment setup |
| `Procfile` | Standard deployment config |
| `node_modules/.bin/npm` | npm wrapper in node_modules |

## 🎯 Quick Fix (Easiest)

The **fastest solution** is to manually edit `.replit` file:

1. Click on `.replit` in the Files panel
2. Find line 11-12 (the `build` and `run` lines)
3. Change `"npm"` to `"bun"` on both lines
4. Save (Ctrl+S)
5. Redeploy

**Before:**
```toml
build = ["npm", "run", "build"]
run = ["npm", "run", "start"]
```

**After:**
```toml
build = ["bun", "run", "build"]
run = ["bun", "run", "start"]
```

## 🔍 Verification

After fixing, verify the deployment works:

```bash
# Test build command
bun run build

# Test start command (in another terminal)
bun run start
```

Both should work without errors.

## ❓ Why This Happened

- The project was initialized with npm configuration
- Bun was added later for development
- Deployment config wasn't updated to use Bun
- The development environment has `npm -> bun` symlink
- Deployment environment doesn't have this symlink

## 📞 Need Help?

If none of these solutions work:

1. Check Replit Console for full error logs
2. Verify modules are loaded: `which bun && which npm && which node`
3. Check deployment logs in Replit Dashboard
4. Ensure `.replit` file is properly saved

---

**Remember:** The `.replit` file controls how Replit builds and runs your app. Making sure it uses the correct package manager (Bun) is essential for successful deployment.
