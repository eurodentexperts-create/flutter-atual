import { readFile } from 'fs/promises';
import { relative } from 'path';
import {
  AuditAgent,
  AuditAgentResult,
  AuditFinding,
  AuditSeverity,
  UiUxInspectorConfig,
  DEFAULT_CONFIG,
} from '@shared/audit';
import { scanDirectory } from '../utils/file-scanner';

/**
 * UI/UX Inspector Audit Agent
 * 
 * Analyzes interface design, accessibility, and user experience including:
 * - WCAG AA compliance (contrast ratios in CSS/Tailwind classes)
 * - Touch target sizes (buttons should be >=44px)
 * - Missing loading states
 * - Missing empty states
 * - Inconsistent spacing (hardcoded margins)
 * - Missing dark mode support (dark: variants)
 * - i18n coverage (hardcoded strings vs t() usage)
 * - Missing alt text on images
 * - Form accessibility (labels, ARIA attributes)
 * - Responsive design issues
 */
export class UiUxInspectorAgent implements AuditAgent {
  readonly name = 'uiux-inspector';
  readonly description = 'Analyzes interface design, accessibility, and user experience';
  
  private config: {
    contrastRatio: number;
    touchTargetMin: number;
    i18nCoverageMin: number;
    checkDarkMode: boolean;
  };
  
  constructor(config?: UiUxInspectorConfig) {
    const defaults = DEFAULT_CONFIG.agents.uiuxInspector!;
    this.config = {
      contrastRatio: config?.contrastRatio ?? defaults.contrastRatio!,
      touchTargetMin: config?.touchTargetMin ?? defaults.touchTargetMin!,
      i18nCoverageMin: config?.i18nCoverageMin ?? defaults.i18nCoverageMin!,
      checkDarkMode: config?.checkDarkMode ?? defaults.checkDarkMode!,
    };
  }
  
