import { readFile } from 'fs/promises';
import { relative } from 'path';
import {
  AuditAgent,
  AuditAgentResult,
  AuditFinding,
  AuditSeverity,
  BackendAuditorConfig,
  DEFAULT_CONFIG,
} from '@shared/audit';
import { scanDirectory, fileContains } from '../utils/file-scanner';

/**
 * Backend Auditor Agent
 * 
 * Analyzes backend API design, database performance, and architecture including:
 * - Missing database indexes on foreign keys
 * - N+1 query problems (sequential DB calls in loops)
 * - Missing error handling in routes
 * - Missing input validation (Zod schemas)
 * - Slow route handlers (complex logic in routes vs services)
 * - Missing rate limiting on sensitive endpoints
 * - Inconsistent API response formats
 * - Missing API documentation
 * - Large route files
 */
export class BackendAuditorAgent implements AuditAgent {
  readonly name = 'backend-auditor';
  readonly description = 'Analyzes backend API design, database performance, and architecture';
  
  private config: {
    queryTimeWarning: number;
    queryTimeCritical: number;
    endpointCountWarning: number;
    checkNPlusOne: boolean;
  };
  
  constructor(config?: BackendAuditorConfig) {
    const defaults = DEFAULT_CONFIG.agents.backendAuditor!;
    this.config = {
      queryTimeWarning: config?.queryTimeWarning ?? defaults.queryTimeWarning!,
      queryTimeCritical: config?.queryTimeCritical ?? defaults.queryTimeCritical!,
      endpointCountWarning: config?.endpointCountWarning ?? defaults.endpointCountWarning!,
      checkNPlusOne: config?.checkNPlusOne ?? defaults.checkNPlusOne!,
    };
  }
  
