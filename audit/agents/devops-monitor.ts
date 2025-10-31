import { readFile, access } from 'fs/promises';
import { constants } from 'fs';
import { relative } from 'path';
import {
  AuditAgent,
  AuditAgentResult,
  AuditFinding,
  AuditSeverity,
  DevOpsMonitorConfig,
  DEFAULT_CONFIG,
} from '@shared/audit';
import { scanDirectory, fileContains } from '../utils/file-scanner';

/**
 * DevOps Monitor Agent
 * 
 * Analyzes CI/CD pipelines, deployment practices, and operational readiness including:
 * - CI/CD pipeline efficiency (build caching, parallel jobs)
 * - Deployment documentation completeness
 * - Rollback procedures
 * - Environment variable management
 * - Secret management (hardcoded secrets, .env files committed)
 * - Build time optimization opportunities
 * - Health check endpoints
 * - Monitoring and alerting setup (Sentry, logs)
 * - Backup procedures and policies
 * - Log management
 */
export class DevOpsMonitorAgent implements AuditAgent {
  readonly name = 'devops-monitor';
  readonly description = 'Analyzes CI/CD pipelines, deployment practices, and operational readiness';
  
  private config: {
    maxBuildTime: number;
    checkCaching: boolean;
    checkSecrets: boolean;
  };
  
  constructor(config?: DevOpsMonitorConfig) {
    const defaults = DEFAULT_CONFIG.agents.devopsMonitor!;
    this.config = {
      maxBuildTime: config?.maxBuildTime ?? defaults.maxBuildTime!,
      checkCaching: config?.checkCaching ?? defaults.checkCaching!,
      checkSecrets: config?.checkSecrets ?? defaults.checkSecrets!,
    };
  }
  
  async run(): Promise<AuditAgentResult> {
    const startTime = Date.now();
    const findings: AuditFinding[] = [];
    
    try {
      console.log('[DevOpsMonitor] Starting DevOps audit...');
      
      // Run all checks
      findings.push(...await this.checkCICDPipeline());
      findings.push(...await this.checkDeploymentDocs());
      findings.push(...await this.checkRollbackProcedures());
      findings.push(...await this.checkEnvironmentVariables());
      findings.push(...await this.checkSecretManagement());
      findings.push(...await this.checkHealthChecks());
      findings.push(...await this.checkMonitoring());
      findings.push(...await this.checkLogManagement());
      findings.push(...await this.checkBackupProcedures());
      findings.push(...await this.checkBuildOptimization());
      
      // Calculate statistics
      const stats = {
        critical: findings.filter(f => f.severity === 'critical').length,
        high: findings.filter(f => f.severity === 'high').length,
        medium: findings.filter(f => f.severity === 'medium').length,
        low: findings.filter(f => f.severity === 'low').length,
        info: findings.filter(f => f.severity === 'info').length,
        total: findings.length,
      };
      
      console.log(`[DevOpsMonitor] Found ${stats.total} issues (critical: ${stats.critical}, high: ${stats.high}, medium: ${stats.medium})`);
      
      return {
        agentName: this.name,
        status: 'success',
        findings,
        executionTime: Date.now() - startTime,
        stats,
      };
    } catch (error) {
      console.error('[DevOpsMonitor] Error:', error);
      return {
        agentName: this.name,
        status: 'failed',
        findings,
        executionTime: Date.now() - startTime,
        error: error instanceof Error ? error.message : String(error),
        stats: {
          critical: 0,
          high: 0,
          medium: 0,
          low: 0,
          info: 0,
          total: 0,
        },
      };
    }
  }
  
  /**
   * Check CI/CD pipeline configuration
   */
  private async checkCICDPipeline(): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      // Check if codemagic.yaml exists
      const configPath = 'codemagic.yaml';
      const content = await readFile(configPath, 'utf-8');
      
