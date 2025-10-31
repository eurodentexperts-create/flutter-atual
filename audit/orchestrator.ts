#!/usr/bin/env bun

/**
 * GSA Audit System - Central Orchestrator
 * 
 * Coordinates execution of all audit agents and generates consolidated reports.
 */

import {
  AuditReport,
  AuditAgentResult,
  AuditFinding,
  AuditConfig,
  DEFAULT_CONFIG,
  calculateScore,
  sortBySeverity,
  countBySeverity,
} from '@shared/audit';
import {
  generateMarkdownReport,
  generateJsonReport,
  createReportDirectory,
  saveAgentReport,
} from './utils/report-generator';
import { resolveFromRoot } from './utils/project-root';
import { CodeReviewerAgent } from './agents/code-reviewer';
import { BackendAuditorAgent } from './agents/backend-auditor';
import { UiUxInspectorAgent } from './agents/uiux-inspector';
import { QaTestingAgent } from './agents/qa-testing';
import { DevOpsMonitorAgent } from './agents/devops-monitor';
import { SecurityAuditorAgent } from './agents/security-auditor';
import { exec } from 'child_process';
import { promisify } from 'util';
import { join } from 'path';

const execAsync = promisify(exec);

// ============================================================================
// Configuration
// ============================================================================

const config: Required<AuditConfig> = {
  ...DEFAULT_CONFIG,
  // Load from audit/config.json if exists, otherwise use defaults
};

// ============================================================================
// Agent Registry
// ============================================================================

const AGENTS = [
  new CodeReviewerAgent(config.agents.codeReviewer!),
  new BackendAuditorAgent(config.agents.backendAuditor!),
  new UiUxInspectorAgent(config.agents.uiuxInspector!),
  new QaTestingAgent(config.agents.qaTesting!),
  new DevOpsMonitorAgent(config.agents.devopsMonitor!),
  new SecurityAuditorAgent(config.agents.securityAuditor!),
];

// ============================================================================
// Orchestrator
// ============================================================================

/**
 * Run all audit agents and generate report
 */
async function runAudit(): Promise<AuditReport> {
  console.log('🔍 GSA Audit System - Starting comprehensive audit...\n');
  
  const startTime = Date.now();
  const agentResults: AuditAgentResult[] = [];
  const allFindings: AuditFinding[] = [];
  
  // Get git info
  const { commit, branch } = await getGitInfo();
  
  // Run each agent sequentially (can be parallelized if needed)
  for (const agent of AGENTS) {
    console.log(`▶ Running ${agent.name}...`);
    const agentStartTime = Date.now();
    
    try {
      const result = await agent.run();
      const duration = Date.now() - agentStartTime;
      
      // Override execution time with actual measured time
      result.executionTime = duration;
      
      agentResults.push(result);
      allFindings.push(...result.findings);
      
      const statusEmoji = result.status === 'success' ? '✅' : result.status === 'failed' ? '❌' : '⚠️';
      console.log(`  ${statusEmoji} ${result.stats.total} findings (${result.stats.critical} critical, ${result.stats.high} high) - ${(duration / 1000).toFixed(2)}s\n`);
    } catch (error) {
      console.error(`  ❌ Agent failed: ${error}\n`);
      agentResults.push({
        agentName: agent.name,
        status: 'failed',
        findings: [],
        executionTime: Date.now() - agentStartTime,
        error: error instanceof Error ? error.message : String(error),
        stats: { critical: 0, high: 0, medium: 0, low: 0, info: 0, total: 0 },
      });
    }
  }
  
  // Calculate overall metrics
  const executionTime = Date.now() - startTime;
  const severityCounts = countBySeverity(allFindings);
  const score = calculateScore(allFindings);
  const topIssues = sortBySeverity(allFindings).slice(0, 10);
  
  // Build report
  const report: AuditReport = {
    timestamp: new Date().toISOString(),
    commit,
    branch,
    score,
    agents: agentResults,
    summary: {
      totalFindings: allFindings.length,
      criticalCount: severityCounts.critical,
      highCount: severityCounts.high,
      mediumCount: severityCounts.medium,
      lowCount: severityCounts.low,
      infoCount: severityCounts.info,
      agentsRun: AGENTS.length,
      agentsFailed: agentResults.filter(r => r.status === 'failed').length,
      executionTime,
    },
    topIssues,
  };
  
  return report;
}

/**
 * Save audit report to disk
 */
async function saveReport(report: AuditReport): Promise<string> {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  const outputDir = resolveFromRoot(config.outputDir!);
  const reportDir = await createReportDirectory(outputDir, timestamp);
  
  // Save consolidated reports
  if (config.generateMarkdown) {
    const mdPath = join(reportDir, 'report.md');
    await generateMarkdownReport(report, mdPath);
    console.log(`📄 Markdown report: ${mdPath}`);
  }
  
  if (config.generateJson) {
    const jsonPath = join(reportDir, 'report.json');
    await generateJsonReport(report, jsonPath);
    console.log(`📊 JSON report: ${jsonPath}`);
  }
  
  // Save individual agent reports
  for (const agentResult of report.agents) {
    await saveAgentReport(agentResult, reportDir);
  }
  
  // Create "latest" symlink
  try {
    const outputDir = resolveFromRoot(config.outputDir!);
    const latestPath = join(outputDir, 'latest');
    await execAsync(`rm -f "${latestPath}" && ln -s "${timestamp}" "${latestPath}"`);
  } catch (error) {
    // Ignore symlink errors (Windows doesn't support symlinks well)
  }
  
  return reportDir;
}