  async run(): Promise<AuditAgentResult> {
    const startTime = Date.now();
    const findings: AuditFinding[] = [];
    
    try {
      console.log('[BackendAuditor] Starting backend audit...');
      
      // Scan for backend files
      const serverFiles = await this.scanServerFiles();
      console.log(`[BackendAuditor] Analyzing ${serverFiles.length} backend files`);
      
      // Run all checks
      findings.push(...await this.checkDatabaseIndexes());
      findings.push(...await this.checkRouteFiles(serverFiles));
      findings.push(...await this.checkErrorHandling(serverFiles));
      findings.push(...await this.checkInputValidation(serverFiles));
      findings.push(...await this.checkNPlusOneQueries(serverFiles));
      findings.push(...await this.checkRateLimiting(serverFiles));
      findings.push(...await this.checkResponseFormats(serverFiles));
      findings.push(...await this.checkApiDocumentation(serverFiles));
      
      // Calculate statistics
      const stats = {
        critical: findings.filter(f => f.severity === 'critical').length,
        high: findings.filter(f => f.severity === 'high').length,
        medium: findings.filter(f => f.severity === 'medium').length,
        low: findings.filter(f => f.severity === 'low').length,
        info: findings.filter(f => f.severity === 'info').length,
        total: findings.length,
      };
      
      console.log(`[BackendAuditor] Found ${stats.total} issues (critical: ${stats.critical}, high: ${stats.high}, medium: ${stats.medium})`);
      
      return {
        agentName: this.name,
        status: 'success',
        findings,
        executionTime: Date.now() - startTime,
        stats,
        metadata: {
          filesAnalyzed: serverFiles.length,
        },
      };
    } catch (error) {
      console.error('[BackendAuditor] Error:', error);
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
   * Scan for server TypeScript files
   */
  private async scanServerFiles(): Promise<string[]> {
    try {
      return await scanDirectory('server', {
        extensions: ['.ts'],
        exclude: [
          'node_modules',
          '__tests__',
          '.test.ts',
          '.d.ts',
          'vite.ts', // Exclude vite config
        ],
      });
    } catch (error) {
      console.warn('[BackendAuditor] Error scanning server files:', error);
      return [];
    }
  }
  
  /**
   * Check for missing database indexes on foreign keys
   */
  private async checkDatabaseIndexes(): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const schemaPath = 'shared/schema.ts';
      const content = await readFile(schemaPath, 'utf-8');
      
      // Foreign key patterns that should have indexes
      const foreignKeyPatterns = [
        { pattern: /clientId.*\.references\(\(\) => clients\.id\)/g, column: 'clientId', table: 'service_orders/budgets/schedules', reason: 'Filtering by client' },
        { pattern: /technicianId.*\.references\(\(\) => users\.id\)/g, column: 'technicianId', table: 'service_orders/payment_requests/schedules', reason: 'Filtering by technician' },
        { pattern: /userId.*\.references\(\(\) => users\.id\)/g, column: 'userId', table: 'financial_records/audit_logs/refresh_tokens', reason: 'Filtering by user' },
        { pattern: /managerId.*\.references\(\(\) => users\.id\)/g, column: 'managerId', table: 'invoices', reason: 'Filtering by manager' },
        { pattern: /createdBy.*\.references\(\(\) => users\.id\)/g, column: 'createdBy', table: 'schedules/invoices', reason: 'Filtering by creator' },
        { pattern: /reviewedBy.*\.references\(\(\) => users\.id\)/g, column: 'reviewedBy', table: 'payment_requests', reason: 'Filtering by reviewer' },
      ];
      
      const missingIndexes: Array<{ column: string; table: string; reason: string }> = [];
      
      for (const fkPattern of foreignKeyPatterns) {
        const matches = content.match(fkPattern.pattern);
        if (matches) {
          // Check if there's a .index() call for this column
          const indexPattern = new RegExp(`${fkPattern.column}[^}]*\\.index\\(\\)`, 'g');
          const hasIndex = indexPattern.test(content);
          
          if (!hasIndex) {
            missingIndexes.push({
              column: fkPattern.column,
              table: fkPattern.table,
              reason: fkPattern.reason,
            });
          }
        }
      }
      
      // Report missing indexes
      for (const missing of missingIndexes) {
        findings.push({
          severity: 'high',
          problem: `Missing database index on ${missing.table}.${missing.column} foreign key column`,
          impact: `Slow queries when ${missing.reason.toLowerCase()} (500ms+ on datasets >10k rows). This affects list pages, filters, and reports.`,
          solution: `Add .index() to the ${missing.column} column definition in schema.ts:\n\n${missing.column}: integer("${missing.column}").references(() => ...).notNull().index()`,
          files: ['shared/schema.ts'],
          category: 'performance',
          metadata: {
            column: missing.column,
            table: missing.table,
            estimatedImpact: '500ms+ query time on large datasets',
          },
          suggestedCode: `${missing.column}: integer("${missing.column}").references(() => ...).notNull().index()`,
        });
      }
      
      // Check for missing composite indexes on commonly queried combinations
      const compositeIndexChecks = [
        { 
          table: 'service_orders',
          columns: ['status', 'date'],
          reason: 'Reports filter by status and date range frequently',
        },
        { 
          table: 'audit_logs',
          columns: ['entityType', 'entityId'],
          reason: 'Audit trail lookups by entity',
        },
      ];
      
      for (const check of compositeIndexChecks) {
        const hasCompositeIndex = content.includes(`index: [${check.columns.join(', ')}]`) ||
                                  content.includes(`index("${check.columns.join('_')}")`);
        
        if (!hasCompositeIndex && content.includes(check.table)) {
          findings.push({
            severity: 'medium',
            problem: `Missing composite index on ${check.table}(${check.columns.join(', ')})`,
            impact: `Slower query performance. ${check.reason}.`,
            solution: `Add composite index in schema.ts using: (t) => ({ idx: index().on(t.${check.columns.join(', t.')}) })`,
            files: ['shared/schema.ts'],
            category: 'performance',
            metadata: {
              table: check.table,
              columns: check.columns,
            },
          });
        }
      }
      
    } catch (error) {
      console.warn('[BackendAuditor] Error checking database indexes:', error);
    }
    
    return findings;
  }
  