  async run(): Promise<AuditAgentResult> {
    const startTime = Date.now();
    const findings: AuditFinding[] = [];
    
    try {
      console.log('[UiUxInspector] Starting UI/UX audit...');
      
      // Scan for UI files
      const webFiles = await this.scanWebFiles();
      const flutterFiles = await this.scanFlutterFiles();
      const allFiles = [...webFiles, ...flutterFiles];
      
      console.log(`[UiUxInspector] Analyzing ${allFiles.length} files (${webFiles.length} web, ${flutterFiles.length} Flutter)`);
      
      // Run all checks
      for (const file of allFiles) {
        findings.push(...await this.checkI18nCoverage(file));
        findings.push(...await this.checkImageAltText(file));
        findings.push(...await this.checkLoadingStates(file));
        findings.push(...await this.checkEmptyStates(file));
        findings.push(...await this.checkFormAccessibility(file));
        findings.push(...await this.checkContrastIssues(file));
        findings.push(...await this.checkTouchTargets(file));
        findings.push(...await this.checkHardcodedSpacing(file));
        
        if (this.config.checkDarkMode) {
          findings.push(...await this.checkDarkModeSupport(file));
        }
      }
      
      // Cross-file checks
      findings.push(...await this.checkResponsiveDesign(webFiles));
      
      // Calculate statistics
      const stats = {
        critical: findings.filter(f => f.severity === 'critical').length,
        high: findings.filter(f => f.severity === 'high').length,
        medium: findings.filter(f => f.severity === 'medium').length,
        low: findings.filter(f => f.severity === 'low').length,
        info: findings.filter(f => f.severity === 'info').length,
        total: findings.length,
      };
      
      console.log(`[UiUxInspector] Found ${stats.total} issues (critical: ${stats.critical}, high: ${stats.high}, medium: ${stats.medium})`);
      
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
      console.error('[UiUxInspector] Error:', error);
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
   * Scan for web UI files (TypeScript/TSX)
   */
  private async scanWebFiles(): Promise<string[]> {
    try {
      return await scanDirectory('client/src', {
        extensions: ['.tsx'],
        exclude: [
          'node_modules',
          '__tests__',
          '.test.tsx',
          'vite.config.ts',
        ],
      });
    } catch (error) {
      console.warn('[UiUxInspector] Error scanning web files:', error);
      return [];
    }
  }
  
  /**
   * Scan for Flutter UI files (Dart)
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
          'models',
          'services',
          'providers',
          'utils',
        ],
      });
    } catch (error) {
      console.warn('[UiUxInspector] Error scanning Flutter files:', error);
      return [];
    }
  }
  
  /**
   * Check for hardcoded text strings (i18n coverage)
   */
  private async checkI18nCoverage(file: string): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const content = await readFile(file, 'utf-8');
      const relPath = relative('.', file);
      const isDart = file.endsWith('.dart');
      
      // Skip test files and type definitions
      if (relPath.includes('__tests__') || relPath.includes('.test.')) {
        return findings;
      }
      
      const hardcodedStrings: string[] = [];
      
      if (isDart) {
        // Flutter: Look for Text widgets with hardcoded strings
        const textWidgetPattern = /Text\(\s*['"]([^'"]{3,})['"]/g;
        let match;
        while ((match = textWidgetPattern.exec(content)) !== null) {
          const text = match[1];
          // Ignore single words, variables, and common UI text
          if (!text.includes('$') && !['OK', 'Cancel', 'Yes', 'No'].includes(text)) {
            hardcodedStrings.push(text);
          }
        }
      } else {
        // React/TSX: Look for hardcoded text in JSX and strings
        // Pattern 1: JSX text content (but not t() calls)
        const jsxTextPattern = />([^<>{}\n]{10,})</g;
        let match;
        while ((match = jsxTextPattern.exec(content)) !== null) {
          const text = match[1].trim();
          if (text && !text.startsWith('{') && text.length > 3) {
            hardcodedStrings.push(text);
          }
        }
        
        // Pattern 2: String literals in common UI properties (title, placeholder, label)
        const propPatterns = [
          /(?:title|placeholder|label|alt|aria-label)=['"]([^'"]{5,})['"]/g,
        ];
        
        for (const pattern of propPatterns) {
          let propMatch;
          while ((propMatch = pattern.exec(content)) !== null) {
            const text = propMatch[1];
            // Check if it's not using t() or other i18n functions
            if (!content.includes(`t("${text}")`) && !content.includes(`t('${text}')`)) {
              hardcodedStrings.push(text);
            }
          }
        }
        
        // Check if file uses i18n at all
        const hasI18nImport = content.includes('useTranslation') || content.includes('i18n');
        const hasT = content.includes('const { t }') || content.includes('t(');
        
        // If component has hardcoded strings but no i18n usage
        if (hardcodedStrings.length >= 5 && !hasT) {
          findings.push({
            severity: 'medium',
            problem: `${hardcodedStrings.length} hardcoded text strings found in ${relPath}`,
            impact: 'Poor internationalization. Users in DE/ES/other locales see untranslated text, limiting product accessibility and market reach.',
            solution: isDart 
              ? `Use Flutter's localization: Text(AppLocalizations.of(context)!.keyName) or use easy_localization package`
              : `Import useTranslation and replace hardcoded strings with t() calls:\n\nconst { t } = useTranslation();\n<div>{t('dashboard.title')}</div>`,
            files: [relPath],
            category: 'accessibility',
            metadata: {
              missingTranslations: hardcodedStrings.length,
              examples: hardcodedStrings.slice(0, 3),
            },
            suggestedCode: isDart
              ? `import 'package:flutter_gen/gen_l10n/app_localizations.dart';\n\nText(AppLocalizations.of(context)!.dashboardTitle)`
              : `import { useTranslation } from 'react-i18next';\n\nfunction Component() {\n  const { t } = useTranslation();\n  return <h1>{t('dashboard.title')}</h1>;\n}`,
          });
        } else if (hardcodedStrings.length >= 10 && hasT) {
          // Has i18n but still many hardcoded strings
          findings.push({
            severity: 'low',
            problem: `${hardcodedStrings.length} potentially untranslated strings in ${relPath}`,
            impact: 'Incomplete i18n coverage. Some UI elements may not be translated for international users.',
            solution: 'Review hardcoded strings and migrate to i18n keys. Run i18n coverage analysis.',
            files: [relPath],
            category: 'accessibility',
            metadata: {
              potentiallyMissing: hardcodedStrings.length,
              examples: hardcodedStrings.slice(0, 3),
            },
          });
        }
      }
      
    } catch (error) {
      // Skip files that can't be read
    }
    
    return findings;
  }
  
  /**
   * Check for images without alt text
   */
  private async checkImageAltText(file: string): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const content = await readFile(file, 'utf-8');
      const relPath = relative('.', file);
      const isDart = file.endsWith('.dart');
      
      if (isDart) {
        // Flutter: Check Image widgets
        const imagePattern = /Image\.(asset|network|file|memory)\([^)]+\)/g;
        const semanticsPattern = /Semantics\(/g;
        
        const imageMatches = content.match(imagePattern) || [];
        const semanticsMatches = content.match(semanticsPattern) || [];
        
        // If there are images but no Semantics wrappers
        if (imageMatches.length > 0 && semanticsMatches.length === 0) {
          findings.push({
            severity: 'high',
            problem: `${imageMatches.length} Image widget${imageMatches.length > 1 ? 's' : ''} without Semantics in ${relPath}`,
            impact: 'Critical accessibility issue. Screen readers cannot describe images to visually impaired users, violating WCAG 2.1 Level A.',
            solution: 'Wrap Image widgets with Semantics widget providing label:\n\nSemantics(\n  label: "Description of image",\n  child: Image.asset(...)\n)',
            files: [relPath],
            category: 'accessibility',
            metadata: {
              imagesWithoutAlt: imageMatches.length,
            },
            references: ['https://www.w3.org/WAI/WCAG21/Understanding/non-text-content.html'],
            suggestedCode: `Semantics(\n  label: 'User profile photo',\n  child: Image.network(user.photoUrl),\n)`,
          });
        }
      } else {
        // React/TSX: Check <img> tags
        const imgPattern = /<img[^>]*>/g;
        const imgMatches = content.match(imgPattern) || [];
        const imagesWithoutAlt: string[] = [];
        
        for (const imgTag of imgMatches) {
          // Check if alt attribute exists
          if (!imgTag.includes('alt=')) {
            imagesWithoutAlt.push(imgTag);
          } else if (imgTag.includes('alt=""') || imgTag.includes("alt=''")) {
            // Empty alt is only OK for decorative images
            imagesWithoutAlt.push(imgTag);
          }
        }
        
        if (imagesWithoutAlt.length > 0) {
          const severity: AuditSeverity = imagesWithoutAlt.length > 3 ? 'high' : 'medium';
          
          findings.push({
            severity,
            problem: `${imagesWithoutAlt.length} image${imagesWithoutAlt.length > 1 ? 's' : ''} missing alt text in ${relPath}`,
            impact: 'Critical accessibility violation. Screen readers cannot describe images, making content inaccessible to visually impaired users. Violates WCAG 2.1 Level A (1.1.1 Non-text Content).',
            solution: 'Add descriptive alt text to all images:\n\n<img src="..." alt="Clear description of image content" />\n\nUse alt="" only for purely decorative images.',
            files: [relPath],
            category: 'accessibility',
            metadata: {
              imagesWithoutAlt: imagesWithoutAlt.length,
              examples: imagesWithoutAlt.slice(0, 2),
            },
            references: ['https://www.w3.org/WAI/WCAG21/Understanding/non-text-content.html'],
            suggestedCode: `<img src={user.avatar} alt="Profile photo of {user.name}" />`,
          });
        }
      }
      
    } catch (error) {
      // Skip files that can't be read
    }
    
