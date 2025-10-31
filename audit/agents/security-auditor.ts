import { readFile } from 'fs/promises';
import { relative } from 'path';
import {
  AuditAgent,
  AuditAgentResult,
  AuditFinding,
  AuditSeverity,
  SecurityAuditorConfig,
  DEFAULT_CONFIG,
} from '@shared/audit';
import { scanDirectory } from '../utils/file-scanner';

/**
 * Security Auditor Agent
 * 
 * Identifies security vulnerabilities and compliance issues including:
 * - Hardcoded secrets and API keys
 * - SQL injection vulnerabilities
 * - XSS vulnerabilities (dangerouslySetInnerHTML, unescaped user input)
 * - Missing CSRF protection
 * - Weak authentication (password requirements, rate limiting)
 * - Missing input validation
 * - Insecure dependencies (old packages with known vulnerabilities)
 * - Missing security headers (CSP, HSTS, X-Frame-Options)
 * - Data encryption issues
 * - LGPD/GDPR compliance (data handling, consent, right to deletion)
 * - Exposed sensitive data in logs
 */
export class SecurityAuditorAgent implements AuditAgent {
  readonly name = 'security-auditor';
  readonly description = 'Identifies security vulnerabilities and compliance issues';
  
  private config: {
    dependencyAge: number;
    passwordMinLength: number;
    checkCWE: boolean;
    checkCompliance: boolean;
  };
  
  constructor(config?: SecurityAuditorConfig) {
    const defaults = DEFAULT_CONFIG.agents.securityAuditor!;
    this.config = {
      dependencyAge: config?.dependencyAge ?? defaults.dependencyAge!,
      passwordMinLength: config?.passwordMinLength ?? defaults.passwordMinLength!,
      checkCWE: config?.checkCWE ?? defaults.checkCWE!,
      checkCompliance: config?.checkCompliance ?? defaults.checkCompliance!,
    };
  }
  