  /**
   * Check for large route files that should use services
   */
  private async checkRouteFiles(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    const routeFiles = files.filter(f => f.includes('routes') && !f.includes('services'));
    
    for (const file of routeFiles) {
      try {
        const content = await readFile(file, 'utf-8');
        const lines = content.split('\n');
        const relPath = relative('.', file);
        
        // Count route handlers
        const routeMatches = content.match(/app\.(get|post|put|patch|delete)\(/g) || [];
        const routeCount = routeMatches.length;
        
        // Check if file is too large
        if (lines.length > 500) {
          findings.push({
            severity: 'medium',
            problem: `Large route file: ${relPath} (${lines.length} lines, ${routeCount} endpoints)`,
            impact: 'Hard to maintain and navigate. Route files should be thin controllers that delegate to services. Complex business logic in routes reduces testability and reusability.',
            solution: 'Extract business logic into service modules. Route handlers should only handle HTTP concerns (validation, auth, response formatting). Create service modules in server/services/ directory.',
            files: [relPath],
            category: 'architecture',
            metadata: {
              lines: lines.length,
              endpoints: routeCount,
            },
            suggestedCode: `// In route file:\nconst result = await serviceOrderService.createOrder(validatedData);\nres.json(result);\n\n// Business logic in service file:\nexport class ServiceOrderService {\n  async createOrder(data) {\n    // Complex logic here\n  }\n}`,
          });
        }
        
        // Check for complex logic in route handlers (nested if/loops)
        const complexLogicPattern = /app\.(get|post|put|patch|delete)\([^)]+\)[^{]*{([^}]|{[^}]*})*for\s*\([^)]*\)[^{]*{/g;
        if (complexLogicPattern.test(content)) {
          findings.push({
            severity: 'medium',
            problem: `Complex logic detected in route handlers (${relPath})`,
            impact: 'Business logic in routes is hard to test, reuse, and maintain. Violates separation of concerns.',
            solution: 'Move complex logic (loops, multiple database calls, business rules) to service modules. Keep route handlers thin - they should only validate input, call services, and format responses.',
            files: [relPath],
            category: 'architecture',
          });
        }
        
      } catch (error) {
        // Skip files that can't be read
      }
    }
    
    return findings;
  }
  
  /**
   * Check for missing error handling in routes
   */
  private async checkErrorHandling(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    const routeFiles = files.filter(f => f.includes('routes'));
    
    for (const file of routeFiles) {
      try {
        const content = await readFile(file, 'utf-8');
        const relPath = relative('.', file);
        
        // Extract route handlers (count async functions with await)
        const asyncRoutePattern = /app\.(get|post|put|patch|delete)\([^)]+,\s*async\s*\([^)]*\)\s*=>/g;
        const asyncRoutes = content.match(asyncRoutePattern) || [];
        const routes = asyncRoutes;
        
        let missingTryCatch = 0;
        let missingErrorResponse = 0;
        
        for (const route of routes) {
          // Check for try-catch
          const hasTryCatch = route.includes('try {') && route.includes('catch');
          
          if (!hasTryCatch && route.includes('await ')) {
            missingTryCatch++;
          }
          
          // Check for error responses
          if (route.includes('catch') && !route.includes('res.status(5')) {
            missingErrorResponse++;
          }
        }
        
        if (missingTryCatch > 0) {
          findings.push({
            severity: 'high',
            problem: `${missingTryCatch} route handler${missingTryCatch > 1 ? 's' : ''} missing try-catch in ${relPath}`,
            impact: 'Unhandled promise rejections can crash the server or leak error details to clients. Critical security and stability issue.',
            solution: 'Wrap all async route handlers in try-catch blocks. Return appropriate HTTP status codes (400 for client errors, 500 for server errors) with sanitized error messages.',
            files: [relPath],
            category: 'reliability',
            metadata: {
              missingTryCatch,
            },
            suggestedCode: `app.post("/api/example", async (req, res) => {\n  try {\n    const result = await someAsyncOperation();\n    res.json(result);\n  } catch (error) {\n    logger.error('Operation failed', { error });\n    res.status(500).json({ message: 'Operation failed' });\n  }\n});`,
          });
        }
        
        if (missingErrorResponse > 0) {
          findings.push({
            severity: 'medium',
            problem: `${missingErrorResponse} error handler${missingErrorResponse > 1 ? 's' : ''} without proper HTTP status codes in ${relPath}`,
            impact: 'Clients receive incorrect status codes, making error handling difficult on frontend. Poor API design.',
            solution: 'Always return appropriate HTTP status codes in catch blocks: 400 for validation errors, 401 for auth errors, 403 for permission errors, 404 for not found, 500 for server errors.',
            files: [relPath],
            category: 'api-design',
            metadata: {
              missingErrorResponse,
            },
          });
        }
        
      } catch (error) {
        // Skip files that can't be read
      }
    }
    
    return findings;
  }
  
