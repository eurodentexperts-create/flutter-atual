/**
 * GSA Audit System - Shared Types and Interfaces
 * 
 * This file defines the contract that all audit agents must follow,
 * ensuring consistent reporting and orchestration.
 */

// ============================================================================
// Core Types
// ============================================================================

/**
 * Severity levels for audit findings
 */
export type AuditSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';

/**
 * Standard audit finding structure
 * All agents must return findings in this format
 */
export interface AuditFinding {
  /** Severity level of the issue */
  severity: AuditSeverity;
  
  /** Clear description of what is wrong */
  problem: string;
  
  /** Explanation of why this matters and potential consequences */
  impact: string;
  
  /** Actionable recommendation on how to fix */
  solution: string;
  
  /** Files affected by this issue */
  files: string[];
  
  /** Optional code example showing the fix */
  suggestedCode?: string;
  
  /** Agent-specific metadata */
  metadata?: Record<string, any>;
  
  /** Optional reference to standards/documentation */
  references?: string[];
  
  /** Category/tag for grouping similar issues */
  category?: string;
}

/**
 * Result from an individual audit agent
 */
export interface AuditAgentResult {
  /** Name of the agent */
  agentName: string;
  
  /** Agent execution status */
  status: 'success' | 'failed' | 'partial';
  
  /** All findings discovered by this agent */
  findings: AuditFinding[];
  
  /** Execution time in milliseconds */
  executionTime: number;
  
  /** Error message if agent failed */
  error?: string;
  
  /** Summary statistics */
  stats: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    info: number;
    total: number;
  };
  
  /** Additional metadata from the agent */
  metadata?: Record<string, any>;
}

/**
 * Complete audit report from all agents
 */
export interface AuditReport {
  /** Report generation timestamp */
  timestamp: string;
  
  /** Git commit hash when audit was run */
  commit?: string;
  
  /** Branch name */
  branch?: string;
  
  /** Overall health score (0-100) */
  score: number;
  
  /** Results from all agents */
  agents: AuditAgentResult[];
  
  /** Aggregated statistics */
  summary: {
    totalFindings: number;
    criticalCount: number;
    highCount: number;
    mediumCount: number;
    lowCount: number;
    infoCount: number;
    agentsRun: number;
    agentsFailed: number;
    executionTime: number;
  };
  
  /** Top priority findings (sorted by severity) */
  topIssues: AuditFinding[];
}

// ============================================================================
// Agent Interface
// ============================================================================

/**
 * Base interface that all audit agents must implement
 */
export interface AuditAgent {
  /** Agent unique identifier */
  readonly name: string;
  
  /** Agent description */
  readonly description: string;
  
  /** Execute the audit and return findings */
  run(): Promise<AuditAgentResult>;
  
  /** Optional: validate configuration before running */
  validate?(): Promise<boolean>;
}

// ============================================================================
// Configuration
// ============================================================================

/**
 * Global audit configuration
 */
export interface AuditConfig {
  /** Agents to run (if empty, runs all) */
  enabledAgents?: string[];
  
  /** Timeout per agent in milliseconds */
  agentTimeout?: number;
  
  /** Minimum severity to include in report */
  minimumSeverity?: AuditSeverity;
  
  /** Output directory for reports */
  outputDir?: string;
  
  /** Generate markdown report */
  generateMarkdown?: boolean;
  
  /** Generate JSON report */
  generateJson?: boolean;
  
  /** Per-agent configurations */
  agents?: {
    codeReviewer?: CodeReviewerConfig;
    backendAuditor?: BackendAuditorConfig;
    uiuxInspector?: UiUxInspectorConfig;
    qaTesting?: QaTestingConfig;
    devopsMonitor?: DevOpsMonitorConfig;
    securityAuditor?: SecurityAuditorConfig;
  };
}

/**
 * Code Reviewer agent configuration
 */
export interface CodeReviewerConfig {
  /** Minimum lines to consider code as duplicate */
  duplicateThreshold?: number;
  
  /** Maximum cyclomatic complexity before warning */
  complexityThreshold?: number;
  
  /** Warning threshold for file size (lines) */
  fileSizeWarning?: number;
  
  /** Paths to exclude from analysis */
  excludePaths?: string[];
}

/**
 * Backend Auditor agent configuration
 */
export interface BackendAuditorConfig {
  /** Query time warning threshold (ms) */
  queryTimeWarning?: number;
  
  /** Query time critical threshold (ms) */
  queryTimeCritical?: number;
  
  /** API endpoint count warning */
  endpointCountWarning?: number;
  
  /** Check for N+1 query problems */
  checkNPlusOne?: boolean;
}

/**
 * UI/UX Inspector agent configuration
 */
