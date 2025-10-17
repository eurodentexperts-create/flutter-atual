# ⚡ Quick Deployment Fix - Action Required

## 🚨 Problem
Deployment fails with: **"npm command not found"**

## ✅ The Fix (2 minutes)

I cannot automatically edit the `.replit` file, so you need to make this small change:

### Step 1: Open `.replit` file
Click on `.replit` in your Files panel

### Step 2: Find these lines (around line 11-12):
```toml
build = ["npm", "run", "build"]
run = ["npm", "run", "start"]
```

### Step 3: Change `"npm"` to `"bun"`:
```toml
build = ["bun", "run", "build"]
run = ["bun", "run", "start"]
```

### Step 4: Save & Redeploy
- Save the file (Ctrl+S / Cmd+S)
- Click "Deploy" again

**That's it!** ✅ Your deployment should now work.

---

## 🛠️ Alternative: Use Shell Commands (No .replit edit needed)

If you prefer not to edit `.replit`, use these commands instead:

Change lines 11-12 to:
```toml
build = ["sh", "-c", "bun run build"]
run = ["sh", "-c", "bun run start"]
```

---

## 📋 What I've Created

I've created several helper files to support deployment:

✅ `DEPLOYMENT_FIX_GUIDE.md` - Complete troubleshooting guide  
✅ `deploy.sh` - Smart deployment script  
✅ `npm` wrapper - Redirects npm to bun  
✅ `.profile` - Environment setup  
✅ Helper scripts in `node_modules/.bin/`

These files will help if you use Solution 3 from the guide.

---

## ⚙️ Why This Happened

- Your project uses **Bun** (not npm)
- The `.replit` deployment config still points to npm
- In dev, `npm` is symlinked to `bun` (works fine)
- In deployment, this symlink doesn't exist (fails)

**Fix:** Update `.replit` to use `bun` directly ✅

---

## 🔍 Verify It Works

After the fix, test locally:

```bash
bun run build   # Should succeed
bun run start   # Should succeed
```

Then redeploy - it should work! 🎉