      // Check for caching configuration
      if (this.config.checkCaching) {
        if (!content.includes('cache:') || !content.includes('cache_paths:')) {
          findings.push({
            severity: 'medium',
            problem: 'No dependency caching configured in CI/CD pipeline',
            impact: 'Slower CI builds (2-5 minutes overhead per build), wastes CI minutes, increases costs, and delays deployments. Every build downloads dependencies from scratch.',
            solution: 'Add caching for dependencies in codemagic.yaml:\n\ncache:\n  cache_paths:\n    - $HOME/.pub-cache\n    - $HOME/.gradle/caches\n    - flutter_app/.dart_tool\n    - flutter_app/build\n    - node_modules',
            files: [configPath],
            category: 'ci-cd',
            metadata: {
              potentialTimeSavings: '3-5m per build',
              costImpact: 'High - reduces CI minutes consumption',
            },
            suggestedCode: 'cache:\n  cache_paths:\n    - $HOME/.pub-cache\n    - $HOME/.gradle/caches\n    - flutter_app/.dart_tool\n    - flutter_app/build',
          });
        } else {
          // Caching exists, verify it's comprehensive
          const hasFlutterCache = content.includes('.pub-cache') || content.includes('FLUTTER_ROOT');
          const hasGradleCache = content.includes('.gradle');
          const hasNodeCache = content.includes('node_modules');
          
          const missingCaches: string[] = [];
          if (!hasFlutterCache) missingCaches.push('Flutter/Dart');
          if (!hasGradleCache) missingCaches.push('Gradle');
          if (!hasNodeCache) missingCaches.push('Node.js');
          
          if (missingCaches.length > 0) {
            findings.push({
              severity: 'low',
              problem: `Incomplete caching configuration: Missing ${missingCaches.join(', ')} caches`,
              impact: `Build times not fully optimized. Missing caches for ${missingCaches.join(', ')} means those dependencies are re-downloaded every build.`,
              solution: `Add missing cache paths to codemagic.yaml:\n${missingCaches.map(c => {
                if (c === 'Flutter/Dart') return '- $HOME/.pub-cache\n- flutter_app/.dart_tool';
                if (c === 'Gradle') return '- $HOME/.gradle/caches';
                if (c === 'Node.js') return '- node_modules';
                return '';
              }).filter(Boolean).join('\n')}`,
              files: [configPath],
              category: 'ci-cd',
              metadata: { missingCaches },
            });
          }
        }
      }
      
      // Check for parallel jobs
      const workflows = content.match(/workflows:/g) || [];
      if (workflows.length === 1) {
        findings.push({
          severity: 'low',
          problem: 'Single CI/CD workflow - no parallel jobs configured',
          impact: 'Sequential builds take longer. Parallel workflows (e.g., lint + test + build) can reduce total build time by 30-50%.',
          solution: 'Consider splitting workflows to run in parallel:\n- Linting workflow (fast feedback)\n- Testing workflow\n- Build workflow\n\nThis provides faster feedback on lint errors without waiting for full build.',
          files: [configPath],
          category: 'ci-cd',
          metadata: {
            currentWorkflows: workflows.length,
            recommendation: 'Split into 3+ workflows',
          },
        });
      }
      
      // Check for test execution in CI
      if (!content.includes('flutter test') && !content.includes('vitest run')) {
        findings.push({
          severity: 'high',
          problem: 'No automated tests running in CI/CD pipeline',
          impact: 'Broken code can be deployed to production. CI/CD should verify that tests pass before deploying.',
          solution: 'Add test execution steps to codemagic.yaml:\n\nscripts:\n  - name: Run backend tests\n    script: bun vitest run --reporter=verbose\n  - name: Run frontend tests  \n    script: cd flutter_app && flutter test',
          files: [configPath],
          category: 'ci-cd',
        });
      }
      
