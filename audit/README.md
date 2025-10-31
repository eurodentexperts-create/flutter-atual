# 🔍 GSA Audit System - Quick Start

## Running Audits

### Run All Audits
```bash
bun run audit/orchestrator.ts
```

### Run Specific Agent
```bash
# Code quality analysis
bun run audit/orchestrator.ts code-reviewer

# Backend/API analysis
bun run audit/orchestrator.ts backend-auditor

# UI/UX and accessibility
bun run audit/orchestrator.ts uiux-inspector

# Test coverage and quality
bun run audit/orchestrator.ts qa-testing

# CI/CD and deployment
bun run audit/orchestrator.ts devops-monitor

# Security and compliance
bun run audit/orchestrator.ts security-auditor
```

## Output

Reports are generated in `audit/reports/[timestamp]/`:
- `report.md` - Human-readable executive summary
- `report.json` - Machine-readable structured data
- `agents/` - Individual agent detailed reports

## Documentation

See [docs/audit-system.md](../docs/audit-system.md) for full documentation.

## Adding to Package Scripts (Manual)

If needed, you can manually add these to `package.json`:

```json
{
  "scripts": {
    "audit": "bun run audit/orchestrator.ts",
    "audit:code-review": "bun run audit/orchestrator.ts code-reviewer",
    "audit:backend": "bun run audit/orchestrator.ts backend-auditor",
    "audit:uiux": "bun run audit/orchestrator.ts uiux-inspector",
    "audit:qa": "bun run audit/orchestrator.ts qa-testing",
    "audit:devops": "bun run audit/orchestrator.ts devops-monitor",
    "audit:security": "bun run audit/orchestrator.ts security-auditor"
  }
}
```

Then you can run `bun audit` instead of the full command.
