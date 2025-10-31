import { readFile } from 'fs/promises';
import { relative } from 'path';
import {
  AuditAgent,
  AuditAgentResult,
  AuditFinding,
  AuditSeverity,
  CodeReviewerConfig,
  DEFAULT_CONFIG,
} from '@shared/audit';
import { scanDirectory, countLines } from '../utils/file-scanner';

/**
 * Code Reviewer Audit Agent
 * 
 * Analyzes Flutter/Web frontend code quality including:
 * - Code duplication
 * - Large files (>500 lines)
 * - Complex functions (cyclomatic complexity)
 * - Unused imports
 * - TODOs and FIXMEs
 * - Missing documentation
 * - Naming convention violations
 */
export class CodeReviewerAgent implements AuditAgent {
  readonly name = 'code-reviewer';
  readonly description = 'Analyzes Flutter/Web frontend code quality';
  
  private config: {
    duplicateThreshold: number;
    complexityThreshold: number;
    fileSizeWarning: number;
    excludePaths: string[];
  };
  
  constructor(config?: CodeReviewerConfig) {
    const defaults = DEFAULT_CONFIG.agents.codeReviewer!;
    this.config = {
      duplicateThreshold: config?.duplicateThreshold ?? defaults.duplicateThreshold!,
      complexityThreshold: config?.complexityThreshold ?? defaults.complexityThreshold!,
      fileSizeWarning: config?.fileSizeWarning ?? defaults.fileSizeWarning!,
      excludePaths: config?.excludePaths ?? defaults.excludePaths!,
    };
  }
  
  async run(): Promise<AuditAgentResult> {
    const startTime = Date.now();
    const findings: AuditFinding[] = [];
    
    try {
      // Scan for all relevant files
      const webFiles = await this.scanWebFiles();
      const flutterFiles = await this.scanFlutterFiles();
      const allFiles = [...webFiles, ...flutterFiles];
      
      console.log(`[CodeReviewer] Analyzing ${allFiles.length} files (${webFiles.length} web, ${flutterFiles.length} Flutter)`);
      
      // Run all checks
      for (const file of allFiles) {
        findings.push(...await this.checkFileSize(file));
        findings.push(...await this.checkTodoFixme(file));
        findings.push(...await this.checkComplexity(file));
        findings.push(...await this.checkUnusedImports(file));
        findings.push(...await this.checkDocumentation(file));
        findings.push(...await this.checkNamingConventions(file));
      }
      
      // Check for code duplication across files
      findings.push(...await this.checkDuplication(allFiles));
      
      // Calculate statistics
      const stats = {
        critical: findings.filter(f => f.severity === 'critical').length,
        high: findings.filter(f => f.severity === 'high').length,
        medium: findings.filter(f => f.severity === 'medium').length,
        low: findings.filter(f => f.severity === 'low').length,
        info: findings.filter(f => f.severity === 'info').length,
        total: findings.length,
      };
      
      console.log(`[CodeReviewer] Found ${stats.total} issues (critical: ${stats.critical}, high: ${stats.high}, medium: ${stats.medium})`);
      
      return {
        agentName: this.name,
        status: 'success',
        findings,
        executionTime: Date.now() - startTime,
        stats,
        metadata: {
          filesAnalyzed: allFiles.length,
          webFiles: webFiles.length,
          flutterFiles: flutterFiles.length,
        },
      };
    } catch (error) {
      console.error('[CodeReviewer] Error:', error);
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
   * Scan for web files (TypeScript/TSX)
   */
  private async scanWebFiles(): Promise<string[]> {
    try {
      return await scanDirectory('.', {
        extensions: ['.ts', '.tsx'],
        exclude: [
          'node_modules',
          'build',
          'dist',
          '.dart_tool',
          'test',
          '__tests__',
          '.test.ts',
          '.test.tsx',
          '.d.ts',
          'vite.config.ts',
          'tailwind.config.ts',
          'drizzle.config.ts',
          'audit',
        ],
      });
    } catch (error) {
      console.warn('[CodeReviewer] Error scanning web files:', error);
      return [];
    }
  }
  
  /**
   * Scan for Flutter files (Dart)
   */
  private async scanFlutterFiles(): Promise<string[]> {
    try {
      return await scanDirectory('flutter_app/lib', {
        extensions: ['.dart'],
        exclude: [
          'build',
          '.dart_tool',
          'test',
          'generated',
          '.g.dart',
          '.freezed.dart',
        ],
      });
    } catch (error) {
      console.warn('[CodeReviewer] Error scanning Flutter files:', error);
      return [];
    }
  }
  
  /**
   * Check for large files (>500 lines)
   */
  private async checkFileSize(file: string): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const lines = await countLines(file);
      
      if (lines > this.config.fileSizeWarning) {
        const severity: AuditSeverity = lines > 1000 ? 'high' : 'medium';
        const relPath = relative('.', file);
        
        findings.push({
          severity,
          problem: `Large file detected: ${relPath} (${lines} lines)`,
          impact: 'Hard to maintain and navigate, increases cognitive load and reduces code comprehension. Large files often indicate poor separation of concerns.',
          solution: `Split into smaller, focused modules. Extract reusable components and utilities. Target: <${this.config.fileSizeWarning} lines per file.`,
          files: [relPath],
          category: 'maintainability',
          metadata: { 
            lines, 
            threshold: this.config.fileSizeWarning,
            excess: lines - this.config.fileSizeWarning,
          },
        });
      }
    } catch (error) {
      // Skip files that can't be read
    }
    
    return findings;
  }
  
