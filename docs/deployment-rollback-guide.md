# 📦 Deployment & Rollback Strategy - GSA Automotive

## Table of Contents
- [Deployment Process](#deployment-process)
- [Rollback Strategy](#rollback-strategy)
- [Smoke Tests](#smoke-tests)
- [Release Management](#release-management)
- [Emergency Procedures](#emergency-procedures)

---

## 🚀 Deployment Process

### Pre-Deployment Checklist

✅ **Code Quality**
- [ ] All tests passing (`bun vitest run`)
- [ ] Flutter tests passing (`cd flutter_app && flutter test`)
- [ ] No critical LSP errors
- [ ] Code reviewed and approved

✅ **Dependencies**
- [ ] Dependencies up to date
- [ ] No security vulnerabilities (`bun audit`)
- [ ] Lock files committed

✅ **Configuration**
- [ ] Environment variables validated
- [ ] Sentry DSN configured (production only)
- [ ] Database migrations ready (if any)

✅ **Documentation**
- [ ] CHANGELOG updated
- [ ] API documentation current
- [ ] Release notes prepared

### Deployment Steps

#### 1. **Tag Release**
```bash
# Create and push release tag
git tag -a v1.2.3 -m "Release v1.2.3 - Feature description"
git push origin v1.2.3
```

#### 2. **CI/CD Pipeline (CodeMagic)**
The CI/CD pipeline automatically triggers on push to `main` branch:

**Android Production Build:**
1. Cache dependencies (Flutter SDK, Gradle)
2. Get Flutter packages
3. Generate localizations (`flutter gen-l10n`)
4. Run backend tests (`bun vitest run`)
5. Run frontend tests (`flutter test`)
6. Analyze code (`flutter analyze`)
7. Build APK/AAB

**iOS Production Build:**
1. Cache dependencies (Flutter SDK, CocoaPods)
2. Get Flutter packages
3. Generate localizations
4. Install pods
5. Run tests (backend + frontend)
6. Analyze code
7. Build IPA

#### 3. **Monitor Build**
- Watch CodeMagic dashboard for build status
- Review test results
- Check for any warnings or errors

#### 4. **Deploy to Stores**
**Android (Google Play):**
- Automatic upload via CodeMagic
- Create release in Play Console
- Gradual rollout: 10% → 50% → 100%

**iOS (App Store):**
- Automatic upload via CodeMagic
- Submit for review in App Store Connect
- Phased release: 7 days gradual rollout

#### 5. **Post-Deployment Verification**
Run smoke tests (see below) immediately after deployment.

---

## 🔄 Rollback Strategy

### When to Rollback

Rollback immediately if:
- Critical bug affecting core functionality
- Data corruption or loss
- Security vulnerability introduced
- Performance degradation >50%
- Crash rate >5%

### Rollback Methods

#### Method 1: Revert to Previous Release (RECOMMENDED)

**Android:**
```bash
# In Google Play Console:
# 1. Go to Release management → App releases
# 2. Click "Manage" on current production release
# 3. Click "Deactivate" on problematic version
# 4. Previous version automatically becomes active
```

**iOS:**
```bash
# In App Store Connect:
# 1. Go to App Store → Versions
# 2. Remove current version from sale
# 3. Submit previous version for review (expedited)
```

**Estimated Time:** 5-30 minutes

#### Method 2: Emergency Hotfix

If rollback not possible (e.g., database schema changed):
```bash
# 1. Create hotfix branch from last stable tag
git checkout -b hotfix/v1.2.4 v1.2.2

# 2. Apply critical fix
git cherry-pick <commit-hash>

# 3. Tag and push
git tag -a v1.2.4 -m "Hotfix: Critical bug fix"
git push origin hotfix/v1.2.4 v1.2.4

# 4. Trigger emergency build in CodeMagic
```

**Estimated Time:** 1-2 hours

#### Method 3: Database Rollback (Last Resort)

⚠️ **DANGER ZONE - Only if database corrupted**

```bash
# 1. Stop all services
# 2. Restore from latest backup
cd backups
latest_backup=$(ls -t backup-*.json | head -1)
bun run scripts/restore-backup.ts $latest_backup

# 3. Verify data integrity
bun run scripts/verify-data.ts

# 4. Restart services
```

**Estimated Time:** 15-60 minutes

---

## ✅ Smoke Tests

### Automated Smoke Tests

Run after every deployment:

```bash
# Backend smoke test
bun run scripts/smoke-test-backend.sh

# Mobile app smoke test (manual for now)
# See checklist below
```

### Manual Smoke Test Checklist

#### Core Functionality (5 minutes)
- [ ] **Authentication**
  - Login with valid credentials
  - Logout successfully
  - Session persists across refresh

- [ ] **Service Orders**
  - Create new service order
  - View existing orders
  - Update order status
  - Delete order (soft delete)

- [ ] **Clients**
  - Create new client
  - View client details
  - Edit client information
  - Search clients

- [ ] **Financial**
  - View financial dashboard
  - Create payment request
  - Approve/reject requests
  - Generate invoice

#### Performance (2 minutes)
- [ ] Dashboard loads in <3 seconds
- [ ] List views load <1000 items in <2 seconds
- [ ] Image upload completes in <5 seconds
- [ ] Search returns results in <1 second

#### Critical Paths (3 minutes)
- [ ] Mobile app opens without crash
- [ ] Camera/gallery integration works
- [ ] Offline mode syncs when online
- [ ] Push notifications received

---

## 📋 Release Management

### Version Numbering

Follow Semantic Versioning (SemVer):
- **MAJOR.MINOR.PATCH** (e.g., 2.1.3)
- **MAJOR**: Breaking changes
- **MINOR**: New features (backward compatible)
- **PATCH**: Bug fixes

### Release Cycle

- **Weekly releases**: Every Monday at 10:00 AM (Lisbon time)
- **Hotfixes**: As needed (within 24 hours of critical bug)
- **Major releases**: Quarterly (with 2-week beta testing)

### Git Workflow

```
main (production)
  ↑
  └── release/v1.2.0 (release candidate)
       ↑
       └── develop (integration)
            ↑
            └── feature/* (features)
            └── fix/* (bug fixes)
            └── hotfix/* (emergency fixes)
```

### Release Branches

```bash
# Create release branch
git checkout -b release/v1.2.0 develop

# Finalize version numbers, changelogs
# ... make final adjustments ...

# Merge to main
git checkout main
git merge --no-ff release/v1.2.0
git tag -a v1.2.0

# Merge back to develop
git checkout develop
git merge --no-ff release/v1.2.0

# Delete release branch
git branch -d release/v1.2.0
```

---

## 🚨 Emergency Procedures

### Incident Response (P0 - Critical)

**1. Alert (0-5 min)**
- Sentry alert triggers
- On-call engineer notified
- Create incident channel

**2. Assess (5-15 min)**
- Check error rates in Sentry
- Review recent deployments
- Identify affected users %

**3. Decide (15-20 min)**
- Rollback if >5% users affected
- Hotfix if <5% and fix is quick
- Disable feature if isolated

**4. Execute (20-50 min)**
- Follow rollback procedure (see above)
- Communicate to stakeholders
- Monitor metrics

**5. Verify (50-60 min)**
- Run smoke tests
- Check error rates dropped
- Confirm user reports

**6. Postmortem (24-48 hours)**
- Document timeline
- Root cause analysis
- Action items to prevent recurrence

### Communication Templates

**Internal (Team Slack):**
```
🚨 INCIDENT ALERT

Severity: P0 - Critical
Impact: 15% of users unable to create service orders
Started: 2025-10-31 14:23 UTC
Status: Investigating

Actions:
- Analyzing logs
- Preparing rollback
- ETA: 30 minutes

Lead: @engineer
```

**External (Users):**
```
We're aware of an issue affecting service order creation.
Our team is working on a fix. Updates in 30 minutes.
```

### Rollback Decision Matrix

| Impact | Error Rate | User Complaints | Action |
|--------|-----------|----------------|--------|
| High | >5% | >10 | ROLLBACK NOW |
| Medium | 2-5% | 5-10 | HOTFIX within 2h |
| Low | <2% | <5 | Monitor, fix in next release |

---

## 📊 Monitoring & Metrics

### Key Metrics

**Health Indicators:**
- Error rate: <0.1%
- Crash rate: <0.5%
- API response time: <500ms (p95)
- Build success rate: >95%

**Deployment Metrics:**
- Deployment frequency: Weekly
- Lead time: <2 hours
- MTTR (Mean Time To Recovery): <30 minutes
- Change failure rate: <5%

### Monitoring Tools

- **Sentry**: Error tracking and performance
- **CodeMagic**: CI/CD pipeline status
- **Google Play Console**: Crash reports, ANRs
- **App Store Connect**: Crash reports, reviews

---

## 📝 Checklists

### Pre-Deployment Checklist
```markdown
- [ ] All tests passing
- [ ] Dependencies updated
- [ ] Environment variables validated
- [ ] CHANGELOG updated
- [ ] Release notes prepared
- [ ] Stakeholders notified
- [ ] Rollback plan reviewed
```

### Post-Deployment Checklist
```markdown
- [ ] Smoke tests passed
- [ ] Error rates normal
- [ ] Performance metrics baseline
- [ ] User feedback monitored
- [ ] Documentation updated
- [ ] Team notified
```

### Rollback Checklist
```markdown
- [ ] Incident documented
- [ ] Team alerted
- [ ] Users notified
- [ ] Rollback method selected
- [ ] Backup verified (if needed)
- [ ] Rollback executed
- [ ] Smoke tests passed
- [ ] Monitoring confirmed
- [ ] Postmortem scheduled
```

---

## 🔗 Additional Resources

- [CI/CD Configuration](../codemagic.yaml)
- [Testing Strategy](../server/__tests__/README.md)
- [Backup & Restore](../scripts/backup-rotation.sh)
- [Security Guidelines](./security-guidelines.md)

---

**Last Updated:** 2025-10-31  
**Maintained By:** DevOps Team  
**Review Frequency:** Quarterly