export interface UiUxInspectorConfig {
  /** Minimum contrast ratio (WCAG AA = 4.5) */
  contrastRatio?: number;
  
  /** Minimum touch target size (px) */
  touchTargetMin?: number;
  
  /** Minimum i18n coverage (0-1) */
  i18nCoverageMin?: number;
  
  /** Check for dark mode support */
  checkDarkMode?: boolean;
}

/**
 * QA & Testing agent configuration
 */
export interface QaTestingConfig {
  /** Target code coverage (0-1) */
  coverageTarget?: number;
  
  /** Coverage warning threshold (0-1) */
  coverageWarning?: number;
  
  /** Minimum test count per module */
  minTestsPerModule?: number;
}

/**
 * DevOps Monitor agent configuration
 */
export interface DevOpsMonitorConfig {
  /** Maximum acceptable build time (minutes) */
  maxBuildTime?: number;
  
  /** Check for caching strategies */
  checkCaching?: boolean;
  
  /** Check for secret management */
  checkSecrets?: boolean;
}

/**
 * Security Auditor agent configuration
 */
export interface SecurityAuditorConfig {
  /** Maximum dependency age (days) */
  dependencyAge?: number;
  
  /** Minimum password length */
  passwordMinLength?: number;
  
  /** Check for common vulnerabilities */
  checkCWE?: boolean;
  
  /** LGPD/GDPR compliance checks */
  checkCompliance?: boolean;
}

// ============================================================================
// Utility Types
// ============================================================================

/**
 * Severity weights for score calculation
 */
export const SEVERITY_WEIGHTS: Record<AuditSeverity, number> = {
  critical: -20,
  high: -10,
  medium: -5,
  low: -2,
  info: 0,
};

/**
 * Default configuration values
 */
export const DEFAULT_CONFIG: Required<AuditConfig> = {
  enabledAgents: [],
  agentTimeout: 60000, // 1 minute
  minimumSeverity: 'info',
  outputDir: 'audit/reports',
  generateMarkdown: true,
  generateJson: true,
  agents: {
    codeReviewer: {
      duplicateThreshold: 20,
      complexityThreshold: 10,
      fileSizeWarning: 500,
      excludePaths: ['node_modules', 'build', 'dist', '.dart_tool'],
    },
    backendAuditor: {
      queryTimeWarning: 100,
      queryTimeCritical: 500,
      endpointCountWarning: 50,
      checkNPlusOne: true,
    },
    uiuxInspector: {
      contrastRatio: 4.5,
      touchTargetMin: 44,
      i18nCoverageMin: 0.95,
      checkDarkMode: true,
    },
    qaTesting: {
      coverageTarget: 0.80,
      coverageWarning: 0.60,
      minTestsPerModule: 1,
    },
    devopsMonitor: {
      maxBuildTime: 10,
      checkCaching: true,
      checkSecrets: true,
    },
    securityAuditor: {
      dependencyAge: 365,
      passwordMinLength: 8,
      checkCWE: true,
      checkCompliance: true,
    },
  },
};

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Calculate overall health score based on findings
 */
export function calculateScore(findings: AuditFinding[]): number {
  const baseScore = 100;
  const penalty = findings.reduce((sum, finding) => {
    return sum + SEVERITY_WEIGHTS[finding.severity];
  }, 0);
  
  return Math.max(0, Math.min(100, baseScore + penalty));
}

/**
 * Count findings by severity
 */
export function countBySeverity(findings: AuditFinding[]): Record<AuditSeverity, number> {
  return {
    critical: findings.filter(f => f.severity === 'critical').length,
    high: findings.filter(f => f.severity === 'high').length,
    medium: findings.filter(f => f.severity === 'medium').length,
    low: findings.filter(f => f.severity === 'low').length,
    info: findings.filter(f => f.severity === 'info').length,
  };
}

/**
 * Sort findings by severity (critical first)
 */
export function sortBySeverity(findings: AuditFinding[]): AuditFinding[] {
  const severityOrder: AuditSeverity[] = ['critical', 'high', 'medium', 'low', 'info'];
  
  return [...findings].sort((a, b) => {
    return severityOrder.indexOf(a.severity) - severityOrder.indexOf(b.severity);
  });
}

/**
 * Filter findings by minimum severity
 */
export function filterBySeverity(
  findings: AuditFinding[],
  minimumSeverity: AuditSeverity
): AuditFinding[] {
  const severityOrder: AuditSeverity[] = ['critical', 'high', 'medium', 'low', 'info'];
  const minIndex = severityOrder.indexOf(minimumSeverity);
  
  return findings.filter(f => {
    return severityOrder.indexOf(f.severity) <= minIndex;
  });
}
