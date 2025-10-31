import { resolve, dirname } from 'path';
import { existsSync } from 'fs';

/**
 * Resolve the project root directory from any location
 * Looks for package.json to identify root
 */
export function getProjectRoot(): string {
  // Start from this file's directory
  let currentDir = dirname(import.meta.url.replace('file://', ''));
  
  // Walk up until we find package.json
  while (currentDir !== '/') {
    if (existsSync(resolve(currentDir, 'package.json'))) {
      return currentDir;
    }
    currentDir = resolve(currentDir, '..');
  }
  
  // Fallback: assume we're in audit/ directory
  return resolve(dirname(import.meta.url.replace('file://', '')), '..');
}

/**
 * Resolve a path relative to project root
 */
export function resolveFromRoot(...paths: string[]): string {
  return resolve(getProjectRoot(), ...paths);
}