      // Check for max build duration
      const buildTimeMatch = content.match(/max_build_duration:\s*(\d+)/);
      if (buildTimeMatch) {
        const maxBuildTime = parseInt(buildTimeMatch[1], 10);
        if (maxBuildTime > this.config.maxBuildTime * 6) { // Convert minutes to 10-minute units
          findings.push({
            severity: 'low',
            problem: `High max build duration configured: ${maxBuildTime} minutes`,
            impact: 'Long build times waste CI resources and delay deployments. Builds should complete in under 10-15 minutes for fast feedback.',
            solution: `Optimize build time or reduce max_build_duration to ${this.config.maxBuildTime} minutes. Investigate slow steps and optimize caching, dependency installation, and build processes.`,
            files: [configPath],
            category: 'ci-cd',
            metadata: {
              currentMaxBuildTime: maxBuildTime,
              recommendedMaxBuildTime: this.config.maxBuildTime,
            },
          });
        }
      }
      
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        findings.push({
          severity: 'critical',
          problem: 'No CI/CD configuration file found (codemagic.yaml)',
          impact: 'No automated builds, tests, or deployments. All releases must be done manually, which is error-prone and slow.',
          solution: 'Create codemagic.yaml with CI/CD pipeline configuration. Include:\n- Automated testing\n- Build artifacts\n- Deployment automation\n- Caching for dependencies',
          files: [],
          category: 'ci-cd',
        });
      }
    }
    
    return findings;
  }
  
  /**
   * Check deployment documentation
   */
  private async checkDeploymentDocs(): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    const requiredDocs = [
      { file: 'docs/deployment-rollback-guide.md', topic: 'Deployment and rollback guide' },
      { file: 'docs/DEPLOY.md', topic: 'Deployment instructions' },
      { file: 'docs/MONITORING.md', topic: 'Monitoring setup' },
      { file: 'docs/BACKUP_POLICY.md', topic: 'Backup policy' },
    ];
    
    const missingDocs: string[] = [];
    
    for (const doc of requiredDocs) {
      try {
        await access(doc.file, constants.R_OK);
        
        // Check if doc is comprehensive (>100 lines)
        const content = await readFile(doc.file, 'utf-8');
        const lines = content.split('\n').length;
        
        if (lines < 50) {
          findings.push({
            severity: 'medium',
            problem: `Deployment documentation is too brief: ${doc.file} (${lines} lines)`,
            impact: `${doc.topic} documentation is incomplete. Team members may not have enough information for safe deployments, leading to errors and downtime.`,
            solution: `Expand ${doc.file} to include:\n- Step-by-step procedures\n- Prerequisites and dependencies\n- Examples and screenshots\n- Troubleshooting section\n- Emergency contacts`,
            files: [doc.file],
            category: 'documentation',
            metadata: { currentLines: lines, recommendedMinLines: 50 },
          });
        }
      } catch (error) {
        missingDocs.push(doc.topic);
      }
    }
    
    if (missingDocs.length > 0) {
      findings.push({
        severity: 'high',
        problem: `Missing critical deployment documentation: ${missingDocs.join(', ')}`,
        impact: 'Team cannot deploy safely without documentation. Missing docs lead to deployment errors, downtime, and knowledge silos. New team members cannot onboard effectively.',
        solution: `Create comprehensive documentation in docs/ directory:\n${missingDocs.map(d => `- ${d}`).join('\n')}\n\nEach doc should include:\n- Purpose and scope\n- Prerequisites\n- Step-by-step procedures\n- Troubleshooting\n- Emergency procedures`,
        files: ['docs/'],
        category: 'documentation',
        metadata: { missingDocs },
      });
    }
    
    return findings;
  }
  
  /**
   * Check rollback procedures
   */
  private async checkRollbackProcedures(): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      // Check for rollback script
      await access('scripts/rollback.sh', constants.R_OK);
      
      // Verify script is executable
      const content = await readFile('scripts/rollback.sh', 'utf-8');
      if (!content.includes('#!/bin/bash') && !content.includes('#!/bin/sh')) {
        findings.push({
          severity: 'medium',
          problem: 'Rollback script missing shebang',
          impact: 'Script may not execute properly in all environments.',
          solution: 'Add shebang at top of scripts/rollback.sh:\n#!/bin/bash',
          files: ['scripts/rollback.sh'],
          category: 'deployment',
        });
      }
      
      // Check if rollback script has basic safety checks
      const hasSafetyChecks = content.includes('set -e') || content.includes('set -euo pipefail');
      if (!hasSafetyChecks) {
        findings.push({
          severity: 'medium',
          problem: 'Rollback script lacks error handling (set -e)',
          impact: 'Script continues executing after errors, potentially leaving system in inconsistent state during rollback.',
          solution: 'Add error handling at top of scripts/rollback.sh:\nset -euo pipefail',
          files: ['scripts/rollback.sh'],
          category: 'deployment',
          suggestedCode: '#!/bin/bash\nset -euo pipefail\n\n# Rest of script...',
        });
      }
    } catch (error) {
      findings.push({
        severity: 'high',
        problem: 'No automated rollback script found (scripts/rollback.sh)',
        impact: 'Cannot quickly rollback failed deployments. Manual rollbacks are slow (15-30 minutes), error-prone, and increase downtime during incidents.',
        solution: 'Create scripts/rollback.sh with automated rollback procedure:\n1. Identify previous stable release\n2. Stop current services\n3. Restore previous version\n4. Restart services\n5. Run smoke tests\n6. Notify team\n\nTarget rollback time: <5 minutes',
        files: [],
        category: 'deployment',
        metadata: { criticalityLevel: 'high' },
      });
    }
    
    // Check rollback documentation
    try {
      const rollbackDoc = await readFile('docs/deployment-rollback-guide.md', 'utf-8');
      
      // Check for essential rollback sections
      const requiredSections = [
        { keyword: 'rollback', section: 'Rollback procedures' },
        { keyword: 'emergency', section: 'Emergency procedures' },
        { keyword: 'restore', section: 'Backup restore instructions' },
      ];
      
      const missingSections: string[] = [];
      for (const section of requiredSections) {
        if (!rollbackDoc.toLowerCase().includes(section.keyword)) {
          missingSections.push(section.section);
        }
      }
      
      if (missingSections.length > 0) {
        findings.push({
          severity: 'medium',
          problem: `Rollback documentation missing critical sections: ${missingSections.join(', ')}`,
          impact: 'Incomplete rollback guide may not cover all failure scenarios. During incidents, missing procedures cause confusion and delays.',
          solution: `Add missing sections to docs/deployment-rollback-guide.md:\n${missingSections.map(s => `- ${s}`).join('\n')}`,
          files: ['docs/deployment-rollback-guide.md'],
          category: 'documentation',
          metadata: { missingSections },
        });
      }
    } catch (error) {
      // Already flagged in checkDeploymentDocs
    }
    
    return findings;
  }
  
  /**
   * Check environment variable management
   */
  private async checkEnvironmentVariables(): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      // Check for .env.example
      await access('.env.example', constants.R_OK);
      
      // Verify .env is in .gitignore
      try {
        const gitignore = await readFile('.gitignore', 'utf-8');
        if (!gitignore.includes('.env')) {
          findings.push({
            severity: 'critical',
            problem: '.env file not in .gitignore',
            impact: 'Environment variables with secrets may be committed to Git, exposing API keys, passwords, and tokens publicly. Critical security vulnerability.',
            solution: 'Add to .gitignore:\n.env\n.env.local\n.env.*.local',
            files: ['.gitignore'],
            category: 'security',
            suggestedCode: '# Environment variables\n.env\n.env.local\n.env.*.local',
          });
        }
      } catch (error) {
        findings.push({
          severity: 'high',
          problem: 'No .gitignore file found',
          impact: 'All files including .env secrets may be committed to Git. Critical security issue.',
          solution: 'Create .gitignore with at minimum:\nnode_modules/\n.env\n.env.local\n.env.*.local\nbuild/\ndist/',
          files: [],
          category: 'security',
        });
      }
      
      // Check for env validator
      try {
        await access('server/utils/env-validator.ts', constants.R_OK);
      } catch (error) {
        findings.push({
          severity: 'medium',
          problem: 'No environment variable validation',
          impact: 'Missing or invalid environment variables may cause runtime crashes. App fails to start with cryptic errors.',
          solution: 'Create server/utils/env-validator.ts to validate required env vars at startup:\n- Check all required vars are present\n- Validate format (URLs, numbers, etc)\n- Fail fast with clear error messages',
          files: [],
          category: 'reliability',
        });
      }
    } catch (error) {
      findings.push({
        severity: 'medium',
        problem: 'No .env.example template file',
        impact: 'Developers don\'t know which environment variables are required. Setup is difficult, leading to configuration errors.',
        solution: 'Create .env.example with all required variables (without values):\n# Database\nDATABASE_URL=\n\n# Sentry\nSENTRY_DSN=\n\n# API Keys\nAPI_KEY=',
        files: [],
        category: 'documentation',
      });
    }
    
    return findings;
  }
  
  /**
   * Check secret management and scan for hardcoded secrets
   */
  private async checkSecretManagement(): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    if (!this.config.checkSecrets) {
      return findings;
    }
    
    try {
      // Scan for potential hardcoded secrets in source code
      const serverFiles = await scanDirectory('server', {
        extensions: ['.ts', '.js'],
        exclude: ['node_modules', '__tests__', '.test.ts'],
      });
      
      const clientFiles = await scanDirectory('client/src', {
        extensions: ['.ts', '.tsx', '.js'],
        exclude: ['node_modules', '__tests__', '.test.tsx'],
      });
      
      const allFiles = [...serverFiles, ...clientFiles];
      
      const secretPatterns = [
        { 
          pattern: /(?:api[_-]?key|apikey|api[_-]?secret|password|passwd|pwd|secret[_-]?key|private[_-]?key|access[_-]?token)\s*[=:]\s*["'](?!.*process\.env)(?!.*import\.meta\.env)[a-zA-Z0-9+/=]{8,}["']/gi,
          type: 'Hardcoded secret (API key, password, or token)',
        },
        {
          pattern: /Bearer\s+[a-zA-Z0-9\-._~+/]+=*/g,
          type: 'Hardcoded Bearer token',
        },
        {
          pattern: /(?:postgres|mysql|mongodb):\/\/[^:]+:[^@]+@/g,
          type: 'Hardcoded database credential in connection string',
        },
      ];
      
      const secretFindings: Array<{ file: string; type: string; line: number }> = [];
      
      for (const file of allFiles) {
        try {
          const content = await readFile(file, 'utf-8');
          const lines = content.split('\n');
          
          for (const { pattern, type } of secretPatterns) {
            for (let i = 0; i < lines.length; i++) {
              const line = lines[i];
              
              // Skip comments and test files
              if (line.trim().startsWith('//') || line.trim().startsWith('*')) continue;
              if (file.includes('test') || file.includes('__tests__')) continue;
              
              if (pattern.test(line)) {
                secretFindings.push({
                  file: relative('.', file),
                  type,
                  line: i + 1,
                });
              }
            }
          }
        } catch (error) {
          // Skip files that can't be read
        }
      }
      
      if (secretFindings.length > 0) {
        findings.push({
          severity: 'critical',
          problem: `Found ${secretFindings.length} potential hardcoded secret${secretFindings.length > 1 ? 's' : ''} in source code`,
          impact: 'Hardcoded secrets in source code are a critical security vulnerability. If code is pushed to Git (even private repos), secrets are exposed. Attackers can access your database, APIs, and services.',
          solution: 'Replace all hardcoded secrets with environment variables:\n\n// BAD:\nconst apiKey = "sk_live_abc123def456";\n\n// GOOD:\nconst apiKey = process.env.API_KEY;\n\nMove secrets to .env file and ensure .env is in .gitignore.',
          files: secretFindings.map(f => f.file),
          category: 'security',
          metadata: {
            secretCount: secretFindings.length,
            examples: secretFindings.slice(0, 3).map(f => `${f.file}:${f.line} (${f.type})`),
          },
        });
      }
      
      // Check if .env file is committed to git (very dangerous)
      try {
        await access('.env', constants.R_OK);
        
        // Try to check if .env is tracked by git
        // This is a basic check - in production you'd use git ls-files
        const gitignore = await readFile('.gitignore', 'utf-8');
        if (!gitignore.includes('.env')) {
          findings.push({
            severity: 'critical',
            problem: '.env file exists but is not in .gitignore - may be committed to Git',
            impact: 'If .env is committed, all secrets (API keys, passwords, tokens) are exposed in Git history forever, even if later removed.',
            solution: '1. Add .env to .gitignore immediately\n2. Check git history: git log --all --full-history -- .env\n3. If committed, rotate ALL secrets immediately\n4. Use git-filter-branch or BFG Repo Cleaner to remove from history',
            files: ['.env', '.gitignore'],
            category: 'security',
          });
        }
      } catch (error) {
        // .env doesn't exist, which is fine
      }
      
    } catch (error) {
      console.warn('[DevOpsMonitor] Error checking secrets:', error);
    }
    
    return findings;
  }
  
  /**
   * Check for health check endpoints
   */
  private async checkHealthChecks(): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      // Check if health check endpoint exists
      const routesFile = 'server/routes.ts';
      const content = await readFile(routesFile, 'utf-8');
      
      const hasHealthCheck = 
        content.includes('/health') || 
        content.includes('/healthz') || 
        content.includes('/ping') ||
        content.includes('/status');
      
      if (!hasHealthCheck) {
        findings.push({
          severity: 'high',
          problem: 'No health check endpoint configured',
          impact: 'Cannot monitor if application is running and healthy. Load balancers, monitoring systems, and orchestrators cannot detect failures. Leads to serving traffic to unhealthy instances.',
          solution: 'Add health check endpoint in server/routes.ts:\n\napp.get(\'/health\', (req, res) => {\n  res.status(200).json({ \n    status: \'healthy\',\n    timestamp: new Date().toISOString(),\n    uptime: process.uptime()\n  });\n});',
          files: [routesFile],
          category: 'monitoring',
          suggestedCode: 'app.get(\'/health\', (req, res) => {\n  res.status(200).json({ \n    status: \'healthy\',\n    timestamp: new Date().toISOString(),\n    uptime: process.uptime(),\n    version: process.env.npm_package_version\n  });\n});',
        });
      } else {
        // Health check exists, verify it's comprehensive
        const checksDatabase = content.includes('db.query') || content.includes('pool.query');
        
        if (!checksDatabase) {
          findings.push({
            severity: 'medium',
            problem: 'Health check endpoint doesn\'t verify database connectivity',
            impact: 'Health check passes even when database is down. System reports as healthy but cannot serve requests. Leads to cascading failures.',
            solution: 'Enhance health check to verify database:\n\napp.get(\'/health\', async (req, res) => {\n  try {\n    await db.query(\'SELECT 1\');\n    res.status(200).json({ status: \'healthy\', database: \'connected\' });\n  } catch (error) {\n    res.status(503).json({ status: \'unhealthy\', database: \'disconnected\' });\n  }\n});',
            files: [routesFile],
            category: 'monitoring',
          });
        }
      }
    } catch (error) {
      findings.push({
        severity: 'high',
        problem: 'Cannot verify health check endpoint - routes file not found',
        impact: 'Unable to determine if health checks are configured.',
        solution: 'Ensure server/routes.ts exists and includes health check endpoint.',
        files: [],
        category: 'monitoring',
      });
    }
    
    return findings;
  }
  
  /**
   * Check monitoring and alerting setup
   */
  private async checkMonitoring(): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      // Check for Sentry configuration
      const sentryConfig = 'server/config/sentry.ts';
      await access(sentryConfig, constants.R_OK);
      
      // Verify Sentry is properly initialized
      const content = await readFile(sentryConfig, 'utf-8');
      
      // Check for data sanitization
      if (!content.includes('beforeSend')) {
        findings.push({
          severity: 'medium',
          problem: 'Sentry configured but missing data sanitization (beforeSend hook)',
          impact: 'Sensitive data (passwords, tokens, PII) may be sent to Sentry, violating privacy and security policies.',
          solution: 'Add beforeSend hook to sanitize data in server/config/sentry.ts:\n\nbeforeSend(event) {\n  // Remove sensitive headers\n  if (event.request?.headers) {\n    delete event.request.headers[\'authorization\'];\n    delete event.request.headers[\'cookie\'];\n  }\n  return event;\n}',
          files: [sentryConfig],
          category: 'security',
        });
      }
      
      // Check for performance monitoring
      if (!content.includes('tracesSampleRate')) {
        findings.push({
          severity: 'low',
          problem: 'Sentry error tracking configured but performance monitoring not enabled',
          impact: 'Cannot monitor API response times, slow queries, or performance regressions. Performance issues go undetected until users complain.',
          solution: 'Enable performance monitoring in server/config/sentry.ts:\n\ntracesSampleRate: 0.1, // Sample 10% of transactions',
          files: [sentryConfig],
          category: 'monitoring',
        });
      }
    } catch (error) {
      findings.push({
        severity: 'high',
        problem: 'No error tracking/monitoring configured (Sentry)',
        impact: 'Production errors go unnoticed until users report them. No visibility into application health, error rates, or performance issues. Cannot proactively fix bugs.',
        solution: 'Set up error tracking with Sentry:\n1. Create account at sentry.io\n2. Create server/config/sentry.ts\n3. Initialize in server/index.ts\n4. Configure environment variables (SENTRY_DSN)\n5. Add to frontend (client/src/main.tsx) and mobile (flutter_app/lib/main.dart)',
        files: [],
        category: 'monitoring',
        metadata: {
          recommendedTools: ['Sentry', 'Datadog', 'New Relic'],
        },
      });
    }
    
    return findings;
  }
  
  /**
   * Check log management
   */
  private async checkLogManagement(): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      // Check for winston logger
      const loggerPath = 'server/utils/logger.ts';
      await access(loggerPath, constants.R_OK);
      
      const content = await readFile(loggerPath, 'utf-8');
      
      // Check for log rotation
      if (!content.includes('DailyRotateFile') && !content.includes('rotate')) {
        findings.push({
          severity: 'medium',
          problem: 'Logging configured but no log rotation',
          impact: 'Log files grow indefinitely, filling up disk space. Can cause server crashes when disk is full. Makes debugging difficult due to huge log files.',
          solution: 'Add log rotation to server/utils/logger.ts using winston-daily-rotate-file:\n\nimport DailyRotateFile from \'winston-daily-rotate-file\';\n\nconst transport = new DailyRotateFile({\n  filename: \'logs/application-%DATE%.log\',\n  datePattern: \'YYYY-MM-DD\',\n  maxSize: \'20m\',\n  maxFiles: \'14d\'\n});',
          files: [loggerPath],
          category: 'operations',
        });
      }
      
      // Check for structured logging
      if (!content.includes('json') && !content.includes('JSON')) {
        findings.push({
          severity: 'low',
          problem: 'Logs not in structured format (JSON)',
          impact: 'Difficult to parse and analyze logs programmatically. Cannot use log aggregation tools effectively. Troubleshooting takes longer.',
          solution: 'Use JSON format for logs in server/utils/logger.ts:\n\nformat: winston.format.combine(\n  winston.format.timestamp(),\n  winston.format.json()\n)',
          files: [loggerPath],
          category: 'operations',
        });
      }
    } catch (error) {
      findings.push({
        severity: 'medium',
        problem: 'No structured logging configured (Winston)',
        impact: 'Using console.log() makes debugging production issues difficult. Cannot filter, search, or aggregate logs. No log levels, timestamps, or context.',
        solution: 'Install and configure Winston logger:\n1. Install: bun add winston\n2. Create server/utils/logger.ts\n3. Configure transports (console, file)\n4. Add log rotation\n5. Use throughout application:\n\nimport logger from \'./utils/logger\';\nlogger.info(\'User logged in\', { userId: user.id });',
        files: [],
        category: 'operations',
      });
    }
    
    // Check for logs directory
    try {
      await access('logs', constants.R_OK);
    } catch (error) {
      findings.push({
        severity: 'low',
        problem: 'No logs directory',
        impact: 'Application logs may not be persisted. Cannot debug production issues or analyze historical data.',
        solution: 'Create logs/ directory and add to .gitignore:\n\nmkdir -p logs\necho "logs/" >> .gitignore',
        files: [],
        category: 'operations',
      });
    }
    
    return findings;
  }
  
  /**
   * Check backup procedures
   */
  private async checkBackupProcedures(): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      // Check for backup script
      await access('scripts/backup-rotation.sh', constants.R_OK);
      
      // Check for backup scheduler
      try {
        await access('server/backup-scheduler.ts', constants.R_OK);
      } catch (error) {
        findings.push({
          severity: 'high',
          problem: 'Backup script exists but no automated scheduler',
          impact: 'Backups must be run manually, leading to forgotten backups and data loss risk. Manual processes are unreliable.',
          solution: 'Create server/backup-scheduler.ts with automated daily backups using node-cron:\n\nimport cron from \'node-cron\';\n\ncron.schedule(\'0 0 * * *\', async () => {\n  await createBackup();\n});',
          files: [],
          category: 'operations',
        });
      }
      
      // Check for backup policy documentation
      try {
        const backupPolicy = await readFile('docs/BACKUP_POLICY.md', 'utf-8');
        
        // Check for retention policy
        if (!backupPolicy.includes('retention') && !backupPolicy.includes('Retention')) {
          findings.push({
            severity: 'medium',
            problem: 'Backup policy documentation missing retention policy',
            impact: 'No clear guidelines on how long to keep backups. May keep too many (wasting space) or too few (cannot restore from older backups).',
            solution: 'Add retention policy to docs/BACKUP_POLICY.md:\n- Daily backups: 30 days\n- Weekly backups: 12 weeks\n- Monthly backups: 12 months',
            files: ['docs/BACKUP_POLICY.md'],
            category: 'documentation',
          });
        }
      } catch (error) {
        // Already flagged in checkDeploymentDocs
      }
      
      // Check for backup directory
      try {
        await access('backups', constants.R_OK);
      } catch (error) {
        findings.push({
          severity: 'medium',
          problem: 'No backups directory found',
          impact: 'Backups may not be stored locally. If backup script fails silently, data loss risk increases.',
          solution: 'Create backups/ directory:\nmkdir -p backups',
          files: [],
          category: 'operations',
        });
      }
    } catch (error) {
      findings.push({
        severity: 'critical',
        problem: 'No backup procedures configured',
        impact: 'No protection against data loss. Hardware failures, bugs, or malicious actions can result in permanent data loss. Critical business continuity issue.',
        solution: 'Implement backup system:\n1. Create scripts/backup-rotation.sh for automated backups\n2. Create server/backup-scheduler.ts for scheduling\n3. Schedule daily backups at off-peak hours\n4. Implement retention policy (30 days daily, 12 months monthly)\n5. Test restore procedure monthly\n6. Document in docs/BACKUP_POLICY.md',
        files: [],
        category: 'operations',
        metadata: {
          criticalityLevel: 'critical',
          dataLossRisk: 'High',
        },
      });
    }
    
    return findings;
  }
  
  /**
   * Check build optimization opportunities
   */
  private async checkBuildOptimization(): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const configPath = 'codemagic.yaml';
      const content = await readFile(configPath, 'utf-8');
      
      // Check for build splitting
      if (!content.includes('split-per-abi')) {
        findings.push({
          severity: 'low',
          problem: 'Android builds not split by ABI',
          impact: 'Larger APK files (10-20MB overhead per build). Users download unnecessary binaries for architectures they don\'t use. Wastes bandwidth and storage.',
          solution: 'Add ABI splitting in codemagic.yaml:\n\nflutter build apk --release --split-per-abi',
          files: [configPath],
          category: 'ci-cd',
          metadata: {
            potentialSizeSavings: '10-20MB per APK',
          },
        });
      }
      
      // Check for incremental builds
      if (!content.includes('--no-build-cache') && !content.includes('build_cache')) {
        findings.push({
          severity: 'info',
          problem: 'No explicit build cache configuration',
          impact: 'Builds may not be using incremental compilation optimally. Could save 20-30% build time.',
          solution: 'Ensure Flutter build cache is enabled (default behavior). Verify cache_paths includes build/ directory.',
          files: [configPath],
          category: 'ci-cd',
        });
      }
      
      // Check for code shrinking/minification
      if (!content.includes('--obfuscate') && !content.includes('proguard')) {
        findings.push({
          severity: 'low',
          problem: 'No code obfuscation or shrinking configured for production builds',
          impact: 'Larger app size (2-5MB overhead) and easier reverse engineering. App performance may be slightly slower.',
          solution: 'Add code shrinking to production builds:\n\nflutter build apk --release --obfuscate --split-debug-info=./debug-info',
          files: [configPath],
          category: 'ci-cd',
          metadata: {
            benefits: ['Smaller app size', 'Better security', 'Faster downloads'],
          },
        });
      }
    } catch (error) {
      // Already flagged in checkCICDPipeline if file doesn't exist
    }
    
    return findings;
  }
  
  /**
   * Helper to check if file exists
   */
  private async fileExists(path: string): Promise<boolean> {
    try {
      await access(path, constants.R_OK);
      return true;
    } catch {
      return false;
    }
  }
}