/**
 * Get current git commit and branch
 */
async function getGitInfo(): Promise<{ commit?: string; branch?: string }> {
  try {
    const { stdout: commit } = await execAsync('git rev-parse --short HEAD');
    const { stdout: branch } = await execAsync('git rev-parse --abbrev-ref HEAD');
    
    return {
      commit: commit.trim(),
      branch: branch.trim(),
    };
  } catch (error) {
    return {};
  }
}

/**
 * Print summary to console
 */
function printSummary(report: AuditReport): void {
  console.log('\n╔════════════════════════════════════════════════════════════════╗');
  console.log('║                    Audit Summary                               ║');
  console.log('╚════════════════════════════════════════════════════════════════╝\n');
  
  // Score
  const scoreColor = report.score >= 80 ? '\x1b[32m' : report.score >= 60 ? '\x1b[33m' : '\x1b[31m';
  console.log(`Overall Score: ${scoreColor}${report.score}/100\x1b[0m`);
  console.log(`Execution Time: ${(report.summary.executionTime / 1000).toFixed(2)}s\n`);
  
  // Findings
  console.log('Findings by Severity:');
  console.log(`  🚨 Critical: ${report.summary.criticalCount}`);
  console.log(`  ⚠️  High:     ${report.summary.highCount}`);
  console.log(`  ⚡ Medium:   ${report.summary.mediumCount}`);
  console.log(`  ℹ️  Low:      ${report.summary.lowCount}`);
  console.log(`  📝 Info:     ${report.summary.infoCount}`);
  console.log(`  📊 Total:    ${report.summary.totalFindings}\n`);
  
  // Top issues
  if (report.topIssues.length > 0) {
    console.log('Top 5 Issues:');
    report.topIssues.slice(0, 5).forEach((finding, i) => {
      const severityEmoji = {
        critical: '🚨',
        high: '⚠️',
        medium: '⚡',
        low: 'ℹ️',
        info: '📝',
      }[finding.severity];
      console.log(`  ${i + 1}. ${severityEmoji} ${finding.problem}`);
    });
    console.log('');
  }
  
  // Agent status
  console.log('Agent Status:');
  report.agents.forEach(agent => {
    const statusEmoji = agent.status === 'success' ? '✅' : agent.status === 'failed' ? '❌' : '⚠️';
    console.log(`  ${statusEmoji} ${agent.agentName}: ${agent.stats.total} findings`);
  });
  
  console.log('\n');
}

/**
 * Run specific agent by name
 */
async function runSpecificAgent(agentName: string): Promise<void> {
  const agent = AGENTS.find(a => a.name === agentName);
  
  if (!agent) {
    console.error(`❌ Agent not found: ${agentName}`);
    console.error('Available agents:', AGENTS.map(a => a.name).join(', '));
    process.exit(1);
  }
  
  console.log(`🔍 Running ${agent.name}...\n`);
  
  const result = await agent.run();
  
  console.log(`\n✅ ${agent.name} completed`);
  console.log(`Findings: ${result.stats.total} (${result.stats.critical} critical, ${result.stats.high} high, ${result.stats.medium} medium)`);
  console.log(`Execution Time: ${(result.executionTime / 1000).toFixed(2)}s\n`);
  
  // Print top findings
  if (result.findings.length > 0) {
    console.log('Top Findings:');
    sortBySeverity(result.findings).slice(0, 5).forEach((finding, i) => {
      console.log(`\n${i + 1}. [${finding.severity.toUpperCase()}] ${finding.problem}`);
      console.log(`   Impact: ${finding.impact}`);
      console.log(`   Solution: ${finding.solution}`);
      console.log(`   Files: ${finding.files.join(', ')}`);
    });
  }
}

// ============================================================================
// CLI
// ============================================================================

async function main() {
  const args = process.argv.slice(2);
  
  // Run specific agent if provided
  if (args.length > 0) {
    const agentName = args[0];
    await runSpecificAgent(agentName);
    return;
  }
  
  // Run full audit
  try {
    const report = await runAudit();
    const reportDir = await saveReport(report);
    printSummary(report);
    
    console.log(`📁 Full report saved to: ${reportDir}\n`);
    
    // Exit with error code if critical issues found
    if (report.summary.criticalCount > 0) {
      console.log('⚠️  Critical issues found - review required!');
      process.exit(1);
    }
    
  } catch (error) {
    console.error('❌ Audit failed:', error);
    process.exit(1);
  }
}

// Export for programmatic use
export { runAudit, saveReport, printSummary };

// Run if executed directly
// @ts-ignore - Bun-specific check
if (typeof Bun !== 'undefined' && import.meta.path === (Bun as any).main) {
  main();
}
