import { readFile } from 'fs/promises';
import { relative, basename, dirname } from 'path';
import {
  AuditAgent,
  AuditAgentResult,
  AuditFinding,
  AuditSeverity,
  QaTestingConfig,
  DEFAULT_CONFIG,
} from '@shared/audit';
import { scanDirectory, countLines } from '../utils/file-scanner';

/**
 * QA & Testing Specialist Agent
 * 
 * Analyzes test coverage and quality including:
 * - Missing test files for critical modules (auth, payments, orders)
 * - Low test coverage (test files vs source files ratio)
 * - Untested critical paths (authentication, payment processing, data creation)
 * - Missing integration tests
 * - Missing E2E tests
 * - Test file organization
 * - Mock usage (overuse or underuse)
 * - Test assertions quality (expect statements)
 * - Slow tests (>1s per test)
 */
export class QaTestingAgent implements AuditAgent {
  readonly name = 'qa-testing';
  readonly description = 'Analyzes test coverage and quality';
  
  private config: {
    coverageTarget: number;
    coverageWarning: number;
    minTestsPerModule: number;
  };
  
  constructor(config?: QaTestingConfig) {
    const defaults = DEFAULT_CONFIG.agents.qaTesting!;
    this.config = {
      coverageTarget: config?.coverageTarget ?? defaults.coverageTarget!,
      coverageWarning: config?.coverageWarning ?? defaults.coverageWarning!,
      minTestsPerModule: config?.minTestsPerModule ?? defaults.minTestsPerModule!,
    };
  }
  
