import { and, gte, lte, eq, like, SQL, or, inArray, type Column } from "drizzle-orm";
import { log as logger } from "./logger";
import { parseClientAccess } from "./parse-client-access";
import type { User } from "@shared/schema";

/**
 * QueryBuilder - Utility class for building reusable database query filters and pagination
 * 
 * Eliminates code duplication across endpoints by providing a fluent interface for:
 * - Date range filters (from/to)
 * - Enum/value filters (status, type, etc.)
 * - Search filters (LIKE/ILIKE)
 * - Pagination (limit/offset)
 * - Relation filters (foreign keys)
 * - Role-based access control
 * 
 * @example
 * ```typescript
 * const qb = new QueryBuilder()
 *   .addDateFilter(serviceOrders.createdAt, req.query.from, req.query.to)
 *   .addEnumFilter(serviceOrders.status, req.query.status)
 *   .addPagination(req.query.page, req.query.limit);
 * 
 * const result = qb.build();
 * const orders = await db.select()
 *   .from(serviceOrders)
 *   .where(result.where)
 *   .limit(result.limit)
 *   .offset(result.offset);
 * ```
 */
export class QueryBuilder {
  private filters: SQL[] = [];
  private limitValue: number = 999999; // Default: no limit (frontend paginates)
  private offsetValue: number = 0;

  /**
   * Add a date range filter
   * @param column - The Drizzle column to filter
   * @param from - Start date (ISO string or Date)
   * @param to - End date (ISO string or Date)
   * @returns this for method chaining
   */
  addDateFilter(column: Column, from?: string | Date, to?: string | Date): this {
    if (from || to) {
      const dateFilters: SQL[] = [];
      
      if (from) {
        const fromDate = typeof from === 'string' ? new Date(from) : from;
        if (!isNaN(fromDate.getTime())) {
          dateFilters.push(gte(column, fromDate));
          logger.debug('[QueryBuilder] Date filter added (from)', { from: fromDate.toISOString() });
        }
      }
      
      if (to) {
        const toDate = typeof to === 'string' ? new Date(to) : to;
        if (!isNaN(toDate.getTime())) {
          // Add one day to include the entire 'to' date
          const toDateEndOfDay = new Date(toDate);
          toDateEndOfDay.setHours(23, 59, 59, 999);
          dateFilters.push(lte(column, toDateEndOfDay));
          logger.debug('[QueryBuilder] Date filter added (to)', { to: toDateEndOfDay.toISOString() });
        }
      }
      
      if (dateFilters.length > 0) {
        this.filters.push(...dateFilters);
      }
    }
    return this;
  }

  /**
   * Add an enum/value filter (exact match)
   * @param column - The Drizzle column to filter
   * @param value - The value to match
   * @returns this for method chaining
   */
  addEnumFilter(column: Column, value?: string | number): this {
    if (value !== undefined && value !== null && value !== '') {
      this.filters.push(eq(column, value));
      logger.debug('[QueryBuilder] Enum filter added', { value });
    }
    return this;
  }

  /**
   * Add a relation filter (foreign key match)
   * @param column - The Drizzle column to filter
   * @param id - The ID to match
   * @returns this for method chaining
   */
  addRelationFilter(column: Column, id?: string | number): this {
    if (id !== undefined && id !== null && id !== '') {
      const numericId = typeof id === 'string' ? parseInt(id, 10) : id;
      if (!isNaN(numericId)) {
        this.filters.push(eq(column, numericId));
        logger.debug('[QueryBuilder] Relation filter added', { id: numericId });
      }
    }
    return this;
  }

  /**
   * Add a search filter (LIKE pattern matching)
   * Supports both single column and multiple columns search
   * @param columns - Single column or array of columns to search
   * @param search - Search term
   * @returns this for method chaining
   */
  addSearchFilter(columns: Column | Column[], search?: string): this {
    if (search && search.trim() !== '') {
      const searchTerm = `%${search.trim()}%`;
      
      if (Array.isArray(columns)) {
        // Multiple column search - use OR condition
        const searchConditions = columns.map(col => like(col, searchTerm));
        this.filters.push(or(...searchConditions)!);
        logger.debug('[QueryBuilder] Multi-column search filter added', { search: search.trim(), columnCount: columns.length });
      } else {
        // Single column search
        this.filters.push(like(columns, searchTerm));
        logger.debug('[QueryBuilder] Search filter added', { search: search.trim() });
      }
    }
    return this;
  }

  /**
   * Add a custom SQL filter
   * Useful for complex conditions like IN arrays or custom logic
   * @param filter - SQL filter condition
   * @returns this for method chaining
   */
  addCustomFilter(filter: SQL): this {
    this.filters.push(filter);
    logger.debug('[QueryBuilder] Custom filter added');
    return this;
  }

