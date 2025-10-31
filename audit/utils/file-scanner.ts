import { readdir, stat, readFile } from 'fs/promises';
import { join, extname } from 'path';
import { resolveFromRoot } from './project-root';

/**
 * Recursively scan directory for files matching pattern
 * 
 * @param dir - Directory path relative to project root (e.g., 'server', 'client/src')
 * @param options - Scan options
 */
export async function scanDirectory(
  dir: string,
  options: {
    extensions?: string[];
    exclude?: string[];
    maxDepth?: number;
    fromRoot?: boolean; // If true, resolve dir from project root
  } = {}
): Promise<string[]> {
  const { extensions = [], exclude = [], maxDepth = 10, fromRoot = true } = options;
  const files: string[] = [];
  
  // Resolve directory from project root if requested
  const startDir = fromRoot ? resolveFromRoot(dir) : dir;
  
  async function scan(currentDir: string, depth: number): Promise<void> {
    if (depth > maxDepth) return;
    
    const entries = await readdir(currentDir, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = join(currentDir, entry.name);
      
      // Check exclusions
      if (exclude.some(pattern => fullPath.includes(pattern))) {
        continue;
      }
      
      if (entry.isDirectory()) {
        await scan(fullPath, depth + 1);
      } else if (entry.isFile()) {
        const ext = extname(entry.name);
        if (extensions.length === 0 || extensions.includes(ext)) {
          files.push(fullPath);
        }
      }
    }
  }
  
  await scan(startDir, 0);
  return files;
}

/**
 * Count lines in a file
 */
export async function countLines(filePath: string): Promise<number> {
  const content = await readFile(filePath, 'utf-8');
  return content.split('\n').length;
}

/**
 * Check if file contains pattern
 */
export async function fileContains(filePath: string, pattern: string | RegExp): Promise<boolean> {
  const content = await readFile(filePath, 'utf-8');
  if (typeof pattern === 'string') {
    return content.includes(pattern);
  }
  return pattern.test(content);
}

/**
 * Get file statistics
 */
export async function getFileStats(filePath: string) {
  const stats = await stat(filePath);
  const content = await readFile(filePath, 'utf-8');
  const lines = content.split('\n');
  
  return {
    size: stats.size,
    lines: lines.length,
    emptyLines: lines.filter(l => l.trim() === '').length,
    modified: stats.mtime,
  };
}