  /**
   * Check for TODO/FIXME comments
   */
  private async checkTodoFixme(file: string): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const content = await readFile(file, 'utf-8');
      const relPath = relative('.', file);
      
      // Match TODO, FIXME, XXX, HACK comments
      const todoMatches = content.match(/\/\/\s*(TODO|FIXME|XXX|HACK)[\s:]/gi) || [];
      
      if (todoMatches.length > 0) {
        const severity: AuditSeverity = todoMatches.length > 5 ? 'medium' : 'low';
        
        // Extract first few examples
        const lines = content.split('\n');
        const examples: string[] = [];
        for (let i = 0; i < lines.length && examples.length < 3; i++) {
          if (/\/\/\s*(TODO|FIXME|XXX|HACK)/.test(lines[i])) {
            examples.push(lines[i].trim());
          }
        }
        
        findings.push({
          severity,
          problem: `Found ${todoMatches.length} TODO/FIXME comment${todoMatches.length > 1 ? 's' : ''} in ${relPath}`,
          impact: 'Indicates incomplete or temporary code that needs attention. Accumulation of TODOs suggests technical debt.',
          solution: 'Review and address each TODO/FIXME comment. Create tickets for legitimate technical debt and remove outdated comments.',
          files: [relPath],
          category: 'technical-debt',
          metadata: { 
            count: todoMatches.length,
            examples: examples.slice(0, 3),
          },
        });
      }
    } catch (error) {
      // Skip files that can't be read
    }
    
    return findings;
  }
  
  /**
   * Check cyclomatic complexity of functions
   */
  private async checkComplexity(file: string): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const content = await readFile(file, 'utf-8');
      const relPath = relative('.', file);
      
      // Extract functions and check complexity
      const complexFunctions = this.findComplexFunctions(content, file);
      
      for (const func of complexFunctions) {
        const severity: AuditSeverity = func.complexity > 20 ? 'high' : 'medium';
        
        findings.push({
          severity,
          problem: `High cyclomatic complexity (${func.complexity}) in function '${func.name}' (${relPath})`,
          impact: 'Complex functions are hard to test, understand, and maintain. Increases bug likelihood and reduces code reliability.',
          solution: `Refactor '${func.name}' into smaller functions. Extract logic into separate, testable units. Target complexity: <${this.config.complexityThreshold}.`,
          files: [relPath],
          category: 'complexity',
          metadata: { 
            complexity: func.complexity,
            threshold: this.config.complexityThreshold,
            functionName: func.name,
            lineNumber: func.line,
          },
        });
      }
    } catch (error) {
      // Skip files that can't be read
    }
    
    return findings;
  }
  
  /**
   * Find functions with high complexity
   */
  private findComplexFunctions(content: string, file: string): Array<{ name: string; complexity: number; line: number }> {
    const results: Array<{ name: string; complexity: number; line: number }> = [];
    const lines = content.split('\n');
    
    // Different patterns for TypeScript and Dart
    const isDart = file.endsWith('.dart');
    
    if (isDart) {
      // Dart function patterns
      const functionPattern = /(?:^|\s)(?:void|Future|int|String|bool|double|Widget|[\w<>]+)\s+(\w+)\s*\(/;
      
      for (let i = 0; i < lines.length; i++) {
        const match = functionPattern.exec(lines[i]);
        if (match) {
          const functionName = match[1];
          // Get function body (simplified - look ahead ~50 lines or until closing brace)
          const endLine = Math.min(i + 50, lines.length);
          const functionBody = lines.slice(i, endLine).join('\n');
          const complexity = this.calculateComplexity(functionBody);
          
          if (complexity > this.config.complexityThreshold) {
            results.push({ name: functionName, complexity, line: i + 1 });
          }
        }
      }
    } else {
      // TypeScript/JavaScript function patterns
      const functionPatterns = [
        /function\s+(\w+)/,
        /(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?\(/,
        /(\w+)\s*(?::\s*\w+)?\s*=\s*(?:async\s*)?\(/,
      ];
      
      for (let i = 0; i < lines.length; i++) {
        for (const pattern of functionPatterns) {
          const match = pattern.exec(lines[i]);
          if (match) {
            const functionName = match[1];
            // Get function body
            const endLine = Math.min(i + 50, lines.length);
            const functionBody = lines.slice(i, endLine).join('\n');
            const complexity = this.calculateComplexity(functionBody);
            
            if (complexity > this.config.complexityThreshold) {
              results.push({ name: functionName, complexity, line: i + 1 });
              break; // Only count each line once
            }
          }
        }
      }
    }
    
    return results;
  }
  
  /**
   * Calculate cyclomatic complexity
   */
  private calculateComplexity(code: string): number {
    let complexity = 1; // Base complexity
    
    // Count decision points
    const patterns = [
      /\bif\s*\(/g,
      /\belse\s+if\s*\(/g,
      /\bfor\s*\(/g,
      /\bwhile\s*\(/g,
      /\bcase\s+/g,
      /\bcatch\s*\(/g,
      /&&/g,
      /\|\|/g,
      /\?(?!\.)(?!\.)/g, // ternary, but not optional chaining
    ];
    
    for (const pattern of patterns) {
      const matches = code.match(pattern);
      if (matches) {
        complexity += matches.length;
      }
    }
    
    return complexity;
  }
  
  /**
   * Check for unused imports
   */
  private async checkUnusedImports(file: string): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const content = await readFile(file, 'utf-8');
      const relPath = relative('.', file);
      const isDart = file.endsWith('.dart');
      
      const unusedImports = isDart 
        ? this.findUnusedDartImports(content)
        : this.findUnusedTsImports(content);
      
      if (unusedImports.length > 0) {
        findings.push({
          severity: 'low',
          problem: `Potentially ${unusedImports.length} unused import${unusedImports.length > 1 ? 's' : ''} in ${relPath}`,
          impact: 'Increases bundle size, clutters code, and may confuse other developers. Slows down compilation and build times.',
          solution: 'Remove unused imports. Use IDE auto-import cleanup or linting tools to automatically detect and remove.',
          files: [relPath],
          category: 'code-quality',
          metadata: { 
            unusedImports: unusedImports.slice(0, 5),
            count: unusedImports.length,
          },
        });
      }
    } catch (error) {
      // Skip files that can't be read
    }
    
    return findings;
  }
  
  /**
   * Find unused TypeScript imports
   */
  private findUnusedTsImports(content: string): string[] {
    const unused: string[] = [];
    
    // Extract named imports
    const namedImportPattern = /import\s+{([^}]+)}\s+from\s+['"][^'"]+['"]/g;
    let match;
    
    while ((match = namedImportPattern.exec(content)) !== null) {
      const imports = match[1].split(',').map(i => {
        const parts = i.trim().split(/\s+as\s+/);
        return parts[parts.length - 1].trim();
      });
      
      for (const importName of imports) {
        if (!importName) continue;
        
        // Check if import is used (simple heuristic)
        const usagePattern = new RegExp(`\\b${importName}\\b`, 'g');
        const matches = content.match(usagePattern) || [];
        
        // If only appears once (in the import itself), likely unused
        if (matches.length <= 1) {
          unused.push(importName);
        }
      }
    }
    
    return unused;
  }
  
  /**
   * Find unused Dart imports
   */
  private findUnusedDartImports(content: string): string[] {
    const unused: string[] = [];
    
    // Extract Dart imports
    const importPattern = /import\s+['"]([^'"]+)['"]/g;
    let match;
    
    while ((match = importPattern.exec(content)) !== null) {
      const importPath = match[1];
      
      // Extract likely class/function names from import path
      const parts = importPath.split('/');
      const fileName = parts[parts.length - 1].replace('.dart', '');
      
      // Check if any reference to this import exists
      // This is a very simplified check
      if (!content.includes(fileName) || content.indexOf(fileName) === match.index) {
        unused.push(importPath);
      }
    }
    
    return unused;
  }
  
  /**
   * Check for missing documentation
   */
  private async checkDocumentation(file: string): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const content = await readFile(file, 'utf-8');
      const relPath = relative('.', file);
      const isDart = file.endsWith('.dart');
      
      const undocumented = isDart
        ? this.findUndocumentedDart(content)
        : this.findUndocumentedTs(content);
      
      if (undocumented.length > 2) {
        const severity: AuditSeverity = undocumented.length > 5 ? 'medium' : 'low';
        
        findings.push({
          severity,
          problem: `${undocumented.length} public APIs without documentation in ${relPath}`,
          impact: 'Makes code harder to understand and use. Reduces maintainability and onboarding speed for new developers.',
          solution: isDart 
            ? 'Add /// documentation comments above classes and public methods'
            : 'Add JSDoc/TSDoc comments for exported functions, classes, and interfaces',
          files: [relPath],
          category: 'documentation',
          metadata: { 
            undocumented: undocumented.slice(0, 5),
            count: undocumented.length,
          },
          suggestedCode: isDart 
            ? '/// Brief description of the class/method\n/// \n/// [param] Parameter description\nclass Example {}'
            : '/**\n * Brief description\n * @param param Parameter description\n * @returns Return value description\n */\nexport function example() {}',
        });
      }
    } catch (error) {
      // Skip files that can't be read
    }
    
    return findings;
  }
  
  /**
   * Find undocumented TypeScript exports
   */
  private findUndocumentedTs(content: string): string[] {
    const undocumented: string[] = [];
    const lines = content.split('\n');
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Check for exports
      const exportMatch = line.match(/export\s+(?:async\s+)?(?:function|class|interface|type|const)\s+(\w+)/);
      
      if (exportMatch) {
        const name = exportMatch[1];
        
        // Check previous lines for documentation
        let hasDoc = false;
        for (let j = Math.max(0, i - 3); j < i; j++) {
          if (/\/\*\*|\/{3,}/.test(lines[j])) {
            hasDoc = true;
            break;
          }
        }
        
        if (!hasDoc) {
          undocumented.push(name);
        }
      }
    }
    
    return undocumented;
  }
  
  /**
   * Find undocumented Dart classes/methods
   */
  private findUndocumentedDart(content: string): string[] {
    const undocumented: string[] = [];
    const lines = content.split('\n');
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Check for public classes (not starting with _)
      const classMatch = line.match(/class\s+([A-Z]\w+)/);
      
      if (classMatch) {
        const name = classMatch[1];
        
        // Skip private classes
        if (name.startsWith('_')) continue;
        
        // Check previous lines for /// documentation
        let hasDoc = false;
        for (let j = Math.max(0, i - 3); j < i; j++) {
          if (lines[j].trim().startsWith('///')) {
            hasDoc = true;
            break;
          }
        }
        
        if (!hasDoc) {
          undocumented.push(name);
        }
      }
    }
    
    return undocumented;
  }
  
  /**
   * Check naming conventions
   */
  private async checkNamingConventions(file: string): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const content = await readFile(file, 'utf-8');
      const relPath = relative('.', file);
      const isDart = file.endsWith('.dart');
      
      const violations = isDart
        ? this.checkDartNaming(content)
        : this.checkTsNaming(content);
      
      if (violations.length > 2) {
        findings.push({
          severity: 'low',
          problem: `${violations.length} naming convention violation${violations.length > 1 ? 's' : ''} in ${relPath}`,
          impact: 'Inconsistent naming makes code harder to read and understand. Violates language idioms and best practices.',
          solution: isDart
            ? 'Follow Dart conventions: UpperCamelCase for classes, lowerCamelCase for methods/variables'
            : 'Follow TypeScript conventions: PascalCase for classes/types, camelCase for functions/variables, UPPER_CASE for constants',
          files: [relPath],
          category: 'code-style',
          metadata: { 
            violations: violations.slice(0, 5),
            count: violations.length,
          },
        });
      }
    } catch (error) {
      // Skip files that can't be read
    }
    
    return findings;
  }
  
  /**
   * Check TypeScript naming conventions
   */
  private checkTsNaming(content: string): string[] {
    const violations: string[] = [];
    
    // Check for lowercase class/interface/type names
    const typePattern = /(?:class|interface|type)\s+([a-z][a-zA-Z0-9]*)/g;
    let match;
    
    while ((match = typePattern.exec(content)) !== null) {
      violations.push(`${match[1]} (should be PascalCase)`);
    }
    
    // Check for UPPER_CASE variables (should be const or let/var with camelCase)
    const varPattern = /(?:let|var)\s+([A-Z_]+)\s*=/g;
    while ((match = varPattern.exec(content)) !== null) {
      if (match[1].includes('_')) {
        violations.push(`${match[1]} (variables should be camelCase, use const for constants)`);
      }
    }
    
    return violations;
  }
  
  /**
   * Check Dart naming conventions
   */
  private checkDartNaming(content: string): string[] {
    const violations: string[] = [];
    
    // Check for lowercase class names
    const classPattern = /class\s+([a-z][a-zA-Z0-9]*)/g;
    let match;
    
    while ((match = classPattern.exec(content)) !== null) {
      violations.push(`${match[1]} (classes should be UpperCamelCase)`);
    }
    
    // Check for UpperCase method names (should be lowerCamelCase)
    const methodPattern = /\s+([A-Z][a-zA-Z0-9]*)\s*\([^)]*\)\s*{/g;
    while ((match = methodPattern.exec(content)) !== null) {
      // Make sure it's not a constructor (same as class name would be OK)
      if (!content.includes(`class ${match[1]}`)) {
        violations.push(`${match[1]} (methods should be lowerCamelCase)`);
      }
    }
    
    return violations;
  }
  
  /**
   * Check for code duplication across files
   */
  private async checkDuplication(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      // Read all files and extract code blocks
      const fileBlocks = new Map<string, string[]>();
      
      for (const file of files) {
        try {
          const content = await readFile(file, 'utf-8');
          const blocks = this.extractCodeBlocks(content);
          if (blocks.length > 0) {
            fileBlocks.set(file, blocks);
          }
        } catch (error) {
          // Skip files that can't be read
        }
      }
      
      // Compare blocks across files to find duplicates
      const duplicateGroups = this.findDuplicateBlocks(fileBlocks);
      
      // Report each group of duplicates
      for (const [blockPreview, affectedFiles] of Array.from(duplicateGroups.entries())) {
        if (affectedFiles.length > 1) {
          const severity: AuditSeverity = affectedFiles.length > 3 ? 'medium' : 'low';
          const relFiles = affectedFiles.map((f: string) => relative('.', f));
          
          findings.push({
            severity,
            problem: `Duplicate code detected across ${affectedFiles.length} files`,
            impact: 'Code duplication leads to inconsistent behavior, difficult maintenance, and increased bug surface area. Changes must be made in multiple places.',
            solution: 'Extract common logic into shared utilities, components, or base classes. Consider using composition or inheritance patterns.',
            files: relFiles,
            category: 'duplication',
            metadata: { 
              fileCount: affectedFiles.length,
              preview: blockPreview,
            },
          });
        }
      }
    } catch (error) {
      console.warn('[CodeReviewer] Error checking duplication:', error);
    }
    
    return findings;
  }
  
  /**
   * Extract significant code blocks from content
   */
  private extractCodeBlocks(content: string): string[] {
    const blocks: string[] = [];
    const lines = content.split('\n');
    let currentBlock: string[] = [];
    
    for (const line of lines) {
      const trimmed = line.trim();
      
      // Skip empty lines, comments, imports
      if (!trimmed || 
          trimmed.startsWith('//') || 
          trimmed.startsWith('/*') ||
          trimmed.startsWith('*') ||
          trimmed.startsWith('///') ||
          trimmed.startsWith('import ') ||
          trimmed.startsWith('export ')) {
        
        if (currentBlock.length >= this.config.duplicateThreshold) {
          blocks.push(currentBlock.join('\n'));
        }
        currentBlock = [];
        continue;
      }
      
      currentBlock.push(trimmed);
    }
    
    // Add final block if significant
    if (currentBlock.length >= this.config.duplicateThreshold) {
      blocks.push(currentBlock.join('\n'));
    }
    
    return blocks;
  }
  
  /**
   * Find duplicate blocks across files
   */
  private findDuplicateBlocks(fileBlocks: Map<string, string[]>): Map<string, string[]> {
    const duplicates = new Map<string, string[]>();
    const processed = new Set<string>();
    
    const fileArray = Array.from(fileBlocks.entries());
    
    for (let i = 0; i < fileArray.length; i++) {
      const [file1, blocks1] = fileArray[i];
      
      for (let j = i + 1; j < fileArray.length; j++) {
        const [file2, blocks2] = fileArray[j];
        
        for (const block1 of blocks1) {
          for (const block2 of blocks2) {
            if (this.isSimilarCode(block1, block2)) {
              const key = this.normalizeCode(block1).substring(0, 50);
              
              if (!processed.has(key)) {
                processed.add(key);
                duplicates.set(key, []);
              }
              
              const group = duplicates.get(key)!;
              if (!group.includes(file1)) group.push(file1);
              if (!group.includes(file2)) group.push(file2);
            }
          }
        }
      }
    }
    
    return duplicates;
  }
  
  /**
   * Normalize code for comparison
   */
  private normalizeCode(code: string): string {
    return code
      .replace(/\s+/g, ' ')           // Normalize whitespace
      .replace(/['"]/g, '')           // Remove quotes
      .replace(/\/\/.*/g, '')         // Remove comments
      .toLowerCase()
      .trim();
  }
  
  /**
   * Check if two code blocks are similar (>80% match)
   */
  private isSimilarCode(block1: string, block2: string): boolean {
    const norm1 = this.normalizeCode(block1);
    const norm2 = this.normalizeCode(block2);
    
    if (norm1.length < 50 || norm2.length < 50) return false;
    
    // Calculate similarity using simple character-by-character comparison
    const minLength = Math.min(norm1.length, norm2.length);
    const maxLength = Math.max(norm1.length, norm2.length);
    
    if (maxLength === 0) return false;
    
    let matches = 0;
    for (let i = 0; i < minLength; i++) {
      if (norm1[i] === norm2[i]) matches++;
    }
    
    const similarity = matches / maxLength;
    return similarity > 0.8; // 80% threshold
  }
}

// Export instance for easy usage
export const codeReviewerAgent = new CodeReviewerAgent();