  /**
   * Check for missing input validation with Zod schemas
   */
  private async checkInputValidation(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    const routeFiles = files.filter(f => f.includes('routes'));
    
    for (const file of routeFiles) {
      try {
        const content = await readFile(file, 'utf-8');
        const relPath = relative('.', file);
        
        // Find POST/PUT/PATCH routes
        const mutationRoutes = content.match(/app\.(post|put|patch)\([^)]+,/g) || [];
        
        let missingValidation = 0;
        
        for (const route of mutationRoutes) {
          // Check for Zod validation (.parse or .safeParse)
          const hasZodValidation = route.includes('.parse(') || route.includes('.safeParse(');
          const hasSchemaImport = content.includes('Schema') && content.includes('from "@shared/schema"');
          
          // Check if it uses req.body
          const usesReqBody = route.includes('req.body');
          
          if (usesReqBody && !hasZodValidation) {
            missingValidation++;
          }
        }
        
        if (missingValidation > 0) {
          findings.push({
            severity: 'high',
            problem: `${missingValidation} POST/PUT/PATCH route${missingValidation > 1 ? 's' : ''} missing Zod input validation in ${relPath}`,
            impact: 'Unvalidated input is a critical security vulnerability. Can lead to data corruption, SQL injection, XSS, and other attacks. Poor data integrity.',
            solution: 'Validate all request body data using Zod schemas from @shared/schema. Use .parse() for validation or .safeParse() with proper error handling.',
            files: [relPath],
            category: 'security',
            metadata: {
              missingValidation,
            },
            suggestedCode: `import { insertServiceOrderSchema } from '@shared/schema';\n\napp.post("/api/service-orders", async (req, res) => {\n  try {\n    const validatedData = insertServiceOrderSchema.parse(req.body);\n    // Use validatedData (type-safe and sanitized)\n  } catch (error) {\n    if (error instanceof z.ZodError) {\n      return res.status(400).json({ message: 'Validation failed', errors: error.errors });\n    }\n    res.status(500).json({ message: 'Server error' });\n  }\n});`,
          });
        }
        
      } catch (error) {
        // Skip files that can't be read
      }
    }
    
    return findings;
  }
  
