/**
 * Safely parse clientAccess field with fallback for malformed data
 * @param clientAccessString - JSON string containing client IDs
 * @returns Array of valid client IDs
 */
export function parseClientAccess(clientAccessString: string | null | undefined): number[] {
  if (!clientAccessString || clientAccessString === 'client_access') {
    return [];
  }
  
  try {
    const parsed = JSON.parse(clientAccessString);
    if (Array.isArray(parsed)) {
      // Filter and convert to valid numbers, removing malformed entries
      return parsed
        .map(item => typeof item === 'string' ? parseInt(item, 10) : item)
        .filter(item => typeof item === 'number' && !isNaN(item) && item > 0);
    }
    return [];
  } catch (error) {
    console.warn('Failed to parse clientAccess:', clientAccessString, error);
    return [];
  }
}