  async run(): Promise<AuditAgentResult> {
    const startTime = Date.now();
    const findings: AuditFinding[] = [];
    
    try {
      console.log('[QaTesting] Starting QA & Testing audit...');
      
      // Scan for test files and source files
      const testFiles = await this.scanTestFiles();
      const sourceFiles = await this.scanSourceFiles();
      
      console.log(`[QaTesting] Found ${testFiles.server.length} server tests, ${testFiles.client.length} client tests, ${testFiles.flutter.length} Flutter tests`);
      console.log(`[QaTesting] Found ${sourceFiles.server.length} server files, ${sourceFiles.client.length} client files, ${sourceFiles.flutter.length} Flutter files`);
      
      // Run all checks
      findings.push(...await this.checkCriticalModules(testFiles, sourceFiles));
      findings.push(...await this.checkCoverageRatio(testFiles, sourceFiles));
      findings.push(...await this.checkMissingIntegrationTests(testFiles));
      findings.push(...await this.checkMissingE2ETests(testFiles));
      findings.push(...await this.checkTestOrganization(testFiles));
      findings.push(...await this.checkTestQuality(testFiles));
      findings.push(...await this.checkMockUsage(testFiles));
      findings.push(...await this.checkTestPerformance(testFiles));
      
      // Calculate statistics
      const stats = {
        critical: findings.filter(f => f.severity === 'critical').length,
        high: findings.filter(f => f.severity === 'high').length,
        medium: findings.filter(f => f.severity === 'medium').length,
        low: findings.filter(f => f.severity === 'low').length,
        info: findings.filter(f => f.severity === 'info').length,
        total: findings.length,
      };
      
      console.log(`[QaTesting] Found ${stats.total} issues (critical: ${stats.critical}, high: ${stats.high}, medium: ${stats.medium})`);
      
      return {
        agentName: this.name,
        status: 'success',
        findings,
        executionTime: Date.now() - startTime,
        stats,
        metadata: {
          serverTests: testFiles.server.length,
          clientTests: testFiles.client.length,
          flutterTests: testFiles.flutter.length,
          serverFiles: sourceFiles.server.length,
          clientFiles: sourceFiles.client.length,
          flutterFiles: sourceFiles.flutter.length,
          coverageRatio: {
            server: sourceFiles.server.length > 0 ? testFiles.server.length / sourceFiles.server.length : 0,
            client: sourceFiles.client.length > 0 ? testFiles.client.length / sourceFiles.client.length : 0,
            flutter: sourceFiles.flutter.length > 0 ? testFiles.flutter.length / sourceFiles.flutter.length : 0,
          },
        },
      };
    } catch (error) {
      console.error('[QaTesting] Error:', error);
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
   * Scan for test files
   */
  private async scanTestFiles(): Promise<{
    server: string[];
    client: string[];
    flutter: string[];
  }> {
    try {
      const serverTests = await scanDirectory('server/__tests__', {
        extensions: ['.ts', '.test.ts'],
        exclude: ['node_modules', 'mocks', 'setup.ts', '.d.ts'],
      });
      
      const clientTests = await scanDirectory('client/src/__tests__', {
        extensions: ['.tsx', '.test.tsx'],
        exclude: ['node_modules'],
      });
      
      const flutterTests = await scanDirectory('flutter_app/test', {
        extensions: ['.dart'],
        exclude: ['node_modules', '.dart_tool'],
      });
      
      return {
        server: serverTests,
        client: clientTests,
        flutter: flutterTests,
      };
    } catch (error) {
      console.warn('[QaTesting] Error scanning test files:', error);
      return { server: [], client: [], flutter: [] };
    }
  }
  
  /**
   * Scan for source files
   */
  private async scanSourceFiles(): Promise<{
    server: string[];
    client: string[];
    flutter: string[];
  }> {
    try {
      const serverFiles = await scanDirectory('server', {
        extensions: ['.ts'],
        exclude: [
          'node_modules',
          '__tests__',
          '.test.ts',
          '.d.ts',
          'vite.ts',
          'index.ts',
        ],
      });
      
      const clientFiles = await scanDirectory('client/src', {
        extensions: ['.tsx', '.ts'],
        exclude: [
          'node_modules',
          '__tests__',
          '.test.tsx',
          '.d.ts',
          'main.tsx',
          'App.tsx',
          'components/ui', // Shadcn components don't need tests
        ],
      });
      
      const flutterFiles = await scanDirectory('flutter_app/lib', {
        extensions: ['.dart'],
        exclude: [
          'node_modules',
          '.dart_tool',
          'test',
          'generated',
          '.g.dart',
          '.freezed.dart',
        ],
      });
      
      return {
        server: serverFiles,
        client: clientFiles,
        flutter: flutterFiles,
      };
    } catch (error) {
      console.warn('[QaTesting] Error scanning source files:', error);
      return { server: [], client: [], flutter: [] };
    }
  }
  
  /**
   * Check for missing tests in critical modules
   */
  private async checkCriticalModules(
    testFiles: { server: string[]; client: string[]; flutter: string[] },
    sourceFiles: { server: string[]; client: string[]; flutter: string[] }
  ): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    // Define critical modules that MUST have tests
    const criticalModules = [
      {
        path: 'server/routes/index.ts',
        testPath: 'server/__tests__/auth.test.ts',
        module: 'authentication',
        criticality: 'critical' as const,
        reason: 'Handles user login, logout, session management, and token refresh',
      },
      {
        path: 'server/services/service-order',
        testPath: 'server/__tests__/service-orders.test.ts',
        module: 'service-orders',
        criticality: 'high' as const,
        reason: 'Core business logic for creating and managing service orders',
      },
      {
        path: 'server/services/invoice',
        testPath: 'server/__tests__/invoice.test.ts',
        module: 'invoices',
        criticality: 'high' as const,
        reason: 'Handles invoice generation and financial calculations',
      },
      {
        path: 'server/services/payment-request',
        testPath: 'server/__tests__/payment-request.test.ts',
        module: 'payment-requests',
        criticality: 'high' as const,
        reason: 'Manages payment processing and approvals',
      },
      {
        path: 'server/services/budget',
        testPath: 'server/__tests__/budget.test.ts',
        module: 'budgets',
        criticality: 'high' as const,
        reason: 'Handles budget calculations and estimates',
      },
      {
        path: 'server/services/financial',
        testPath: 'server/__tests__/financial.test.ts',
        module: 'financial-records',
        criticality: 'high' as const,
        reason: 'Manages financial transactions and accounting',
      },
      {
        path: 'server/middleware',
        testPath: 'server/__tests__/middleware.test.ts',
        module: 'middleware',
        criticality: 'high' as const,
        reason: 'Security middleware (auth, CSRF, rate limiting)',
      },
    ];
    
    for (const critical of criticalModules) {
      // Check if source exists
      const sourceExists = sourceFiles.server.some(f => f.includes(critical.path));
      
      if (!sourceExists) {
        continue; // Skip if source doesn't exist
      }
      
      // Check if test exists
      const testExists = testFiles.server.some(f => f.includes(critical.testPath));
      
      if (!testExists) {
        const severity: AuditSeverity = critical.criticality === 'critical' ? 'critical' : 'high';
        
        findings.push({
          severity,
          problem: `No tests for ${critical.module} module (${critical.path})`,
          impact: `Critical ${critical.criticality === 'critical' ? 'security ' : ''}feature with no automated verification. ${critical.reason}. High risk of regressions and production bugs.`,
          solution: `Create ${critical.testPath} with comprehensive tests covering:\n- Happy path scenarios\n- Error handling\n- Edge cases\n- Input validation\n- Business logic rules`,
          files: [critical.path],
          category: 'test-coverage',
          metadata: {
            module: critical.module,
            criticality: critical.criticality,
            suggestedTestFile: critical.testPath,
          },
        });
      }
    }
    
    // Check for untested service modules
    const serviceFiles = sourceFiles.server.filter(f => f.includes('server/services/') && !f.includes('base.service'));
    const testedServices = new Set(
      testFiles.server
        .filter(f => f.includes('services/'))
        .map(f => basename(f).replace('.test.ts', ''))
    );
    
    for (const serviceFile of serviceFiles) {
      const serviceName = basename(dirname(serviceFile));
      
      if (!testedServices.has(serviceName) && !testedServices.has(`${serviceName}.service`)) {
        findings.push({
          severity: 'medium',
          problem: `No tests for service module: ${relative('.', serviceFile)}`,
          impact: 'Service contains business logic that is not verified by automated tests. Risk of bugs in production.',
          solution: `Create test file in server/__tests__/services/${serviceName}.test.ts covering service methods and business rules.`,
          files: [relative('.', serviceFile)],
          category: 'test-coverage',
          metadata: {
            module: serviceName,
            type: 'service',
          },
        });
      }
    }
    
    return findings;
  }
  
  /**
   * Check overall coverage ratio
   */
  private async checkCoverageRatio(
    testFiles: { server: string[]; client: string[]; flutter: string[] },
    sourceFiles: { server: string[]; client: string[]; flutter: string[] }
  ): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    // Calculate coverage ratios
    const serverCoverage = sourceFiles.server.length > 0 
      ? testFiles.server.length / sourceFiles.server.length 
      : 0;
    
    const clientCoverage = sourceFiles.client.length > 0 
      ? testFiles.client.length / sourceFiles.client.length 
      : 0;
    
    const flutterCoverage = sourceFiles.flutter.length > 0 
      ? testFiles.flutter.length / sourceFiles.flutter.length 
      : 0;
    
    // Check server coverage
    if (serverCoverage < this.config.coverageWarning) {
      const severity: AuditSeverity = serverCoverage < 0.3 ? 'high' : 'medium';
      
      findings.push({
        severity,
        problem: `Low server test coverage: ${(serverCoverage * 100).toFixed(1)}% (${testFiles.server.length} tests for ${sourceFiles.server.length} files)`,
        impact: `Backend code lacks test coverage. High risk of bugs in API endpoints, business logic, and data handling. Target: ${(this.config.coverageTarget * 100)}%, Warning: ${(this.config.coverageWarning * 100)}%.`,
        solution: 'Add tests for untested routes and services. Prioritize:\n1. Authentication and authorization\n2. Payment and financial logic\n3. Data creation and updates\n4. Business rule validation',
        files: ['server/'],
        category: 'test-coverage',
        metadata: {
          coverage: serverCoverage,
          testFiles: testFiles.server.length,
          sourceFiles: sourceFiles.server.length,
          target: this.config.coverageTarget,
        },
      });
    }
    
    // Check client coverage
    if (clientCoverage < this.config.coverageWarning) {
      const severity: AuditSeverity = clientCoverage < 0.2 ? 'medium' : 'low';
      
      findings.push({
        severity,
        problem: `Low client test coverage: ${(clientCoverage * 100).toFixed(1)}% (${testFiles.client.length} tests for ${sourceFiles.client.length} files)`,
        impact: `Frontend code lacks test coverage. Risk of UI bugs, broken user flows, and poor user experience. Target: ${(this.config.coverageTarget * 100)}%.`,
        solution: 'Add tests for critical user flows:\n1. Form submissions and validation\n2. Data fetching and loading states\n3. User interactions (buttons, filters)\n4. Error handling and edge cases',
        files: ['client/src/'],
        category: 'test-coverage',
        metadata: {
          coverage: clientCoverage,
          testFiles: testFiles.client.length,
          sourceFiles: sourceFiles.client.length,
          target: this.config.coverageTarget,
        },
      });
    }
    
    // Check Flutter coverage
    if (flutterCoverage < this.config.coverageWarning && sourceFiles.flutter.length > 10) {
      findings.push({
        severity: 'medium',
        problem: `Low Flutter test coverage: ${(flutterCoverage * 100).toFixed(1)}% (${testFiles.flutter.length} tests for ${sourceFiles.flutter.length} files)`,
        impact: `Mobile app lacks test coverage. Risk of bugs in mobile-specific features, UI issues, and broken flows. Target: ${(this.config.coverageTarget * 100)}%.`,
        solution: 'Add widget tests for screens and unit tests for providers/services. Focus on:\n1. Navigation flows\n2. Form validation\n3. State management\n4. API integration',
        files: ['flutter_app/lib/'],
        category: 'test-coverage',
        metadata: {
          coverage: flutterCoverage,
          testFiles: testFiles.flutter.length,
          sourceFiles: sourceFiles.flutter.length,
          target: this.config.coverageTarget,
        },
      });
    }
    
    return findings;
  }
  