  /**
   * Check for N+1 query problems
   */
  private async checkNPlusOneQueries(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    if (!this.config.checkNPlusOne) {
      return findings;
    }
    
    for (const file of files) {
      try {
        const content = await readFile(file, 'utf-8');
        const relPath = relative('.', file);
        
        // Detect patterns like: for (const item of items) { await db.query(...) }
        const patterns = [
          {
            regex: /for\s*\([^)]*\)\s*{[\s\S]*?await\s+(?:db\.|storage|storageFacade\.)/g,
            problem: 'Database query inside for loop',
          },
          {
            regex: /\.map\([^)]*await\s+(?:db\.|storage|storageFacade\.)/g,
            problem: 'Database query inside .map()',
          },
          {
            regex: /forEach\([^)]*await\s+(?:db\.|storage|storageFacade\.)/g,
            problem: 'Database query inside .forEach()',
          },
        ];
        
        for (const pattern of patterns) {
          const matches = content.match(pattern.regex);
          if (matches && matches.length > 0) {
            findings.push({
              severity: 'critical',
              problem: `Potential N+1 query problem in ${relPath}: ${pattern.problem}`,
              impact: `Severe performance degradation. For N items, this executes N+1 database queries instead of 1-2. On 100 items, this means 101 queries (potentially 10s+ response time). This is a critical bottleneck.`,
              solution: 'Use JOIN queries, eager loading, or batch queries. Drizzle ORM supports .with() for eager loading. Alternative: collect IDs and use .where(inArray()) to fetch related data in a single query.',
              files: [relPath],
              category: 'performance',
              metadata: {
                pattern: pattern.problem,
                estimatedImpact: '10s+ response time with 100+ items',
              },
              suggestedCode: `// BAD (N+1):\nfor (const order of orders) {\n  const client = await db.query.clients.findFirst({ where: eq(clients.id, order.clientId) });\n}\n\n// GOOD (1 query with JOIN):\nconst ordersWithClients = await db.query.serviceOrders.findMany({\n  with: { client: true }\n});\n\n// GOOD (2 queries total):\nconst clientIds = orders.map(o => o.clientId);\nconst clients = await db.query.clients.findMany({ where: inArray(clients.id, clientIds) });`,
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
   * Check for missing rate limiting on sensitive endpoints
   */
  private async checkRateLimiting(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    const routeFiles = files.filter(f => f.includes('routes'));
    
    for (const file of routeFiles) {
      try {
        const content = await readFile(file, 'utf-8');
        const relPath = relative('.', file);
        
        // Sensitive endpoints that should have rate limiting
        const sensitivePatterns = [
          { pattern: /app\.post\(['"](\/api)?\/auth\/login['"]/, endpoint: 'login', reason: 'Prevent brute force attacks' },
          { pattern: /app\.post\(['"](\/api)?\/auth\/register['"]/, endpoint: 'register', reason: 'Prevent spam account creation' },
          { pattern: /app\.post\(['"](\/api)?\/auth\/refresh['"]/, endpoint: 'token refresh', reason: 'Prevent token abuse' },
          { pattern: /app\.post\(['"](\/api)?\/upload/, endpoint: 'file upload', reason: 'Prevent DOS via large uploads' },
        ];
        
        for (const check of sensitivePatterns) {
          if (check.pattern.test(content)) {
            // Check if rate limiter is applied
            const hasRateLimiter = content.includes('RateLimiter') || 
                                  content.includes('rateLimit') ||
                                  content.includes('rateLimiter');
            
            if (!hasRateLimiter) {
              findings.push({
                severity: 'high',
                problem: `Missing rate limiting on ${check.endpoint} endpoint in ${relPath}`,
                impact: `${check.reason}. Without rate limiting, attackers can make unlimited requests, leading to security breaches, resource exhaustion, and service degradation.`,
                solution: 'Apply rate limiting middleware to sensitive endpoints. Use express-rate-limit with appropriate limits (e.g., 5 requests per 15 minutes for login).',
                files: [relPath],
                category: 'security',
                metadata: {
                  endpoint: check.endpoint,
                  reason: check.reason,
                },
                suggestedCode: `import rateLimit from 'express-rate-limit';\n\nconst loginLimiter = rateLimit({\n  windowMs: 15 * 60 * 1000, // 15 minutes\n  max: 5, // 5 requests per window\n  message: 'Too many login attempts, please try again later'\n});\n\napp.post('/api/auth/login', loginLimiter, async (req, res) => {\n  // login logic\n});`,
              });
            }
          }
        }
        
      } catch (error) {
        // Skip files that can't be read
      }
    }
    
    return findings;
  }
  
  /**
   * Check for inconsistent API response formats
   */
  private async checkResponseFormats(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    const routeFiles = files.filter(f => f.includes('routes'));
    
    for (const file of routeFiles) {
      try {
        const content = await readFile(file, 'utf-8');
        const relPath = relative('.', file);
        
        // Check for inconsistent error response formats
        const errorResponsePattern = /res\.status\(\d+\)\.json\({([^}]+)}/g;
        const errorResponses: string[] = [];
        let match;
        while ((match = errorResponsePattern.exec(content)) !== null) {
          errorResponses.push(match[1]);
        }
        
        const errorFormats = new Set<string>();
        for (const responseBody of errorResponses) {
          const trimmed = responseBody.trim();
          // Normalize to check format consistency
          if (trimmed.includes('message:')) {
            errorFormats.add('message');
          }
          if (trimmed.includes('error:')) {
            errorFormats.add('error');
          }
          if (trimmed.includes('errors:')) {
            errorFormats.add('errors');
          }
        }
        
        // If using multiple different formats, flag it
        if (errorFormats.size > 1) {
          findings.push({
            severity: 'low',
            problem: `Inconsistent error response formats in ${relPath}`,
            impact: 'Makes frontend error handling complex and unreliable. Clients must handle multiple response formats. Poor developer experience.',
            solution: 'Standardize error response format across all endpoints. Use a consistent structure like: { message: string, errors?: ValidationError[] }',
            files: [relPath],
            category: 'api-design',
            metadata: {
              formats: Array.from(errorFormats),
            },
            suggestedCode: `// Standardized error format:\ninterface ErrorResponse {\n  message: string;\n  errors?: Array<{ field: string; message: string }>;\n}\n\n// Usage:\nres.status(400).json({ \n  message: 'Validation failed',\n  errors: [{ field: 'email', message: 'Invalid email format' }]\n});`,
          });
        }
        
        // Check for res.send() instead of res.json()
        const usingSend = content.includes('res.send(') && content.includes('app.get(') || content.includes('app.post(');
        if (usingSend) {
          findings.push({
            severity: 'low',
            problem: `Using res.send() instead of res.json() in ${relPath}`,
            impact: 'Inconsistent response types. res.json() automatically sets Content-Type: application/json and handles serialization correctly.',
            solution: 'Use res.json() for all API endpoints returning data. Reserve res.send() only for plain text responses.',
            files: [relPath],
            category: 'api-design',
          });
        }
        
      } catch (error) {
        // Skip files that can't be read
      }
    }
    
    return findings;
  }
  
  /**
   * Check for missing API documentation
   */
  private async checkApiDocumentation(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    const routeFiles = files.filter(f => f.includes('routes'));
    
    for (const file of routeFiles) {
      try {
        const content = await readFile(file, 'utf-8');
        const relPath = relative('.', file);
        
        // Extract route definitions
        const routePattern = /app\.(get|post|put|patch|delete)\(["']([^"']+)["']/g;
        
        let undocumentedRoutes = 0;
        const routePaths: string[] = [];
        let routeMatch;
        
        while ((routeMatch = routePattern.exec(content)) !== null) {
          const method = routeMatch[1];
          const path = routeMatch[2];
          routePaths.push(`${method.toUpperCase()} ${path}`);
          
          // Look for documentation comment above the route
          const routeIndex = content.indexOf(routeMatch[0]);
          const before = content.substring(Math.max(0, routeIndex - 200), routeIndex);
          
          // Check for JSDoc or comment
          const hasDoc = before.includes('/**') || before.includes('//');
          
          if (!hasDoc) {
            undocumentedRoutes++;
          }
        }
        
        if (undocumentedRoutes > 3) {
          findings.push({
            severity: 'low',
            problem: `${undocumentedRoutes} undocumented API endpoints in ${relPath}`,
            impact: 'Lack of API documentation makes it hard for other developers to understand endpoint purpose, parameters, and responses. Slows down development and increases bugs.',
            solution: 'Add JSDoc comments above each route describing: purpose, authentication requirements, request parameters, response format, and possible error codes.',
            files: [relPath],
            category: 'documentation',
            metadata: {
              undocumentedRoutes,
              totalRoutes: routePaths.length,
              examples: routePaths.slice(0, 3),
            },
            suggestedCode: `/**\n * Get all service orders\n * @route GET /api/service-orders\n * @auth Required - all roles\n * @query {string} status - Filter by status (optional)\n * @query {number} clientId - Filter by client (optional)\n * @returns {ServiceOrder[]} List of service orders\n * @throws {401} Not authenticated\n * @throws {500} Server error\n */\napp.get('/api/service-orders', async (req, res) => {\n  // implementation\n});`,
          });
        }
        
      } catch (error) {
        // Skip files that can't be read
      }
    }
    
    return findings;
  }
}