  async run(): Promise<AuditAgentResult> {
    const startTime = Date.now();
    const findings: AuditFinding[] = [];
    
    try {
      console.log('[SecurityAuditor] Starting security audit...');
      
      // Scan all code files
      const serverFiles = await this.scanServerFiles();
      const clientFiles = await this.scanClientFiles();
      const sharedFiles = await this.scanSharedFiles();
      const allFiles = [...serverFiles, ...clientFiles, ...sharedFiles];
      
      console.log(`[SecurityAuditor] Analyzing ${allFiles.length} files (${serverFiles.length} server, ${clientFiles.length} client, ${sharedFiles.length} shared)`);
      
      // Run all security checks
      findings.push(...await this.checkHardcodedSecrets(allFiles));
      findings.push(...await this.checkSqlInjection(serverFiles));
      findings.push(...await this.checkXssVulnerabilities(clientFiles));
      findings.push(...await this.checkCsrfProtection(serverFiles));
      findings.push(...await this.checkAuthentication(serverFiles));
      findings.push(...await this.checkSecurityHeaders(serverFiles));
      findings.push(...await this.checkInsecureDependencies());
      findings.push(...await this.checkDataEncryption(serverFiles));
      findings.push(...await this.checkSensitiveLogging(allFiles));
      
      if (this.config.checkCompliance) {
        findings.push(...await this.checkGdprCompliance(allFiles));
      }
      
      // Calculate statistics
      const stats = {
        critical: findings.filter(f => f.severity === 'critical').length,
        high: findings.filter(f => f.severity === 'high').length,
        medium: findings.filter(f => f.severity === 'medium').length,
        low: findings.filter(f => f.severity === 'low').length,
        info: findings.filter(f => f.severity === 'info').length,
        total: findings.length,
      };
      
      console.log(`[SecurityAuditor] Found ${stats.total} security issues (critical: ${stats.critical}, high: ${stats.high}, medium: ${stats.medium})`);
      
      return {
        agentName: this.name,
        status: 'success',
        findings,
        executionTime: Date.now() - startTime,
        stats,
        metadata: {
          filesAnalyzed: allFiles.length,
          checksPerformed: 10,
        },
      };
    } catch (error) {
      console.error('[SecurityAuditor] Error:', error);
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
   * Scan server TypeScript files
   */
  private async scanServerFiles(): Promise<string[]> {
    try {
      return await scanDirectory('server', {
        extensions: ['.ts', '.js'],
        exclude: ['node_modules', '__tests__', '.test.ts', '.d.ts', 'vite.ts'],
      });
    } catch (error) {
      console.warn('[SecurityAuditor] Error scanning server files:', error);
      return [];
    }
  }
  
  /**
   * Scan client TypeScript/TSX files
   */
  private async scanClientFiles(): Promise<string[]> {
    try {
      return await scanDirectory('client/src', {
        extensions: ['.ts', '.tsx'],
        exclude: ['node_modules', '__tests__', '.test.ts', '.test.tsx', '.d.ts'],
      });
    } catch (error) {
      console.warn('[SecurityAuditor] Error scanning client files:', error);
      return [];
    }
  }
  
  /**
   * Scan shared TypeScript files
   */
  private async scanSharedFiles(): Promise<string[]> {
    try {
      return await scanDirectory('shared', {
        extensions: ['.ts'],
        exclude: ['node_modules', '__tests__', '.test.ts', '.d.ts'],
      });
    } catch (error) {
      console.warn('[SecurityAuditor] Error scanning shared files:', error);
      return [];
    }
  }
  
  /**
   * Check for hardcoded secrets and API keys
   * CWE-798: Use of Hard-coded Credentials
   */
  private async checkHardcodedSecrets(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    // Patterns that indicate hardcoded secrets
    const secretPatterns = [
      {
        pattern: /(?:api[_-]?key|apikey)\s*[:=]\s*['"](?!process\.env)[a-zA-Z0-9_-]{20,}['"]/gi,
        name: 'API Key',
        severity: 'critical' as AuditSeverity,
      },
      {
        pattern: /(?:api[_-]?secret|apisecret)\s*[:=]\s*['"](?!process\.env)[a-zA-Z0-9_-]{20,}['"]/gi,
        name: 'API Secret',
        severity: 'critical' as AuditSeverity,
      },
      {
        pattern: /(?:password|passwd|pwd)\s*[:=]\s*['"](?!process\.env)(?!.*\{\{)(?!.*\$\{)[^'"]{8,}['"]/gi,
        name: 'Password',
        severity: 'critical' as AuditSeverity,
      },
      {
        pattern: /(?:token|auth[_-]?token)\s*[:=]\s*['"](?!process\.env)[a-zA-Z0-9_-]{20,}['"]/gi,
        name: 'Authentication Token',
        severity: 'critical' as AuditSeverity,
      },
      {
        pattern: /(?:jwt[_-]?secret|jwtsecret)\s*[:=]\s*['"](?!process\.env)[a-zA-Z0-9_-]{20,}['"]/gi,
        name: 'JWT Secret',
        severity: 'critical' as AuditSeverity,
      },
      {
        pattern: /(?:database[_-]?url|db[_-]?url)\s*[:=]\s*['"](?!process\.env)(?:postgres|mysql|mongodb):\/\/[^'"]+['"]/gi,
        name: 'Database URL',
        severity: 'critical' as AuditSeverity,
      },
      {
        pattern: /(?:private[_-]?key|privatekey)\s*[:=]\s*['"](?!process\.env)(?:-----BEGIN|[a-zA-Z0-9+/=]{100,})['"]/gi,
        name: 'Private Key',
        severity: 'critical' as AuditSeverity,
      },
    ];
    
    for (const file of files) {
      try {
        const content = await readFile(file, 'utf-8');
        const relPath = relative('.', file);
        
        // Skip test files and mocks
        if (relPath.includes('test') || relPath.includes('mock') || relPath.includes('example')) {
          continue;
        }
        
        for (const secretPattern of secretPatterns) {
          const matches = content.match(secretPattern.pattern);
          
          if (matches && matches.length > 0) {
            // Extract line numbers for context
            const lines = content.split('\n');
            const matchedLines: number[] = [];
            lines.forEach((line, idx) => {
              if (secretPattern.pattern.test(line)) {
                matchedLines.push(idx + 1);
              }
            });
            
            findings.push({
              severity: secretPattern.severity,
              problem: `Hardcoded ${secretPattern.name} found in ${relPath}`,
              impact: `${secretPattern.name} exposed in source code and version control. This allows unauthorized access to sensitive resources, potential data breaches, and violates security best practices. Attackers can extract credentials from source code.`,
              solution: `Move ${secretPattern.name} to environment variables. Use process.env.${secretPattern.name.toUpperCase().replace(/\s+/g, '_')} and store the actual value in .env file (excluded from git). Never commit secrets to version control.`,
              files: [relPath],
              category: 'security',
              metadata: {
                cwe: 'CWE-798',
                compliance: ['LGPD', 'GDPR', 'PCI-DSS'],
                secretType: secretPattern.name,
                lines: matchedLines.slice(0, 3),
                matchCount: matches.length,
              },
              references: [
                'https://cwe.mitre.org/data/definitions/798.html',
                'https://owasp.org/www-community/vulnerabilities/Use_of_hard-coded_password',
              ],
              suggestedCode: `// BAD:\nconst ${secretPattern.name.toLowerCase().replace(/\s+/g, '_')} = "hardcoded_secret";\n\n// GOOD:\nconst ${secretPattern.name.toLowerCase().replace(/\s+/g, '_')} = process.env.${secretPattern.name.toUpperCase().replace(/\s+/g, '_')};\nif (!${secretPattern.name.toLowerCase().replace(/\s+/g, '_')}) {\n  throw new Error('${secretPattern.name} not configured');\n}`,
            });
          }
        }
      } catch (error) {
        // Skip files that can't be read
      }
    }
    
    return findings;
  }
  
  /**
   * Check for SQL injection vulnerabilities
   * CWE-89: SQL Injection
   */
  private async checkSqlInjection(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    for (const file of files) {
      try {
        const content = await readFile(file, 'utf-8');
        const relPath = relative('.', file);
        
        // Pattern 1: String concatenation in SQL queries
        const sqlConcatPattern = /(?:db\.query|db\.execute|db\.run)\s*\(\s*['"`].*\+.*['"`]/g;
        const concatenationMatches = content.match(sqlConcatPattern);
        
        if (concatenationMatches && concatenationMatches.length > 0) {
          findings.push({
            severity: 'critical',
            problem: `SQL injection vulnerability via string concatenation in ${relPath}`,
            impact: 'Attackers can execute arbitrary SQL commands, leading to data theft, data manipulation, authentication bypass, or complete database compromise. This is one of the most critical web vulnerabilities (OWASP Top 10).',
            solution: 'Never use string concatenation for SQL queries. Use parameterized queries with Drizzle ORM. Use eq(), like(), and other Drizzle operators instead of raw SQL with string concatenation.',
            files: [relPath],
            category: 'security',
            metadata: {
              cwe: 'CWE-89',
              owasp: 'A03:2021 - Injection',
              compliance: ['LGPD', 'GDPR', 'PCI-DSS'],
              matchCount: concatenationMatches.length,
            },
            references: [
              'https://cwe.mitre.org/data/definitions/89.html',
              'https://owasp.org/www-community/attacks/SQL_Injection',
            ],
            suggestedCode: `// BAD (SQL Injection):\nconst query = "SELECT * FROM users WHERE email = '" + userInput + "'";\ndb.query(query);\n\n// GOOD (Parameterized with Drizzle):\nimport { eq } from 'drizzle-orm';\nconst result = await db.query.users.findFirst({\n  where: eq(users.email, userInput)\n});`,
          });
        }
        
        // Pattern 2: Template literals in raw SQL
        const templateLiteralPattern = /sql\.raw\s*\(\s*`[^`]*\$\{[^}]+\}[^`]*`\s*\)/g;
        const templateMatches = content.match(templateLiteralPattern);
        
        if (templateMatches && templateMatches.length > 0) {
          findings.push({
            severity: 'high',
            problem: `Potential SQL injection via template literal in sql.raw() in ${relPath}`,
            impact: 'Template literals with user input in raw SQL can be exploited for SQL injection. While less obvious than string concatenation, this is still vulnerable if user input is inserted.',
            solution: 'Avoid sql.raw() with template literals containing variables. Use Drizzle ORM query builder with proper parameterization. If raw SQL is necessary, use sql.raw() with proper parameter binding.',
            files: [relPath],
            category: 'security',
            metadata: {
              cwe: 'CWE-89',
              owasp: 'A03:2021 - Injection',
              matchCount: templateMatches.length,
            },
            references: [
              'https://cwe.mitre.org/data/definitions/89.html',
            ],
            suggestedCode: `// RISKY:\nconst result = await db.run(sql.raw(\`SELECT * FROM users WHERE id = \${userId}\`));\n\n// BETTER (if raw SQL needed):\nconst result = await db.run(sql\`SELECT * FROM users WHERE id = \${userId}\`);\n\n// BEST (use Drizzle ORM):\nconst result = await db.query.users.findFirst({ where: eq(users.id, userId) });`,
          });
        }
        
        // Pattern 3: Direct database query with user input
        const directQueryPattern = /(?:db\.query|db\.execute|db\.run)\s*\(\s*req\.(body|query|params)/g;
        const directMatches = content.match(directQueryPattern);
        
        if (directMatches && directMatches.length > 0) {
          findings.push({
            severity: 'high',
            problem: `Direct use of user input in database query in ${relPath}`,
            impact: 'Using request data directly in queries without validation is dangerous. Even with ORMs, unvalidated input can lead to injection attacks or unexpected behavior.',
            solution: 'Always validate and sanitize user input using Zod schemas before database operations. Use insertSchema.parse(req.body) to validate data.',
            files: [relPath],
            category: 'security',
            metadata: {
              cwe: 'CWE-89',
              matchCount: directMatches.length,
            },
            suggestedCode: `// BAD:\nawait db.query.users.create(req.body);\n\n// GOOD:\nimport { insertUserSchema } from '@shared/schema';\nconst validatedData = insertUserSchema.parse(req.body);\nawait db.query.users.create(validatedData);`,
          });
        }
        
      } catch (error) {
        // Skip files that can't be read
      }
    }
    
    return findings;
  }
  
  /**
   * Check for XSS vulnerabilities
   * CWE-79: Cross-site Scripting (XSS)
   */
  private async checkXssVulnerabilities(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    for (const file of files) {
      try {
        const content = await readFile(file, 'utf-8');
        const relPath = relative('.', file);
        
        // Pattern 1: dangerouslySetInnerHTML usage
        const dangerousHtmlPattern = /dangerouslySetInnerHTML\s*=\s*\{\{?\s*__html:\s*([^}]+)\}/g;
        let match;
        const dangerousMatches: string[] = [];
        
        while ((match = dangerousHtmlPattern.exec(content)) !== null) {
          dangerousMatches.push(match[0]);
        }
        
        if (dangerousMatches.length > 0) {
          // Check if DOMPurify or sanitization is used
          const hasSanitization = content.includes('DOMPurify') || 
                                   content.includes('sanitize') || 
                                   content.includes('xss');
          
          const severity: AuditSeverity = hasSanitization ? 'medium' : 'critical';
          
          findings.push({
            severity,
            problem: `Use of dangerouslySetInnerHTML in ${relPath} ${hasSanitization ? 'without clear sanitization' : ''}`,
            impact: 'XSS vulnerability allows attackers to inject malicious scripts into the page. This can lead to session hijacking, credential theft, defacement, or malware distribution. Critical security risk.',
            solution: hasSanitization 
              ? 'Verify DOMPurify.sanitize() is properly applied to all HTML content. Ensure sanitization happens before dangerouslySetInnerHTML.'
              : 'Never use dangerouslySetInnerHTML with user input. If HTML rendering is required, sanitize content with DOMPurify library first: dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(content) }}',
            files: [relPath],
            category: 'security',
            metadata: {
              cwe: 'CWE-79',
              owasp: 'A03:2021 - Injection',
              compliance: ['LGPD', 'GDPR'],
              matchCount: dangerousMatches.length,
              hasSanitization,
            },
            references: [
              'https://cwe.mitre.org/data/definitions/79.html',
              'https://owasp.org/www-community/attacks/xss/',
            ],
            suggestedCode: `// Install DOMPurify: npm install dompurify @types/dompurify\nimport DOMPurify from 'dompurify';\n\n// BAD:\n<div dangerouslySetInnerHTML={{ __html: userContent }} />\n\n// GOOD:\n<div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(userContent) }} />\n\n// BEST (avoid if possible):\n<div>{userContent}</div>`,
          });
        }
        
        // Pattern 2: Direct innerHTML manipulation
        const innerHtmlPattern = /\.innerHTML\s*=\s*[^;]+;/g;
        const innerHtmlMatches = content.match(innerHtmlPattern);
        
        if (innerHtmlMatches && innerHtmlMatches.length > 0) {
          findings.push({
            severity: 'high',
            problem: `Direct innerHTML manipulation in ${relPath}`,
            impact: 'Setting innerHTML with unsanitized content creates XSS vulnerabilities. Attackers can inject scripts that execute in user browsers.',
            solution: 'Avoid direct innerHTML manipulation. Use React/DOM APIs (textContent, createElement) or sanitize with DOMPurify if HTML is required.',
            files: [relPath],
            category: 'security',
            metadata: {
              cwe: 'CWE-79',
              matchCount: innerHtmlMatches.length,
            },
            suggestedCode: `// BAD:\nelement.innerHTML = userInput;\n\n// GOOD (text only):\nelement.textContent = userInput;\n\n// GOOD (HTML with sanitization):\nelement.innerHTML = DOMPurify.sanitize(userInput);`,
          });
        }
        
        // Pattern 3: eval() usage
        const evalPattern = /\beval\s*\(/g;
        const evalMatches = content.match(evalPattern);
        
        if (evalMatches && evalMatches.length > 0) {
          findings.push({
            severity: 'critical',
            problem: `Use of eval() in ${relPath}`,
            impact: 'eval() executes arbitrary JavaScript code, creating severe security vulnerabilities. Attackers can execute malicious code if they control the input. This is considered a critical anti-pattern.',
            solution: 'Never use eval(). Use safer alternatives like JSON.parse() for data, Function constructor for specific use cases, or refactor to avoid dynamic code execution.',
            files: [relPath],
            category: 'security',
            metadata: {
              cwe: 'CWE-95',
              owasp: 'A03:2021 - Injection',
              matchCount: evalMatches.length,
            },
            references: [
              'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/eval#never_use_eval!',
            ],
            suggestedCode: `// BAD:\nconst result = eval(userInput);\n\n// GOOD (for JSON):\nconst result = JSON.parse(userInput);\n\n// GOOD (for calculations - use a safe math library):\nimport { evaluate } from 'mathjs';\nconst result = evaluate(userInput);`,
          });
        }
        
      } catch (error) {
        // Skip files that can't be read
      }
    }
    
    return findings;
  }
  
  /**
   * Check for CSRF protection
   */
  private async checkCsrfProtection(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      // Check if CSRF middleware is imported and configured
      const serverIndexPath = 'server/index.ts';
      const content = await readFile(serverIndexPath, 'utf-8');
      
      const hasCsrfImport = content.includes('csurf') || content.includes('csrf');
      const hasCsrfMiddleware = content.includes('csrfProtection') || content.includes('csrf(');
      
      if (!hasCsrfImport) {
        findings.push({
          severity: 'critical',
          problem: 'CSRF protection not imported in server configuration',
          impact: 'Cross-Site Request Forgery attacks allow attackers to perform unauthorized actions on behalf of authenticated users. This can lead to data modification, account takeover, or unauthorized transactions.',
          solution: 'Install and configure csurf middleware. Import csurf and apply it to all state-changing endpoints (POST, PUT, PATCH, DELETE).',
          files: [serverIndexPath],
          category: 'security',
          metadata: {
            cwe: 'CWE-352',
            owasp: 'A01:2021 - Broken Access Control',
            compliance: ['LGPD', 'GDPR'],
          },
          references: [
            'https://cwe.mitre.org/data/definitions/352.html',
            'https://owasp.org/www-community/attacks/csrf',
          ],
          suggestedCode: `import csrf from 'csurf';\n\nconst csrfProtection = csrf({ cookie: true });\n\n// Apply to state-changing routes:\napp.post('/api/*', csrfProtection, (req, res) => {\n  // Route handler\n});\n\n// Provide token to frontend:\napp.get('/api/csrf-token', csrfProtection, (req, res) => {\n  res.json({ csrfToken: req.csrfToken() });\n});`,
        });
      } else if (!hasCsrfMiddleware) {
        findings.push({
          severity: 'high',
          problem: 'CSRF middleware imported but not applied to routes',
          impact: 'CSRF protection is available but not enforced. State-changing endpoints remain vulnerable to CSRF attacks.',
          solution: 'Apply CSRF middleware to all POST, PUT, PATCH, DELETE routes. Ensure frontend includes CSRF token in requests.',
          files: [serverIndexPath],
          category: 'security',
          metadata: {
            cwe: 'CWE-352',
          },
        });
      }
      
      // Check if routes have CSRF protection bypassed
      for (const file of files) {
        try {
          const routeContent = await readFile(file, 'utf-8');
          const relPath = relative('.', file);
          
          // Look for routes that might bypass CSRF
          const bypassPattern = /skipCsrf|csrf.*false|csrfProtection.*skip/gi;
          if (bypassPattern.test(routeContent)) {
            findings.push({
              severity: 'medium',
              problem: `CSRF protection bypassed in ${relPath}`,
              impact: 'Bypassing CSRF protection on some routes creates security gaps. Ensure this is intentional and documented.',
              solution: 'Review CSRF bypass. Only skip CSRF for safe methods (GET, HEAD, OPTIONS) or public endpoints. Document the reason for any bypasses.',
              files: [relPath],
              category: 'security',
              metadata: {
                cwe: 'CWE-352',
              },
            });
          }
        } catch (error) {
          // Skip files that can't be read
        }
      }
      
    } catch (error) {
      console.warn('[SecurityAuditor] Error checking CSRF protection:', error);
    }
    
    return findings;
  }
  
  /**
   * Check authentication security
   */
  private async checkAuthentication(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    // Check for password validation
    for (const file of files) {
      try {
        const content = await readFile(file, 'utf-8');
        const relPath = relative('.', file);
        
        // Look for password creation/update without validation
        const passwordSetPattern = /password\s*[:=]\s*(?:req\.body|data)\.password/gi;
        const passwordMatches = content.match(passwordSetPattern);
        
        if (passwordMatches && passwordMatches.length > 0) {
          // Check if there's password validation nearby
          const hasMinLength = content.includes(`min(${this.config.passwordMinLength})`) || 
                              content.includes('password') && content.includes('.min(');
          const hasComplexity = content.includes('regex') || 
                               content.includes('pattern') || 
                               content.includes('refine');
          
          if (!hasMinLength) {
            findings.push({
              severity: 'high',
              problem: `Password set without minimum length validation in ${relPath}`,
              impact: 'Weak passwords make accounts vulnerable to brute-force attacks. Users can set passwords that are easily guessable (e.g., "123", "password").',
              solution: `Enforce minimum password length of ${this.config.passwordMinLength} characters using Zod validation. Add .min(${this.config.passwordMinLength}, 'Password must be at least ${this.config.passwordMinLength} characters') to password schema.`,
              files: [relPath],
              category: 'security',
              metadata: {
                cwe: 'CWE-521',
                compliance: ['LGPD', 'GDPR'],
                minLength: this.config.passwordMinLength,
              },
              references: [
                'https://cwe.mitre.org/data/definitions/521.html',
                'https://owasp.org/www-project-proactive-controls/v3/en/c6-digital-identity',
              ],
              suggestedCode: `import { z } from 'zod';\n\nconst passwordSchema = z.string()\n  .min(${this.config.passwordMinLength}, 'Password must be at least ${this.config.passwordMinLength} characters')\n  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')\n  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')\n  .regex(/[0-9]/, 'Password must contain at least one number');`,
            });
          }
          
          if (!hasComplexity) {
            findings.push({
              severity: 'medium',
              problem: `Password set without complexity requirements in ${relPath}`,
              impact: 'Simple passwords (all lowercase, no numbers) are easier to crack. Complexity requirements significantly improve password strength.',
              solution: 'Add password complexity requirements using Zod regex: uppercase, lowercase, and numbers. Consider special characters for higher security.',
              files: [relPath],
              category: 'security',
              metadata: {
                cwe: 'CWE-521',
              },
              suggestedCode: `const passwordSchema = z.string()\n  .min(${this.config.passwordMinLength})\n  .regex(/[A-Z]/, 'Must contain uppercase')\n  .regex(/[a-z]/, 'Must contain lowercase')\n  .regex(/[0-9]/, 'Must contain number')\n  .regex(/[^A-Za-z0-9]/, 'Must contain special character');`,
            });
          }
        }
        
        // Check for bcrypt usage
        if (content.includes('password') && (content.includes('hash') || content.includes('compare'))) {
          const hasBcrypt = content.includes('bcrypt') || content.includes('argon2');
          
          if (!hasBcrypt && content.includes('createHash')) {
            findings.push({
              severity: 'critical',
              problem: `Insecure password hashing (MD5/SHA) detected in ${relPath}`,
              impact: 'MD5 and SHA algorithms are not suitable for password hashing. They are fast, which allows attackers to crack passwords quickly. Compromised password databases can be broken in hours.',
              solution: 'Use bcrypt or argon2 for password hashing. These are specifically designed for passwords with built-in salting and configurable work factor.',
              files: [relPath],
              category: 'security',
              metadata: {
                cwe: 'CWE-327',
                owasp: 'A02:2021 - Cryptographic Failures',
                compliance: ['LGPD', 'GDPR', 'PCI-DSS'],
              },
              references: [
                'https://cwe.mitre.org/data/definitions/327.html',
                'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html',
              ],
              suggestedCode: `import bcrypt from 'bcryptjs';\n\n// Hash password:\nconst hashedPassword = await bcrypt.hash(password, 10);\n\n// Verify password:\nconst isValid = await bcrypt.compare(password, hashedPassword);`,
            });
          }
        }
        
      } catch (error) {
        // Skip files that can't be read
      }
    }
    
    // Check for rate limiting on auth endpoints
    try {
      const routeFiles = files.filter(f => f.includes('routes'));
      
      for (const file of routeFiles) {
        const content = await readFile(file, 'utf-8');
        const relPath = relative('.', file);
        
        // Check login endpoint
        const hasLoginRoute = /app\.post\(['"](\/api)?\/(?:auth\/)?login['"]/.test(content);
        const hasLoginRateLimit = content.includes('loginRateLimiter') || 
                                   content.includes('authLimiter') || 
                                   content.includes('rateLimit');
        
        if (hasLoginRoute && !hasLoginRateLimit) {
          findings.push({
            severity: 'high',
            problem: `Login endpoint without rate limiting in ${relPath}`,
            impact: 'Without rate limiting, attackers can perform unlimited brute-force login attempts. This allows password guessing attacks, account takeover, and system abuse.',
            solution: 'Apply rate limiting to login endpoint. Limit to 3-5 attempts per IP per minute. Consider account lockout after repeated failures.',
            files: [relPath],
            category: 'security',
            metadata: {
              cwe: 'CWE-307',
              owasp: 'A07:2021 - Identification and Authentication Failures',
            },
            references: [
              'https://cwe.mitre.org/data/definitions/307.html',
            ],
            suggestedCode: `import { loginRateLimiter } from '../middleware/rate-limit';\n\napp.post('/api/auth/login', loginRateLimiter, async (req, res) => {\n  // Login logic\n});`,
          });
        }
      }
    } catch (error) {
      console.warn('[SecurityAuditor] Error checking rate limiting:', error);
    }
    
    return findings;
  }
  
  /**
   * Check security headers configuration
   */
  private async checkSecurityHeaders(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const serverIndexPath = 'server/index.ts';
      const content = await readFile(serverIndexPath, 'utf-8');
      
      // Check for Helmet (security headers middleware)
      const hasHelmet = content.includes('helmet');
      
      if (!hasHelmet) {
        findings.push({
          severity: 'high',
          problem: 'Helmet (security headers) not configured in server',
          impact: 'Missing security headers leave the application vulnerable to clickjacking, XSS, MIME sniffing, and other attacks. Modern browsers rely on these headers for protection.',
          solution: 'Install and configure Helmet middleware to set security headers: CSP, HSTS, X-Frame-Options, X-Content-Type-Options, etc.',
          files: [serverIndexPath],
          category: 'security',
          metadata: {
            cwe: 'CWE-693',
            owasp: 'A05:2021 - Security Misconfiguration',
          },
          suggestedCode: `import helmet from 'helmet';\n\napp.use(helmet({\n  contentSecurityPolicy: {\n    directives: {\n      defaultSrc: ["'self'"],\n      scriptSrc: ["'self'"],\n      styleSrc: ["'self'", "'unsafe-inline'"],\n      imgSrc: ["'self'", "data:", "https:"],\n    },\n  },\n  hsts: {\n    maxAge: 31536000,\n    includeSubDomains: true,\n  },\n}));`,
        });
      } else {
        // Check if CSP is configured
        const hasCSP = content.includes('contentSecurityPolicy') || content.includes('CSP');
        
        if (!hasCSP) {
          findings.push({
            severity: 'medium',
            problem: 'Content Security Policy (CSP) not configured',
            impact: 'CSP provides additional XSS protection by restricting resource loading. Without CSP, the application is more vulnerable to XSS attacks.',
            solution: 'Configure CSP in Helmet to restrict script sources, prevent inline scripts, and control resource loading.',
            files: [serverIndexPath],
            category: 'security',
            metadata: {
              cwe: 'CWE-79',
            },
            suggestedCode: `app.use(helmet({\n  contentSecurityPolicy: {\n    directives: {\n      defaultSrc: ["'self'"],\n      scriptSrc: ["'self'"],\n      objectSrc: ["'none'"],\n      upgradeInsecureRequests: [],\n    },\n  },\n}));`,
          });
        }
        
        // Check for HSTS
        const hasHSTS = content.includes('hsts') || content.includes('strictTransportSecurity');
        
        if (!hasHSTS) {
          findings.push({
            severity: 'medium',
            problem: 'HTTP Strict Transport Security (HSTS) not configured',
            impact: 'Without HSTS, users can be tricked into accessing the site over HTTP (man-in-the-middle attacks). HSTS forces HTTPS connections.',
            solution: 'Configure HSTS in Helmet with maxAge of at least 1 year (31536000 seconds) for production.',
            files: [serverIndexPath],
            category: 'security',
            metadata: {
              cwe: 'CWE-319',
            },
            suggestedCode: `app.use(helmet({\n  hsts: {\n    maxAge: 31536000, // 1 year\n    includeSubDomains: true,\n    preload: true,\n  },\n}));`,
          });
        }
      }
      
    } catch (error) {
      console.warn('[SecurityAuditor] Error checking security headers:', error);
    }
    
    return findings;
  }
  
  /**
   * Check for insecure dependencies
   */
  private async checkInsecureDependencies(): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const packageJsonPath = 'package.json';
      const content = await readFile(packageJsonPath, 'utf-8');
      const packageJson = JSON.parse(content);
      
      // Known vulnerable packages (examples - in production, use npm audit API)
      const knownVulnerable = [
        { 
          name: 'express',
          versions: /^4\.[0-9]\./,
          issue: 'Old Express 4.x versions have known vulnerabilities',
          severity: 'medium' as AuditSeverity,
        },
        {
          name: 'jsonwebtoken',
          versions: /^[0-8]\./,
          issue: 'Old JWT versions have signature bypass vulnerabilities',
          severity: 'critical' as AuditSeverity,
        },
      ];
      
      const allDeps = {
        ...packageJson.dependencies || {},
        ...packageJson.devDependencies || {},
      };
      
      for (const [pkgName, version] of Object.entries(allDeps)) {
        const versionStr = version as string;
        
        // Check against known vulnerabilities
        for (const vuln of knownVulnerable) {
          if (pkgName === vuln.name && vuln.versions.test(versionStr)) {
            findings.push({
              severity: vuln.severity,
              problem: `Potentially vulnerable dependency: ${pkgName}@${versionStr}`,
              impact: vuln.issue + '. Outdated dependencies may contain known security vulnerabilities that attackers can exploit.',
              solution: `Update ${pkgName} to latest stable version. Run 'npm audit' to check for vulnerabilities and 'npm audit fix' to automatically update.`,
              files: [packageJsonPath],
              category: 'security',
              metadata: {
                cwe: 'CWE-1104',
                package: pkgName,
                version: versionStr,
              },
              references: [
                'https://docs.npmjs.com/cli/v8/commands/npm-audit',
              ],
            });
          }
        }
      }
      
      // General recommendation to run npm audit
      findings.push({
        severity: 'info',
        problem: 'Regular dependency vulnerability scanning recommended',
        impact: 'New vulnerabilities are discovered regularly. Periodic scanning helps catch security issues early.',
        solution: 'Run "npm audit" regularly (weekly recommended). Set up automated dependency scanning in CI/CD pipeline. Consider using Dependabot or Snyk.',
        files: [packageJsonPath],
        category: 'security',
        metadata: {
          cwe: 'CWE-1104',
        },
        suggestedCode: `# Run in terminal:\nnpm audit\nnpm audit fix\n\n# Or install npm-check-updates:\nnpm install -g npm-check-updates\nncu -u`,
      });
      
    } catch (error) {
      console.warn('[SecurityAuditor] Error checking dependencies:', error);
    }
    
    return findings;
  }
  
  /**
   * Check data encryption practices
   */
  private async checkDataEncryption(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    for (const file of files) {
      try {
        const content = await readFile(file, 'utf-8');
        const relPath = relative('.', file);
        
        // Check for sensitive data fields that should be encrypted
        const sensitiveFields = [
          { pattern: /cpf|ssn|social.?security/gi, name: 'CPF/SSN' },
          { pattern: /credit.?card|card.?number|cvv/gi, name: 'Credit Card' },
          { pattern: /bank.?account|account.?number/gi, name: 'Bank Account' },
          { pattern: /tax.?id|vat.?number/gi, name: 'Tax ID' },
        ];
        
        for (const field of sensitiveFields) {
          if (field.pattern.test(content)) {
            // Check if encryption is mentioned nearby
            const hasEncryption = content.includes('encrypt') || 
                                 content.includes('cipher') || 
                                 content.includes('crypto');
            
            if (!hasEncryption && (content.includes('schema') || content.includes('text('))) {
              findings.push({
                severity: 'high',
                problem: `Sensitive data (${field.name}) stored without encryption in ${relPath}`,
                impact: `${field.name} data appears to be stored in plain text. If database is compromised, sensitive user data is exposed. This violates LGPD/GDPR data protection requirements.`,
                solution: `Encrypt ${field.name} data before storage using AES-256 encryption. Store encryption keys securely (environment variables, key management service). Decrypt only when needed.`,
                files: [relPath],
                category: 'security',
                metadata: {
                  cwe: 'CWE-311',
                  compliance: ['LGPD', 'GDPR', 'PCI-DSS'],
                  sensitiveField: field.name,
                },
                references: [
                  'https://cwe.mitre.org/data/definitions/311.html',
                ],
                suggestedCode: `import crypto from 'crypto';\n\nconst algorithm = 'aes-256-gcm';\nconst key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');\n\nfunction encrypt(text: string): string {\n  const iv = crypto.randomBytes(16);\n  const cipher = crypto.createCipheriv(algorithm, key, iv);\n  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);\n  const tag = cipher.getAuthTag();\n  return iv.toString('hex') + ':' + encrypted.toString('hex') + ':' + tag.toString('hex');\n}\n\nfunction decrypt(text: string): string {\n  const parts = text.split(':');\n  const iv = Buffer.from(parts[0], 'hex');\n  const encrypted = Buffer.from(parts[1], 'hex');\n  const tag = Buffer.from(parts[2], 'hex');\n  const decipher = crypto.createDecipheriv(algorithm, key, iv);\n  decipher.setAuthTag(tag);\n  return decipher.update(encrypted) + decipher.final('utf8');\n}`,
              });
            }
          }
        }
        
        // Check for JWT secret strength
        if (content.includes('jwt') && content.includes('sign')) {
          const hasStrongSecret = content.includes('process.env') && content.includes('JWT_SECRET');
          
          if (!hasStrongSecret) {
            findings.push({
              severity: 'high',
              problem: `JWT signing without environment variable secret in ${relPath}`,
              impact: 'Weak or hardcoded JWT secrets allow attackers to forge authentication tokens, leading to complete authentication bypass.',
              solution: 'Use a strong, random JWT secret stored in environment variable. Generate with: openssl rand -base64 32',
              files: [relPath],
              category: 'security',
              metadata: {
                cwe: 'CWE-798',
              },
              suggestedCode: `// Generate secret:\n// openssl rand -base64 32\n\nimport jwt from 'jsonwebtoken';\n\nconst secret = process.env.JWT_SECRET;\nif (!secret || secret.length < 32) {\n  throw new Error('JWT_SECRET must be set and at least 32 characters');\n}\n\nconst token = jwt.sign({ userId }, secret, { expiresIn: '1h' });`,
            });
          }
        }
        
      } catch (error) {
        // Skip files that can't be read
      }
    }
    
    return findings;
  }
  
  /**
   * Check for sensitive data in logs
   */
  private async checkSensitiveLogging(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    // Patterns for sensitive data that shouldn't be logged
    const sensitivePatterns = [
      { pattern: /console\.log.*password/gi, name: 'password' },
      { pattern: /console\.log.*token/gi, name: 'token' },
      { pattern: /console\.log.*secret/gi, name: 'secret' },
      { pattern: /console\.log.*api.?key/gi, name: 'API key' },
      { pattern: /log.*\(.*password/gi, name: 'password' },
      { pattern: /log.*\(.*token/gi, name: 'token' },
      { pattern: /logger.*password/gi, name: 'password' },
    ];
    
    for (const file of files) {
      try {
        const content = await readFile(file, 'utf-8');
        const relPath = relative('.', file);
        
        for (const pattern of sensitivePatterns) {
          const matches = content.match(pattern.pattern);
          
          if (matches && matches.length > 0) {
            // Check if there's sanitization
            const hasSanitization = content.includes('sanitize') || 
                                   content.includes('redact') || 
                                   content.includes('mask');
            
            const severity: AuditSeverity = hasSanitization ? 'low' : 'high';
            
            findings.push({
              severity,
              problem: `Potential ${pattern.name} logging in ${relPath}`,
              impact: `Logging sensitive data like ${pattern.name} exposes credentials in log files. Logs are often stored unencrypted and may be accessible to unauthorized personnel. This violates LGPD/GDPR data minimization principles.`,
              solution: hasSanitization 
                ? `Verify ${pattern.name} is properly sanitized before logging`
                : `Remove ${pattern.name} from logs or sanitize using a log sanitizer. Never log passwords, tokens, or API keys. Use placeholders like '[REDACTED]' for debugging.`,
              files: [relPath],
              category: 'security',
              metadata: {
                cwe: 'CWE-532',
                compliance: ['LGPD', 'GDPR'],
                sensitiveData: pattern.name,
                hasSanitization,
              },
              references: [
                'https://cwe.mitre.org/data/definitions/532.html',
              ],
              suggestedCode: `// BAD:\nconsole.log('User login:', { username, password });\n\n// GOOD:\nconsole.log('User login:', { username, password: '[REDACTED]' });\n\n// BETTER (use log sanitizer):\nimport { sanitizeForLog } from './utils/log-sanitizer';\nlogger.info('User login', sanitizeForLog({ username, password }));`,
            });
          }
        }
        
      } catch (error) {
        // Skip files that can't be read
      }
    }
    
    return findings;
  }
  
  /**
   * Check LGPD/GDPR compliance
   */
  private async checkGdprCompliance(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      // Check for user deletion/data export endpoints
      const hasUserDeletion = files.some(f => {
        const content = readFile(f, 'utf-8');
        return content.toString().includes('delete') && content.toString().includes('user');
      });
      
      if (!hasUserDeletion) {
        findings.push({
          severity: 'high',
          problem: 'No user data deletion endpoint found (LGPD/GDPR right to erasure)',
          impact: 'LGPD (Art. 18, V) and GDPR (Art. 17) require providing users the ability to delete their personal data. Non-compliance can result in fines up to 2% of revenue (LGPD) or €20M/4% revenue (GDPR).',
          solution: 'Implement user data deletion endpoint that: 1) Authenticates the user, 2) Deletes all personal data, 3) Anonymizes data that must be retained for legal reasons, 4) Provides confirmation to the user.',
          files: ['server/routes.ts'],
          category: 'compliance',
          metadata: {
            compliance: ['LGPD Art. 18', 'GDPR Art. 17'],
            regulatoryRisk: 'high',
          },
          references: [
            'https://gdpr-info.eu/art-17-gdpr/',
            'http://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm',
          ],
          suggestedCode: `app.delete('/api/user/delete-account', isAuthenticated, async (req, res) => {\n  const userId = req.user.id;\n  \n  // Delete user data from all tables\n  await db.delete(users).where(eq(users.id, userId));\n  await db.delete(serviceOrders).where(eq(serviceOrders.userId, userId));\n  // ... delete from other tables\n  \n  // Anonymize data that must be retained\n  await db.update(invoices)\n    .set({ customerName: 'Deleted User', customerEmail: 'deleted@example.com' })\n    .where(eq(invoices.userId, userId));\n  \n  res.json({ message: 'Account deleted successfully' });\n});`,
        });
      }
      
      // Check for data export functionality
      const hasDataExport = files.some(f => {
        const content = readFile(f, 'utf-8');
        return content.toString().includes('export') && (
          content.toString().includes('data') || 
          content.toString().includes('user')
        );
      });
      
      if (!hasDataExport) {
        findings.push({
          severity: 'medium',
          problem: 'No user data export endpoint found (LGPD/GDPR data portability)',
          impact: 'LGPD (Art. 18, V) and GDPR (Art. 20) require providing users their personal data in a portable format. This is required for regulatory compliance.',
          solution: 'Implement user data export endpoint that provides all personal data in JSON or CSV format. Include all data stored about the user across all tables.',
          files: ['server/routes.ts'],
          category: 'compliance',
          metadata: {
            compliance: ['LGPD Art. 18', 'GDPR Art. 20'],
          },
          suggestedCode: `app.get('/api/user/export-data', isAuthenticated, async (req, res) => {\n  const userId = req.user.id;\n  \n  const userData = {\n    profile: await db.query.users.findFirst({ where: eq(users.id, userId) }),\n    orders: await db.query.serviceOrders.findMany({ where: eq(serviceOrders.userId, userId) }),\n    invoices: await db.query.invoices.findMany({ where: eq(invoices.userId, userId) }),\n    // ... include all user data\n  };\n  \n  res.json(userData);\n  // Or: res.attachment('user-data.json').send(JSON.stringify(userData, null, 2));\n});`,
        });
      }
      
      // Check for consent management
      const hasConsentManagement = files.some(f => {
        const content = readFile(f, 'utf-8');
        return content.toString().includes('consent') || 
               content.toString().includes('terms') && content.toString().includes('accept');
      });
      
      if (!hasConsentManagement) {
        findings.push({
          severity: 'medium',
          problem: 'No consent management system found',
          impact: 'LGPD/GDPR require explicit consent for data processing. Without consent tracking, you cannot prove compliance in case of audit.',
          solution: 'Implement consent management: 1) Record when users accept terms, 2) Track consent for different data processing purposes, 3) Allow users to withdraw consent, 4) Keep audit log of consent changes.',
          files: ['shared/schema.ts'],
          category: 'compliance',
          metadata: {
            compliance: ['LGPD Art. 8', 'GDPR Art. 7'],
          },
          suggestedCode: `// Add to schema.ts:\nexport const consents = pgTable('consents', {\n  id: serial('id').primaryKey(),\n  userId: integer('user_id').references(() => users.id).notNull(),\n  purpose: text('purpose').notNull(), // e.g., 'marketing', 'analytics'\n  granted: boolean('granted').notNull(),\n  grantedAt: timestamp('granted_at').notNull(),\n  ipAddress: text('ip_address'),\n  userAgent: text('user_agent'),\n});`,
        });
      }
      
    } catch (error) {
      console.warn('[SecurityAuditor] Error checking GDPR compliance:', error);
    }
    
    return findings;
  }
}