  /**
   * Add pagination settings
   * @param page - Page number (1-indexed), defaults to 1
   * @param limit - Items per page, defaults to null (no limit), max 1000
   * @returns this for method chaining
   */
  addPagination(page?: string | number, limit?: string | number): this {
    // Parse and validate limit (max 1000 for safety)
    const limitNum = typeof limit === 'string' ? parseInt(limit, 10) : limit;
    
    // If no limit is provided, return all items (frontend will paginate)
    if (!limitNum || isNaN(limitNum) || limitNum <= 0) {
      this.limitValue = 999999; // Effectively no limit
      this.offsetValue = 0;
      logger.debug('[QueryBuilder] No pagination (return all items)');
      return this;
    }
    
    const validLimit = Math.min(limitNum, 1000);
    
    // Parse and validate page
    const pageNum = typeof page === 'string' ? parseInt(page, 10) : page;
    const validPage = pageNum && !isNaN(pageNum) && pageNum > 0 ? pageNum : 1;

    this.limitValue = validLimit;
    this.offsetValue = (validPage - 1) * validLimit;

    logger.debug('[QueryBuilder] Pagination added', { page: validPage, limit: validLimit, offset: this.offsetValue });
    return this;
  }

  /**
   * Build and return the query configuration
   * @returns Object with where conditions, limit, and offset
   */
  build(): { where: SQL | undefined; limit: number; offset: number } {
    const where = this.filters.length > 0 ? and(...this.filters) : undefined;
    
    logger.debug('[QueryBuilder] Query built', { 
      filterCount: this.filters.length, 
      limit: this.limitValue, 
      offset: this.offsetValue 
    });

    return {
      where,
      limit: this.limitValue,
      offset: this.offsetValue,
    };
  }

  /**
   * Get only the where conditions without pagination
   * Useful when you need just the filters
   * @returns SQL where conditions or undefined
   */
  getWhereConditions(): SQL | undefined {
    return this.filters.length > 0 ? and(...this.filters) : undefined;
  }

  /**
   * Get only the pagination values
   * @returns Object with limit and offset
   */
  getPagination(): { limit: number; offset: number } {
    return {
      limit: this.limitValue,
      offset: this.offsetValue,
    };
  }
}

/**
 * HELPER FUNCTIONS - Eliminates code duplication across endpoints
 */

/**
 * Apply manager client access control to a QueryBuilder
 * Adds filter to restrict results to only clients the manager has access to
 * Returns null if manager has no client access (caller should return empty array)
 * 
 * @param qb - QueryBuilder instance
 * @param clientIdColumn - The clientId column to filter on
 * @param user - The authenticated user
 * @returns The allowed client IDs array, or null if no access
 * 
 * @example
 * ```typescript
 * const qb = new QueryBuilder();
 * const allowedClientIds = applyManagerClientAccess(qb, serviceOrders.clientId, req.user);
 * if (allowedClientIds === null) return res.json([]);
 * ```
 */
export function applyManagerClientAccess(
  qb: QueryBuilder,
  clientIdColumn: Column,
  user: User
): number[] | null {
  if (user.role !== 'manager') {
    return [];
  }

  let allowedClientIds: number[] = [];
  try {
    if (user.clientAccess && user.clientAccess !== 'client_access') {
      allowedClientIds = parseClientAccess(user.clientAccess);
    }
  } catch (error) {
    logger.warn('Error parsing clientAccess for manager', { 
      error: error instanceof Error ? error.message : String(error) 
    });
  }

  if (allowedClientIds.length > 0) {
    qb.addCustomFilter(inArray(clientIdColumn, allowedClientIds));
    logger.debug('Manager client access applied', { allowedClientIds });
    return allowedClientIds;
  }

  // No access
  return null;
}

/**
 * Apply standard filters (status, clientId, date range) to a QueryBuilder
 * 
 * @param qb - QueryBuilder instance
 * @param columns - Object mapping filter names to column objects
 * @param query - Request query parameters
 * 
 * @example
 * ```typescript
 * const qb = new QueryBuilder();
 * applyStandardFilters(qb, {
 *   status: serviceOrders.status,
 *   clientId: serviceOrders.clientId,
 *   date: serviceOrders.date
 * }, req.query);
 * ```
 */
export function applyStandardFilters(
  qb: QueryBuilder,
  columns: {
    status?: Column;
    clientId?: Column;
    date?: Column;
    technicianId?: Column;
    userId?: Column;
  },
  query: Record<string, any>
): void {
  // Status filter
  if (columns.status && query.status) {
    qb.addEnumFilter(columns.status, query.status as string);
  }

  // Client ID filter
  if (columns.clientId && query.clientId) {
    qb.addRelationFilter(columns.clientId, query.clientId as string);
  }

  // Technician ID filter
  if (columns.technicianId && query.technicianId) {
    qb.addRelationFilter(columns.technicianId, query.technicianId as string);
  }

  // User ID filter
  if (columns.userId && query.userId) {
    qb.addRelationFilter(columns.userId, query.userId as string);
  }

  // Date range filter
  if (columns.date && (query.from || query.to)) {
    qb.addDateFilter(columns.date, query.from as string, query.to as string);
  }
}

