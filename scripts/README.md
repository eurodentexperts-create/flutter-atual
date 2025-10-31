# Deployment Scripts

This directory contains deployment automation scripts for the GSA Automotive project.

## 📁 Available Scripts

### 1. `rollback.sh` - Emergency Rollback Tool

Fast rollback to previous releases in case of critical issues.

```bash
# Interactive mode (recommended)
./scripts/rollback.sh

# Direct rollback to specific tag
./scripts/rollback.sh v1.2.5
```

**Features:**
- Lists last 10 releases
- Automatic backup before rollback
- Post-rollback sanity checks
- Runs smoke tests automatically
- **SLA: < 30 minutes for complete rollback**

### 2. `release.sh` - Release Management

Create versioned releases with semantic versioning.

```bash
./scripts/release.sh
```

**Features:**
- Semantic versioning (MAJOR.MINOR.PATCH)
- Automatic changelog generation
- Git tag creation with timestamps
- Protection against duplicate tags
- Automatic push to remote (optional)

**Version Types:**
- **PATCH** (1.0.0 → 1.0.1): Bug fixes
- **MINOR** (1.0.0 → 1.1.0): New features, backwards compatible
- **MAJOR** (1.0.0 → 2.0.0): Breaking changes

### 3. `smoke-tests.sh` - Post-Deploy Verification

Automated tests for critical endpoints.

```bash
# Local testing
./scripts/smoke-tests.sh

# Production testing
BASE_URL=https://example.com ./scripts/smoke-tests.sh

# Custom credentials
TEST_USERNAME=user TEST_PASSWORD=pass ./scripts/smoke-tests.sh
```

**Tests:**
- ✅ Health check (`GET /health`)
- ✅ Authentication (`POST /api/login`)
- ✅ Service Orders (`GET /api/service-orders`)
- ✅ Clients (`GET /api/clients`)

**Exit Codes:**
- `0` = All tests passed
- `1` = At least one test failed

## 🚀 Quick Start

### Before Deploying

1. **Test locally**
   ```bash
   bun run dev
   ./scripts/smoke-tests.sh
   ```

2. **Create release**
   ```bash
   ./scripts/release.sh
   # Follow interactive prompts
   ```

3. **Deploy to production**
   ```bash
   # Your deployment process here
   ```

4. **Verify deployment**
   ```bash
   BASE_URL=https://your-domain.com ./scripts/smoke-tests.sh
   ```

### Emergency Rollback

If deployment fails:

```bash
./scripts/rollback.sh
# Select previous stable version
# Script will handle backup and verification
```

## 📖 Full Documentation

See [docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md) for complete deployment guide including:
- Step-by-step deploy process
- Rollback procedures
- Troubleshooting
- Best practices
- Checklists

## 🔧 Requirements

- Git
- Bash 4.0+
- curl
- Bun or NPM

## 📝 Logs

All scripts generate logs in `logs/` directory:
- `logs/rollback-*.log`
- `logs/release-*.log`
- `logs/smoke-tests-*.log`

## ⚙️ Environment Variables

### Smoke Tests
- `BASE_URL` - Server URL (default: http://localhost:5000)
- `TEST_USERNAME` - Test user (default: admin)
- `TEST_PASSWORD` - Test password (default: admin)

## 🎯 Best Practices

1. **Always run smoke tests** before and after deployment
2. **Create releases** for every production deploy
3. **Test rollback procedure** regularly (quarterly recommended)
4. **Keep backups** for at least 30 days
5. **Monitor logs** after every deployment

## 🆘 Support

For issues or questions:
1. Check [docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md)
2. Review script logs in `logs/`
3. Run scripts with `--help` flag

---

**Last updated:** 2025-10-30
