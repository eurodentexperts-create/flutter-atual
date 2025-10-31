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

### 4. `backup-rotation.sh` - Backup Retention Management

Automated backup rotation implementing retention policies.

```bash
# Normal execution
./scripts/backup-rotation.sh

# Dry-run mode (simulate without deleting)
DRY_RUN=true ./scripts/backup-rotation.sh

# Custom backup directory
BACKUP_DIR=/path/to/backups ./scripts/backup-rotation.sh

# Custom retention policies
DAILY_RETENTION_DAYS=45 MONTHLY_RETENTION_MONTHS=24 ./scripts/backup-rotation.sh
```

**Retention Policy:**
- ✅ Last 30 daily backups
- ✅ 1 backup per month for 12 months
- ✅ Automatic cleanup of old backups
- ✅ Detailed logging of all operations

**Features:**
- Smart backup classification (daily vs. monthly)
- Protected backup identification
- Automatic space management
- Comprehensive logging
- Dry-run mode for safety

**Note:** This script runs automatically after each scheduled backup (23:30 daily).

## ⚙️ Environment Variables

### Smoke Tests
- `BASE_URL` - Server URL (default: http://localhost:5000)
- `TEST_USERNAME` - Test user (default: admin)
- `TEST_PASSWORD` - Test password (default: admin)

### Backup Rotation
- `BACKUP_DIR` - Backup directory (default: ./backups)
- `LOG_FILE` - Log file path (default: ./logs/backup-rotation.log)
- `DAILY_RETENTION_DAYS` - Days to keep daily backups (default: 30)
- `MONTHLY_RETENTION_MONTHS` - Months to keep monthly backups (default: 12)
- `DRY_RUN` - Simulate mode without deleting (default: false)

## 🎯 Best Practices

1. **Always run smoke tests** before and after deployment
2. **Create releases** for every production deploy
3. **Test rollback procedure** regularly (quarterly recommended)
4. **Keep backups** for at least 30 days (automated via backup-rotation.sh)
5. **Monitor logs** after every deployment
6. **Test backup rotation** in dry-run mode before production use
7. **Verify backup integrity** monthly

## 🆘 Support

For issues or questions:
1. Check [docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md)
2. Check [docs/BACKUP_POLICY.md](../docs/BACKUP_POLICY.md) for backup info
3. Review script logs in `logs/`
4. Run scripts with `--help` flag

---

**Last updated:** 2025-10-31