  /**
   * Check for missing integration tests
   */
  private async checkMissingIntegrationTests(
    testFiles: { server: string[]; client: string[]; flutter: string[] }
  ): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    // Check if there are integration tests (tests that call multiple modules)
    const hasIntegrationTests = testFiles.server.some(f => 
      f.includes('integration') || 
      f.includes('routes.test') ||
      f.includes('service-orders.test') // These test full flows
    );
    
    if (!hasIntegrationTests) {
      findings.push({
        severity: 'high',
        problem: 'No integration tests found',
        impact: 'Unit tests verify individual functions, but integration tests verify that modules work together correctly. Missing integration tests means bugs in module interactions may not be caught.',
        solution: 'Create integration tests that verify end-to-end flows:\n- Create service order → Update → Invoice → Payment\n- User registration → Login → Access protected routes\n- Budget creation → Approval → Conversion to service order',
        files: ['server/__tests__/'],
        category: 'test-coverage',
        metadata: {
          type: 'integration',
        },
        suggestedCode: `// Example integration test\ndescribe('Service Order Flow Integration', () => {\n  it('should create order, update status, and generate invoice', async () => {\n    // Create order\n    const order = await createServiceOrder(orderData);\n    expect(order.status).toBe('pending');\n    \n    // Update to in_progress\n    await updateOrderStatus(order.id, 'in_progress');\n    \n    // Complete and generate invoice\n    const invoice = await completeOrderAndInvoice(order.id);\n    expect(invoice.totalAmount).toBe(order.totalValue);\n  });\n});`,
      });
    }
    