/**
 * Apply role-based access control to a QueryBuilder
 * Handles technician, manager, and administrator access patterns
 * Returns false if the user has no access (caller should return empty array)
 * 
 * @param qb - QueryBuilder instance
 * @param columns - Object mapping role filter columns
 * @param user - The authenticated user
 * @param query - Request query parameters (for admin filters)
 * @returns true if user has access, false if no access (return empty array)
 * 
 * @example
 * ```typescript
 * const qb = new QueryBuilder();
 * const hasAccess = applyRoleBasedAccess(qb, {
 *   technicianId: serviceOrders.technicianId,
 *   clientId: serviceOrders.clientId
 * }, req.user, req.query);
 * if (!hasAccess) return res.json([]);
 * ```
 */
export function applyRoleBasedAccess(
  qb: QueryBuilder,
  columns: {
    technicianId?: Column;
    clientId?: Column;
  },
  user: User,
  query: Record<string, any>
): boolean {
  if (user.role === 'technician' && columns.technicianId) {
    // Technicians can only see their own records
    qb.addRelationFilter(columns.technicianId, user.id);
    logger.debug('Technician access applied', { technicianId: user.id });
    return true;
  }

  if (user.role === 'manager' && columns.clientId) {
    // Managers can only see records from their allowed clients
    const allowedClientIds = applyManagerClientAccess(qb, columns.clientId, user);
    if (allowedClientIds === null) {
      return false; // No access
    }
    return true;
  }

  // Administrators have full access, optionally filtered by query params
  if (user.role === 'administrator') {
    if (query.technicianId && columns.technicianId) {
      qb.addRelationFilter(columns.technicianId, query.technicianId as string);
    }
    return true;
  }

  return true;
}

/**
 * Build a complete paginated query with filters applied
 * High-level helper function that combines filter building and pagination
 * 
 * @param columns - Column mappings for filters
 * @param user - The authenticated user (for role-based access)
 * @param query - Request query parameters
 * @returns QueryBuilder build result with where, limit, offset
 * 
 * @example
 * ```typescript
 * const { where, limit, offset, hasAccess } = buildPaginatedQuery({
 *   status: serviceOrders.status,
 *   clientId: serviceOrders.clientId,
 *   date: serviceOrders.date,
 *   technicianId: serviceOrders.technicianId
 * }, req.user, req.query);
 * 
 * if (!hasAccess) return res.json([]);
 * 
 * const results = await db.select()
 *   .from(serviceOrders)
 *   .where(where)
 *   .limit(limit)
 *   .offset(offset);
 * ```
 */
export function buildPaginatedQuery(
  columns: {
    status?: Column;
    clientId?: Column;
    date?: Column;
    technicianId?: Column;
    userId?: Column;
  },
  user: User,
  query: Record<string, any>
): { where: SQL | undefined; limit: number; offset: number; hasAccess: boolean } {
  const qb = new QueryBuilder();

  // Apply standard filters (status, clientId, date range, etc.)
  applyStandardFilters(qb, columns, query);

  // Apply role-based access control
  const hasAccess = applyRoleBasedAccess(qb, columns, user, query);

  // Apply pagination
  qb.addPagination(query.page as string, query.limit as string);

  // Build and return
  const result = qb.build();
  return {
    ...result,
    hasAccess,
  };
}

/**
 * Build filters based on allowed fields
 * Creates a QueryBuilder with only the specified allowed filters
 * 
 * @param query - Request query parameters
 * @param allowedFields - Array of allowed filter field names
 * @param columnMap - Mapping of field names to Drizzle columns
 * @returns QueryBuilder instance with filters applied
 * 
 * @example
 * ```typescript
 * const qb = buildFilters(req.query, ['status', 'clientId', 'date'], {
 *   status: serviceOrders.status,
 *   clientId: serviceOrders.clientId,
 *   date: serviceOrders.date
 * });
 * const { where } = qb.build();
 * ```
 */
export function buildFilters(
  query: Record<string, any>,
  allowedFields: string[],
  columnMap: Record<string, Column>
): QueryBuilder {
  const qb = new QueryBuilder();

  allowedFields.forEach(field => {
    const column = columnMap[field];
    if (!column) return;

    switch (field) {
      case 'status':
      case 'type':
      case 'category':
        if (query[field]) {
          qb.addEnumFilter(column, query[field] as string);
        }
        break;

      case 'clientId':
      case 'technicianId':
      case 'userId':
        if (query[field]) {
          qb.addRelationFilter(column, query[field] as string);
        }
        break;

      case 'date':
      case 'createdAt':
      case 'requestDate':
        if (query.from || query.to) {
          qb.addDateFilter(column, query.from as string, query.to as string);
        }
        break;

      case 'search':
        if (query.search && columnMap.searchColumns) {
          const searchCols = Array.isArray(columnMap.searchColumns) 
            ? columnMap.searchColumns 
            : [columnMap.searchColumns];
          qb.addSearchFilter(searchCols, query.search as string);
        }
        break;
    }
  });

  return qb;
}