    return findings;
  }
  
  /**
   * Check for missing loading states
   */
  private async checkLoadingStates(file: string): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const content = await readFile(file, 'utf-8');
      const relPath = relative('.', file);
      const isDart = file.endsWith('.dart');
      
      // Skip if not a page/screen component
      if (!relPath.includes('pages') && !relPath.includes('screens')) {
        return findings;
      }
      
      if (isDart) {
        // Flutter: Check for FutureBuilder/StreamBuilder without loading states
        const futureBuilderPattern = /FutureBuilder[^{]*{/g;
        const loadingIndicatorPattern = /CircularProgressIndicator|LinearProgressIndicator/g;
        
        const hasFutureBuilder = futureBuilderPattern.test(content);
        const hasLoadingIndicator = loadingIndicatorPattern.test(content);
        
        if (hasFutureBuilder && !hasLoadingIndicator) {
          findings.push({
            severity: 'medium',
            problem: `FutureBuilder without loading indicator in ${relPath}`,
            impact: 'Poor UX. Users see blank screen or stale data while waiting, no feedback on loading state.',
            solution: 'Add loading indicator in FutureBuilder:\n\nif (snapshot.connectionState == ConnectionState.waiting) {\n  return Center(child: CircularProgressIndicator());\n}',
            files: [relPath],
            category: 'user-experience',
            suggestedCode: `FutureBuilder(\n  future: fetchData(),\n  builder: (context, snapshot) {\n    if (snapshot.connectionState == ConnectionState.waiting) {\n      return Center(child: CircularProgressIndicator());\n    }\n    if (snapshot.hasError) {\n      return Text('Error: \${snapshot.error}');\n    }\n    return DataWidget(snapshot.data);\n  },\n)`,
          });
        }
      } else {
        // React/TSX: Check for useQuery/data fetching without loading states
        const hasUseQuery = content.includes('useQuery');
        const hasMutation = content.includes('useMutation');
        const hasIsLoading = content.includes('isLoading') || content.includes('isPending');
        const hasSkeletonOrSpinner = content.includes('Skeleton') || content.includes('Spinner') || content.includes('Loading');
        
        if ((hasUseQuery || hasMutation) && hasIsLoading && !hasSkeletonOrSpinner) {
          findings.push({
            severity: 'medium',
            problem: `Query/mutation without loading UI in ${relPath}`,
            impact: 'Poor UX. Users see blank screen or outdated data during loading. No visual feedback.',
            solution: 'Add loading skeleton or spinner:\n\nif (isLoading) return <Skeleton />;\nif (isPending) return <div>Loading...</div>;',
            files: [relPath],
            category: 'user-experience',
            suggestedCode: `const { data, isLoading } = useQuery({ queryKey: ['/api/data'] });\n\nif (isLoading) {\n  return <SkeletonCard />;\n}\n\nreturn <DataDisplay data={data} />;`,
          });
        }
      }
      
    } catch (error) {
      // Skip files that can't be read
    }
    
    return findings;
  }
  
  /**
   * Check for missing empty states
   */
  private async checkEmptyStates(file: string): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const content = await readFile(file, 'utf-8');
      const relPath = relative('.', file);
      const isDart = file.endsWith('.dart');
      
      // Skip if not a page/screen component
      if (!relPath.includes('pages') && !relPath.includes('screens')) {
        return findings;
      }
      
      if (isDart) {
        // Flutter: Check for ListView without empty state
        const hasListView = /ListView\.builder|ListView\.separated|ListView\(/g.test(content);
        const hasEmptyCheck = /\.isEmpty|\.length\s*==\s*0/g.test(content);
        
        if (hasListView && !hasEmptyCheck) {
          findings.push({
            severity: 'low',
            problem: `ListView without empty state check in ${relPath}`,
            impact: 'Poor UX. Users see blank screen when list is empty instead of helpful message.',
            solution: 'Add empty state check:\n\nif (items.isEmpty) {\n  return Center(\n    child: Column(\n      children: [\n        Icon(Icons.inbox, size: 64),\n        Text("No items yet"),\n      ],\n    ),\n  );\n}',
            files: [relPath],
            category: 'user-experience',
            suggestedCode: `if (items.isEmpty) {\n  return EmptyStateWidget(\n    icon: Icons.inbox,\n    message: 'No items to display',\n    action: 'Add your first item',\n  );\n}\nreturn ListView.builder(...);`,
          });
        }
      } else {
        // React/TSX: Check for .map() without empty state
        const hasMapRendering = /\{.*\.map\(.*=>/g.test(content);
        const hasEmptyCheck = /\.length\s*===?\s*0|!.*\.length/g.test(content);
        const hasEmptyState = content.includes('EmptyState') || content.includes('no data') || content.includes('No data');
        
        if (hasMapRendering && !hasEmptyCheck && !hasEmptyState) {
          findings.push({
            severity: 'low',
            problem: `List rendering without empty state in ${relPath}`,
            impact: 'Poor UX. Users see blank area when no data, unclear if loading failed or truly empty.',
            solution: 'Add empty state:\n\n{items.length === 0 ? (\n  <EmptyState message="No items found" />\n) : (\n  items.map(...)\n)}',
            files: [relPath],
            category: 'user-experience',
            suggestedCode: `{data?.length === 0 ? (\n  <EmptyState \n    icon={<Inbox />}\n    title="No items yet"\n    description="Get started by adding your first item"\n    action={<Button>Add Item</Button>}\n  />\n) : (\n  data?.map(item => <ItemCard key={item.id} {...item} />)\n)}`,
          });
        }
      }
      
    } catch (error) {
      // Skip files that can't be read
    }
    
    return findings;
  }
  
  /**
   * Check for form accessibility issues
   */
  private async checkFormAccessibility(file: string): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const content = await readFile(file, 'utf-8');
      const relPath = relative('.', file);
      const isDart = file.endsWith('.dart');
      
      if (isDart) {
        // Flutter: Check TextField without labels or hints
        const textFieldPattern = /TextField\([^)]*\)/g;
        const textFieldMatches = content.match(textFieldPattern) || [];
        let missingLabels = 0;
        
        for (const field of textFieldMatches) {
          if (!field.includes('labelText') && !field.includes('hintText')) {
            missingLabels++;
          }
        }
        
        if (missingLabels > 0) {
          findings.push({
            severity: 'high',
            problem: `${missingLabels} TextField${missingLabels > 1 ? 's' : ''} without labels in ${relPath}`,
            impact: 'Critical accessibility issue. Screen readers cannot announce input purpose. Violates WCAG 2.1 Level A (1.3.1, 4.1.2).',
            solution: 'Add labelText or hintText to all TextFields:\n\nTextField(\n  decoration: InputDecoration(\n    labelText: "Email address",\n    hintText: "Enter your email"\n  ),\n)',
            files: [relPath],
            category: 'accessibility',
            metadata: { missingLabels },
            references: ['https://www.w3.org/WAI/WCAG21/Understanding/labels-or-instructions.html'],
          });
        }
      } else {
        // React/TSX: Check for inputs without labels
        const inputPattern = /<input[^>]*>/g;
        const inputMatches = content.match(inputPattern) || [];
        let inputsWithoutLabels = 0;
        let inputsWithoutAriaLabel = 0;
        
        for (const input of inputMatches) {
          const hasId = /id=['"][^'"]+['"]/.test(input);
          const hasAriaLabel = /aria-label=['"]/.test(input);
          const hasAriaLabelledBy = /aria-labelledby=['"]/.test(input);
          
          if (!hasAriaLabel && !hasAriaLabelledBy) {
            inputsWithoutAriaLabel++;
          }
          
          // Check if there's a <label> with matching htmlFor
          if (hasId) {
            const idMatch = input.match(/id=['"]([^'"]+)['"]/);
            if (idMatch) {
              const labelPattern = new RegExp(`<label[^>]*htmlFor=['"]${idMatch[1]}['"]`);
              if (!labelPattern.test(content)) {
                inputsWithoutLabels++;
              }
            }
          }
        }
        
        if (inputsWithoutLabels > 0 || inputsWithoutAriaLabel > 0) {
          const severity: AuditSeverity = inputsWithoutLabels > 2 ? 'high' : 'medium';
          
          findings.push({
            severity,
            problem: `Form inputs missing proper labels in ${relPath}`,
            impact: 'Critical accessibility violation. Screen readers cannot identify input purpose. Violates WCAG 2.1 Level A (1.3.1, 4.1.2, 3.3.2).',
            solution: 'Add proper labels to all inputs:\n\n1. Use <label htmlFor="inputId">Label</label>\n2. Or use aria-label="Label text"\n3. Or use FormField component which handles this automatically',
            files: [relPath],
            category: 'accessibility',
            metadata: {
              inputsWithoutLabels,
              inputsWithoutAriaLabel,
            },
            references: [
              'https://www.w3.org/WAI/WCAG21/Understanding/labels-or-instructions.html',
              'https://www.w3.org/WAI/WCAG21/Understanding/name-role-value.html',
            ],
            suggestedCode: `<div>\n  <label htmlFor="email">Email address</label>\n  <input id="email" type="email" name="email" />\n</div>\n\n// Or use shadcn Form components:\n<FormField\n  control={form.control}\n  name="email"\n  render={({ field }) => (\n    <FormItem>\n      <FormLabel>Email</FormLabel>\n      <FormControl>\n        <Input {...field} />\n      </FormControl>\n    </FormItem>\n  )}\n/>`,
          });
        }
      }
      
    } catch (error) {
      // Skip files that can't be read
    }
    
    return findings;
  }
  
  /**
   * Check for color contrast issues (WCAG AA compliance)
   */
  private async checkContrastIssues(file: string): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const content = await readFile(file, 'utf-8');
      const relPath = relative('.', file);
      
      // Skip Flutter files for now (harder to parse color combinations)
      if (file.endsWith('.dart')) {
        return findings;
      }
      
      // Check for known poor contrast Tailwind combinations
      const poorContrastPatterns = [
        {
          pattern: /text-gray-400(?![^<]*dark:)/g,
          problem: 'text-gray-400 on white/light backgrounds',
          ratio: '3.0:1',
          suggestion: 'text-gray-600 or text-gray-700 for AA compliance',
        },
        {
          pattern: /text-gray-300(?![^<]*dark:)/g,
          problem: 'text-gray-300 on white backgrounds',
          ratio: '2.0:1',
          suggestion: 'text-gray-700 or text-gray-800 for normal text',
        },
        {
          pattern: /text-yellow-400\s+bg-white|bg-white[^>]*text-yellow-400/g,
          problem: 'Yellow text on white background',
          ratio: '1.8:1',
          suggestion: 'text-yellow-600 or text-yellow-700',
        },
        {
          pattern: /text-blue-400\s+bg-white|bg-white[^>]*text-blue-400/g,
          problem: 'Light blue text on white',
          ratio: '2.9:1',
          suggestion: 'text-blue-600 or text-blue-700',
        },
      ];
      
      for (const check of poorContrastPatterns) {
        const matches = content.match(check.pattern);
        if (matches && matches.length > 0) {
          findings.push({
            severity: 'medium',
            problem: `Poor color contrast: ${check.problem} in ${relPath} (${check.ratio}, needs 4.5:1 for WCAG AA)`,
            impact: 'Fails WCAG AA accessibility standards. Text is hard to read for users with low vision or color blindness. Affects ~300 million people worldwide.',
            solution: `Use darker colors for better contrast: ${check.suggestion}. WCAG AA requires 4.5:1 for normal text, 3:1 for large text (18pt+).`,
            files: [relPath],
            category: 'accessibility',
            metadata: {
              occurrences: matches.length,
              contrastRatio: check.ratio,
              required: '4.5:1',
            },
            references: ['https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html'],
            suggestedCode: `// Bad: ${check.problem}\n<div className="${matches[0]}">\n\n// Good: ${check.suggestion}\n<div className="${check.suggestion}">`,
          });
        }
      }
      
    } catch (error) {
      // Skip files that can't be read
    }
    
    return findings;
  }
  
  /**
   * Check for touch target sizes (minimum 44x44px for WCAG)
   */
  private async checkTouchTargets(file: string): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const content = await readFile(file, 'utf-8');
      const relPath = relative('.', file);
      const isDart = file.endsWith('.dart');
      
      if (isDart) {
        // Flutter: Check for small IconButtons
        const smallIconButtonPattern = /IconButton\([^)]*iconSize:\s*(\d+)/g;
        let match;
        const smallButtons: number[] = [];
        
        while ((match = smallIconButtonPattern.exec(content)) !== null) {
          const size = parseInt(match[1]);
          if (size < this.config.touchTargetMin) {
            smallButtons.push(size);
          }
        }
        
        if (smallButtons.length > 0) {
          findings.push({
            severity: 'medium',
            problem: `${smallButtons.length} touch target${smallButtons.length > 1 ? 's' : ''} smaller than ${this.config.touchTargetMin}px in ${relPath}`,
            impact: `Fails WCAG 2.1 Level AAA (2.5.5). Small touch targets are hard to tap, especially for users with motor impairments or on mobile devices.`,
            solution: `Increase touch target size to at least ${this.config.touchTargetMin}x${this.config.touchTargetMin}px:\n\nIconButton(\n  iconSize: ${this.config.touchTargetMin},\n  padding: EdgeInsets.all(12),\n)`,
            files: [relPath],
            category: 'accessibility',
            metadata: {
              smallTargets: smallButtons.length,
              sizes: smallButtons,
              minimum: this.config.touchTargetMin,
            },
            references: ['https://www.w3.org/WAI/WCAG21/Understanding/target-size.html'],
          });
        }
      } else {
        // React/TSX: Check for small buttons with custom sizing
        const smallButtonPatterns = [
          /className="[^"]*\b(w-6|w-7|w-8|h-6|h-7|h-8|p-0|p-1)\b/g,
          /<button[^>]*style={{[^}]*(?:width|height):\s*['"]?(16|20|24|28|32)px/g,
        ];
        
        let totalSmallButtons = 0;
        for (const pattern of smallButtonPatterns) {
          const matches = content.match(pattern);
          if (matches) {
            totalSmallButtons += matches.length;
          }
        }
        
        if (totalSmallButtons > 2) {
          findings.push({
            severity: 'low',
            problem: `Potentially ${totalSmallButtons} small touch targets (<${this.config.touchTargetMin}px) in ${relPath}`,
            impact: `May fail WCAG 2.1 Level AAA (2.5.5). Small buttons are difficult to tap on mobile, especially for users with motor impairments.`,
            solution: `Ensure interactive elements are at least ${this.config.touchTargetMin}x${this.config.touchTargetMin}px. Use proper button sizing classes like 'h-10 w-10' or larger.`,
            files: [relPath],
            category: 'accessibility',
            metadata: {
              potentiallySmallTargets: totalSmallButtons,
              minimum: this.config.touchTargetMin,
            },
            references: ['https://www.w3.org/WAI/WCAG21/Understanding/target-size.html'],
            suggestedCode: `// Bad: Too small\n<button className="w-6 h-6">X</button>\n\n// Good: Minimum 44x44px\n<button className="w-11 h-11">X</button>\n// Or use proper Button component with default sizing`,
          });
        }
      }
      
    } catch (error) {
      // Skip files that can't be read
    }
    
    return findings;
  }
  
  /**
   * Check for hardcoded spacing values (inconsistent spacing)
   */
  private async checkHardcodedSpacing(file: string): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const content = await readFile(file, 'utf-8');
      const relPath = relative('.', file);
      
      // Skip Flutter and non-component files
      if (file.endsWith('.dart') || !relPath.includes('components')) {
        return findings;
      }
      
      // Check for hardcoded pixel values in margins/padding
      const hardcodedSpacingPattern = /(?:margin|padding):\s*['"]?(\d+)px/g;
      const matches = content.match(hardcodedSpacingPattern) || [];
      
      if (matches.length > 3) {
        findings.push({
          severity: 'low',
          problem: `${matches.length} hardcoded spacing values in ${relPath}`,
          impact: 'Inconsistent spacing across UI. Makes design system hard to maintain and creates visual inconsistency.',
          solution: 'Use Tailwind spacing utilities (p-4, m-6, gap-4) or CSS variables (--spacing-md). This ensures consistent spacing throughout the app.',
          files: [relPath],
          category: 'design-system',
          metadata: {
            hardcodedValues: matches.length,
            examples: matches.slice(0, 3),
          },
          suggestedCode: `// Bad: Hardcoded pixels\n<div style={{ margin: '16px', padding: '24px' }}>\n\n// Good: Use Tailwind spacing scale\n<div className="m-4 p-6">\n\n// Or: Use CSS variables\n<div style={{ margin: 'var(--spacing-4)' }}>`,
        });
      }
      
    } catch (error) {
      // Skip files that can't be read
    }
    
    return findings;
  }
  
  /**
   * Check for dark mode support
   */
  private async checkDarkModeSupport(file: string): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    try {
      const content = await readFile(file, 'utf-8');
      const relPath = relative('.', file);
      
      // Skip Flutter and non-component files
      if (file.endsWith('.dart') || !relPath.includes('components') && !relPath.includes('pages')) {
        return findings;
      }
      
      // Check for background/text color classes without dark mode variants
      const colorClasses = content.match(/className="[^"]*(?:bg-|text-)[^"]*"/g) || [];
      let missingDarkVariants = 0;
      
      for (const classString of colorClasses) {
        // Check if has background or text color but no dark: variant
        const hasBackground = /bg-(?!transparent)/.test(classString);
        const hasTextColor = /text-/.test(classString);
        const hasDarkVariant = /dark:/.test(classString);
        
        if ((hasBackground || hasTextColor) && !hasDarkVariant) {
          missingDarkVariants++;
        }
      }
      
      if (missingDarkVariants > 5) {
        findings.push({
          severity: 'low',
          problem: `${missingDarkVariants} color classes without dark mode variants in ${relPath}`,
          impact: 'Poor dark mode support. UI elements may have wrong colors in dark mode, harming readability and user experience.',
          solution: 'Add dark: variants to all background and text color classes:\n\nclassName="bg-white dark:bg-gray-900 text-black dark:text-white"',
          files: [relPath],
          category: 'user-experience',
          metadata: {
            missingDarkVariants,
          },
          suggestedCode: `// Bad: No dark mode support\n<div className="bg-white text-gray-900">\n\n// Good: Full dark mode support\n<div className="bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">`,
        });
      }
      
    } catch (error) {
      // Skip files that can't be read
    }
    
    return findings;
  }
  
  /**
   * Check for responsive design issues
   */
  private async checkResponsiveDesign(files: string[]): Promise<AuditFinding[]> {
    const findings: AuditFinding[] = [];
    
    for (const file of files) {
      try {
        const content = await readFile(file, 'utf-8');
        const relPath = relative('.', file);
        
        // Skip non-page files
        if (!relPath.includes('pages')) {
          continue;
        }
        
        // Check for fixed widths without responsive variants
        const fixedWidthPattern = /className="[^"]*w-\[\d+px\]/g;
        const fixedWidths = content.match(fixedWidthPattern) || [];
        
        // Check for lack of responsive classes (sm:, md:, lg:)
        const hasResponsiveClasses = /className="[^"]*(?:sm:|md:|lg:|xl:)/.test(content);
        const hasManyElements = (content.match(/className="/g) || []).length > 20;
        
        if (hasManyElements && !hasResponsiveClasses) {
          findings.push({
            severity: 'medium',
            problem: `Page lacks responsive design classes in ${relPath}`,
            impact: 'Poor mobile experience. Layout may break or be hard to use on different screen sizes.',
            solution: 'Add responsive Tailwind classes:\n\n- Use sm:, md:, lg: prefixes\n- Use grid-cols-1 md:grid-cols-2 lg:grid-cols-3\n- Use flex-col md:flex-row\n- Test on mobile, tablet, desktop',
            files: [relPath],
            category: 'responsive-design',
            suggestedCode: `// Bad: Not responsive\n<div className="grid grid-cols-4 gap-4">\n\n// Good: Responsive grid\n<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">`,
          });
        }
        
        if (fixedWidths.length > 3) {
          findings.push({
            severity: 'low',
            problem: `${fixedWidths.length} fixed-width elements in ${relPath}`,
            impact: 'May cause horizontal scrolling or overflow on small screens.',
            solution: 'Use responsive width classes (w-full, max-w-7xl, etc.) instead of fixed pixel widths.',
            files: [relPath],
            category: 'responsive-design',
            metadata: {
              fixedWidths: fixedWidths.length,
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