    return findings;
  }
  
  /**
   * Check for missing E2E tests
   */
  private async checkMissingE2ETests(
    testFiles: { server: string[]; client: string[]; flutter: string[] }
  ): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    // Check for E2E test directory
    try {
      const e2eTests = await scanDirectory('tests', {
        extensions: ['.ts', '.spec.ts'],
        exclude: ['node_modules'],
      });
      
      if (e2eTests.length === 0) {
        findings.push({
          severity: 'medium',
          problem: 'No end-to-end (E2E) tests found',
          impact: 'E2E tests verify the entire application from user perspective (UI → API → Database). Without E2E tests, integration bugs between frontend and backend may go undetected.',
          solution: 'Add E2E tests using Playwright or Cypress to verify critical user journeys:\n1. Login flow\n2. Create and manage service orders\n3. Generate and download invoices\n4. Payment request workflow\n\nCreate tests/ directory with E2E test suites.',
          files: [],
          category: 'test-coverage',
          metadata: {
            type: 'e2e',
          },
          suggestedCode: `// Example E2E test structure\n// tests/e2e/auth.spec.ts\nimport { test, expect } from '@playwright/test';\n\ntest('user can login and access dashboard', async ({ page }) => {\n  await page.goto('/login');\n  await page.fill('[data-testid="input-username"]', 'admin');\n  await page.fill('[data-testid="input-password"]', 'password');\n  await page.click('[data-testid="button-login"]');\n  \n  await expect(page).toHaveURL('/dashboard');\n  await expect(page.locator('h1')).toContainText('Dashboard');\n});`,
        });
      }
    } catch (error) {
      // tests directory doesn't exist
      findings.push({
        severity: 'medium',
        problem: 'No E2E test directory found',
        impact: 'E2E tests verify complete user workflows. Missing E2E tests means integration bugs between systems may not be caught before production.',
        solution: 'Create tests/ directory and add E2E tests for critical flows using Playwright or Cypress.',
        files: [],
        category: 'test-coverage',
        metadata: {
          type: 'e2e',
        },
      });
    }
    
    return findings;
  }
  
  /**
   * Check test file organization
   */
  private async checkTestOrganization(
    testFiles: { server: string[]; client: string[]; flutter: string[] }
  ): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    // Check if test files mirror source structure
    const allTestFiles = [...testFiles.server, ...testFiles.client, ...testFiles.flutter];
    
    for (const testFile of allTestFiles) {
      const relPath = relative('.', testFile);
      
      // Check test file naming convention
      if (!testFile.includes('.test.') && !testFile.includes('_test.dart')) {
        findings.push({
          severity: 'low',
          problem: `Test file doesn't follow naming convention: ${relPath}`,
          impact: 'Inconsistent test file naming makes tests harder to find and may not be picked up by test runners.',
          solution: 'Rename test files to follow convention:\n- TypeScript: *.test.ts or *.test.tsx\n- Dart: *_test.dart',
          files: [relPath],
          category: 'test-organization',
          metadata: {
            currentName: basename(testFile),
          },
        });
      }
    }
    
    // Check for orphaned test files (tests without corresponding source)
    // This is informational
    
    return findings;
  }
  
  /**
   * Check test quality (assertions, structure)
   */
  private async checkTestQuality(
    testFiles: { server: string[]; client: string[]; flutter: string[] }
  ): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    const allTestFiles = [...testFiles.server, ...testFiles.client];
    
    for (const testFile of allTestFiles) {
      try {
        const content = await readFile(testFile, 'utf-8');
        const relPath = relative('.', testFile);
        
        // Count test cases
        const testCases = content.match(/it\(['"]/g) || [];
        const testCount = testCases.length;
        
        // Count assertions
        const assertions = content.match(/expect\(/g) || [];
        const assertionCount = assertions.length;
        
        // Check for weak tests (no assertions or very few)
        if (testCount > 0 && assertionCount < testCount) {
          findings.push({
            severity: 'medium',
            problem: `Weak test assertions in ${relPath}: ${testCount} tests but only ${assertionCount} expect() calls`,
            impact: 'Tests without assertions or with too few assertions provide false confidence. They pass even when code is broken.',
            solution: 'Add expect() assertions to verify:\n- Return values match expected\n- Side effects occurred (DB writes, API calls)\n- Error cases throw correctly\n- State changes are correct\n\nAim for 2-3+ assertions per test.',
            files: [relPath],
            category: 'test-quality',
            metadata: {
              testCount,
              assertionCount,
              ratio: assertionCount / testCount,
            },
            suggestedCode: `// WEAK - no assertions\nit('should create order', async () => {\n  await createOrder(data);\n});\n\n// STRONG - multiple assertions\nit('should create order', async () => {\n  const order = await createOrder(data);\n  expect(order.id).toBeDefined();\n  expect(order.status).toBe('pending');\n  expect(order.clientId).toBe(data.clientId);\n});`,
          });
        }
        
        // Check for missing describe blocks (test organization)
        const describeBlocks = content.match(/describe\(['"]/g) || [];
        if (testCount > 5 && describeBlocks.length === 0) {
          findings.push({
            severity: 'low',
            problem: `No describe() blocks in ${relPath} (${testCount} tests)`,
            impact: 'Tests are not grouped logically, making it harder to understand test suite structure and find specific tests.',
            solution: 'Organize tests using describe() blocks to group related tests:\n- describe("Module name")\n  - describe("Function/method name")\n    - it("should handle success case")\n    - it("should handle error case")',
            files: [relPath],
            category: 'test-organization',
            metadata: {
              testCount,
            },
          });
        }
        
        // Check for missing async/await in async tests
        const asyncTests = content.match(/it\([^,]+,\s*async/g) || [];
        const awaitCalls = content.match(/await\s+/g) || [];
        
        if (asyncTests.length > 0 && awaitCalls.length === 0) {
          findings.push({
            severity: 'high',
            problem: `Async tests without await in ${relPath}`,
            impact: 'Tests marked as async but not using await will not wait for promises to resolve, leading to false test results and flaky tests.',
            solution: 'Add await to all async operations in tests, or remove async keyword if not needed.',
            files: [relPath],
            category: 'test-quality',
            metadata: {
              asyncTests: asyncTests.length,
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
   * Check mock usage
   */
  private async checkMockUsage(
    testFiles: { server: string[]; client: string[]; flutter: string[] }
  ): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    const allTestFiles = [...testFiles.server, ...testFiles.client];
    
    for (const testFile of allTestFiles) {
      try {
        const content = await readFile(testFile, 'utf-8');
        const relPath = relative('.', testFile);
        
        // Count mocks
        const viMocks = content.match(/vi\.mock\(/g) || [];
        const viFns = content.match(/vi\.fn\(/g) || [];
        const mockCount = viMocks.length + viFns.length;
        
        // Count test cases
        const testCases = content.match(/it\(['"]/g) || [];
        const testCount = testCases.length;
        
        // Check for excessive mocking (more mocks than tests)
        if (mockCount > testCount * 2) {
          findings.push({
            severity: 'medium',
            problem: `Excessive mocking in ${relPath}: ${mockCount} mocks for ${testCount} tests`,
            impact: 'Over-mocking can make tests fragile and less valuable. Tests should verify real behavior, not mock behavior. Heavy mocking may indicate the code is hard to test.',
            solution: 'Reduce mocking:\n- Use real implementations where possible\n- Mock only external dependencies (DB, APIs, file system)\n- Consider refactoring code to be more testable\n- Use integration tests to verify module interactions',
            files: [relPath],
            category: 'test-quality',
            metadata: {
              mockCount,
              testCount,
              ratio: mockCount / testCount,
            },
          });
        }
        
        // Check for database mocks in integration tests
        if (relPath.includes('integration') && content.includes('vi.mock')) {
          findings.push({
            severity: 'low',
            problem: `Mocked dependencies in integration test: ${relPath}`,
            impact: 'Integration tests should use real implementations to verify module interactions. Mocking defeats the purpose of integration testing.',
            solution: 'Use real database (test DB) and real service implementations in integration tests. Reserve mocks for unit tests and external APIs.',
            files: [relPath],
            category: 'test-quality',
            metadata: {
              type: 'integration',
            },
          });
        }
        
        // Check for missing mocks of external services
        const hasDbCalls = content.includes('db.') || content.includes('storage.');
        const hasDbMock = content.includes('mockDb') || content.includes('vi.mock');
        
        if (hasDbCalls && !hasDbMock && !relPath.includes('integration')) {
          findings.push({
            severity: 'medium',
            problem: `Unit tests calling real database in ${relPath}`,
            impact: 'Unit tests should not depend on external systems (database, APIs). Tests will be slow, flaky, and may fail due to data state issues.',
            solution: 'Mock database calls in unit tests using vi.mock() or create a mock storage implementation. Use integration tests for testing with real database.',
            files: [relPath],
            category: 'test-quality',
            metadata: {
              type: 'unit',
            },
            suggestedCode: `// Mock database\nvi.mock('../database', () => ({\n  db: {\n    query: {\n      users: {\n        findFirst: vi.fn().mockResolvedValue(mockUser),\n      },\n    },\n  },\n}));`,
          });
        }
        
      } catch (error) {
        // Skip files that can't be read
      }
    }
    
    return findings;
  }
  
  /**
   * Check for slow tests
   */
  private async checkTestPerformance(
    testFiles: { server: string[]; client: string[]; flutter: string[] }
  ): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    const allTestFiles = [...testFiles.server, ...testFiles.client];
    
    for (const testFile of allTestFiles) {
      try {
        const content = await readFile(testFile, 'utf-8');
        const relPath = relative('.', testFile);
        
        // Look for potential slow operations in tests
        const slowPatterns = [
          { pattern: /setTimeout|setInterval/g, operation: 'setTimeout/setInterval', impact: 'Arbitrary delays slow down test suite' },
          { pattern: /sleep\(/g, operation: 'sleep()', impact: 'Blocking delays slow down tests' },
          { pattern: /\.then\(\s*\(\)\s*=>\s*new\s+Promise/g, operation: 'Promise chains', impact: 'Complex promise chains may indicate slow async operations' },
        ];
        
        for (const check of slowPatterns) {
          const matches = content.match(check.pattern);
          if (matches && matches.length > 2) {
            findings.push({
              severity: 'low',
              problem: `Potentially slow test operations in ${relPath}: ${matches.length} ${check.operation} calls`,
              impact: `${check.impact}. Slow tests reduce developer productivity and CI/CD speed.`,
              solution: 'Replace delays with:\n- Mocked timers: vi.useFakeTimers()\n- waitFor() with short timeouts\n- Direct promise resolution\n\nTarget: <100ms per unit test, <1s per integration test.',
              files: [relPath],
              category: 'test-performance',
              metadata: {
                operation: check.operation,
                occurrences: matches.length,
              },
              suggestedCode: `// Instead of setTimeout\nvi.useFakeTimers();\nsetTimeout(() => doSomething(), 1000);\nvi.runAllTimers(); // Instant\n\n// Instead of sleep\nawaitWaitFor(() => expect(element).toBeVisible());`,
            });
          }
        }
        
        // Check for large test files (>1000 lines)
        const lines = await countLines(testFile);
        if (lines > 1000) {
          findings.push({
            severity: 'low',
            problem: `Very large test file: ${relPath} (${lines} lines)`,
            impact: 'Large test files are hard to navigate and maintain. May indicate slow test suite if all tests run sequentially.',
            solution: 'Split into smaller test files by module or feature:\n- auth.test.ts → auth-login.test.ts, auth-refresh.test.ts\n- Group related tests in separate files\n- Enable parallel test execution',
            files: [relPath],
            category: 'test-organization',
            metadata: {
              lines,
            },
          });
        }
        
      } catch (error) {
        // Skip files that can't be read
      }
    }
    
    return findings;
  }
}
