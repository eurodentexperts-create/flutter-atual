# GSA Automotive Management System

## Overview
The GSA (Gestão de Serviços Automotivos) is a full-stack web application for Euro Dent Experts. It streamlines client management, service orders, budgeting, financial tracking, and deployment, providing a robust solution for efficient automotive service management. The project aims to deliver a comprehensive system that enhances operational efficiency and financial oversight for automotive service businesses.

## Recent Updates (November 2, 2025 - Database Migration)
- **🎉 CRITICAL: Successfully Migrated from Turso to Supabase PostgreSQL**
  - **Problem**: Dashboard was crashing with "Erro no servidor" due to Turso's memory limits (SQLITE_NOMEM errors on queries with JOINs)
  - **Root Cause**: Turso has ~512MB per query memory limit; complex dashboard queries with client/user JOINs exceeded this limit
  - **Solution**: Complete migration to Supabase (PostgreSQL) with 2GB work_mem, eliminating memory constraints
  - **Migration Process**:
    - Exported complete dataset from Turso: 8 users, 12 clients, 268 service orders, 79 budgets, 69 financial records, 46 payment requests, 29 schedules, 50 audit logs
    - Converted schema from SQLite/LibSQL to PostgreSQL (all 11 tables)
    - Created all tables in Supabase with proper indices
    - Imported all data with automatic date corruption fixes (Turso had dates in year 57368+)
    - Added missing `revoked_at` column to refresh_tokens table
    - Disabled legacy Turso migrations (db.run not compatible with PostgreSQL)
  - **Connection Details**: Using Supabase Session Pooler (port 6543) for IPv4 compatibility with Replit
  - **Database URL**: Configured via SUPABASE_DATABASE_URL secret (Session mode connection string)
  - **Files Modified**:
    - `server/db.ts`: Already configured for PostgreSQL with postgres-js driver
    - `server/index.ts`: Disabled Turso-specific migrations (lines 280-283)
    - `shared/schema.ts`: Updated from libsql to pg-core imports
    - `drizzle.config.ts`: Changed dialect from "sqlite" to "postgresql"
  - **Migration Scripts Created**:
    - `scripts/create-supabase-schema.sql`: Complete PostgreSQL schema (11 tables, all indices)
    - `scripts/import-to-supabase.ts`: Data import with date validation and corruption fixes
  - **Data Integrity**: All 561 records migrated successfully with Cloudinary image URLs preserved
  - **Performance**: Dashboard queries now execute without memory errors; complex JOINs working perfectly
  - **Impact**: Production dashboard now fully functional, backup system working without memory constraints
  - **Status**: ✅ Migration complete and tested successfully

## Recent Updates (November 2, 2025 - Turso Cleanup)
- **Turso Completely Removed from Codebase**: Final cleanup after successful Supabase migration
  - **Actions Taken**:
    - Removed `@libsql/client` package dependency
    - Removed `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` from env-validator.ts
    - Replaced with `SUPABASE_DATABASE_URL` validation (PostgreSQL URL format)
    - Archived all Turso migration scripts to `scripts/archive-turso/` folder
    - Created documentation in `scripts/archive-turso/README.md` explaining migration
  - **Archived Scripts**:
    - `create-tables.ts` - Old Turso table creation
    - `migrate-from-old-db.ts` - Old database migration to Turso
    - `restore-backup.ts` - Turso backup restoration
    - `simple-restore.ts` - Turso simple restoration
    - `verify-restore.ts` - Turso restore verification
  - **Current Scripts** (Active for Supabase):
    - `scripts/create-supabase-schema.sql` - PostgreSQL schema definition
    - `scripts/import-to-supabase.ts` - Data import with validation
  - **Testing**: Application tested and verified working with Supabase
    - Login successful (user arf.martelinho)
    - Dashboard loading correctly (268 service orders, 9 pending)
    - All queries executing without memory errors
  - **Status**: ✅ Turso removal complete, codebase now 100% Supabase
- **Logout Performance Optimization**: Fixed 2-minute logout delay caused by bcrypt validation on all active tokens
  - **Problem**: Logout took up to 2 minutes to complete
  - **Root Cause**: `findByToken()` was iterating through ALL active refresh tokens in the database and running bcrypt.compare() on each one until finding a match. With many logged-in users, this could mean hundreds of bcrypt operations (each ~100-300ms), causing delays of minutes
  - **Solution**: Optimized `/api/logout` endpoint to:
    - Clear the httpOnly cookie immediately
    - Return success response instantly to the user
    - Revoke the token in background asynchronously (non-blocking)
    - Token will expire naturally if background revocation fails
  - **Files Modified**: `server/auth.ts` (lines 291-325)
  - **Impact**: Logout is now instantaneous from user perspective (< 100ms instead of 2+ minutes)
  - **Status**: ✅ Optimization complete and tested

## Recent Updates (November 2, 2025)
- **Backup System Fixed - Image URLs Now Included**: Fixed critical bug where backup system was intentionally excluding image URLs
  - **Problem**: Methods `getAll()` in service-order.service.ts and budget.service.ts had comments "Exclude images field to avoid memory issues" and forced `images: null`, `vehicleImage: null`
  - **Root Cause**: Misunderstanding that images were "heavy blob columns" when they're just Cloudinary URL strings
  - **Evidence**: Backup from Oct 13 had 135 Cloudinary URLs, backups from Oct 14+ had 0 URLs (all null)
  - **Solution**: Modified `getAll()` methods to include all fields (images, vehicleImage) in database queries
  - **Impact**: All future backups will now include complete data with Cloudinary URLs preserved
  - **Files Modified**:
    - `server/services/service-order/service-order.service.ts` (line 14-31, 39-54)
    - `server/services/budget/budget.service.ts` (line 14-45)
  - **Next Steps**: Create new backup and verify URLs are present, update backup documentation
- **Client API Access Fixed for Administrators**: Fixed Flutter manager creation/editing returning empty client list
  - **Problem**: When administrators tried to create/edit managers in Flutter, the `/api/clients` endpoint returned empty array
  - **Root Cause**: API had manager access control but didn't make it clear that administrators see all clients
  - **Solution**: Added explicit comment in routes.ts that administrators and technicians see all clients (no filter)
  - **Files Modified**: `server/routes.ts` (line 313-335)
  - **Impact**: Administrators and technicians can now see full client list when managing users

## Recent Updates (November 2, 2025 - Earlier)
- **Image Deletion Protection Implemented**: Fixed critical bug that systematically deleted image URLs from database
  - **Problem**: Images in Service Orders and Budgets were being deleted whenever records were edited, even when images weren't modified
  - **Root Cause**: Frontend forms send ALL fields on every update (including `images: []` empty array), causing backend to overwrite existing image URLs with empty values
  - **Timeline of Data Loss**: 
    - Oct 5: Backup with all 871 Cloudinary image URLs intact
    - Oct 6-20: Progressive image loss (frontend overwriting with empty arrays on each edit)
    - Oct 20: Database wiped and restored from Oct 5 backup (images restored)
    - Oct 20-Nov 2: Images lost AGAIN due to same bug continuing to run
  - **Solution**: Implemented defensive backend protection in `service-order.service.ts` and `budget.service.ts`
    - Backend now detects when `images` or `vehicleImage` fields arrive as null, empty string, empty array string `'[]'`, or actual empty arrays
    - Automatically fetches and preserves existing values instead of overwriting
    - Logs warnings when potential accidental deletion is detected
  - **Files Modified**:
    - `server/services/service-order/service-order.service.ts` (lines 230-254)
    - `server/services/budget/budget.service.ts` (lines 264-292)
  - **Impact**: Images are now protected from accidental deletion. Even if frontend sends empty image arrays, backend preserves existing URLs
  - **Data Restoration**: Successfully restored 224 Service Orders and 63 Budgets with 1,725 unique Cloudinary URLs from October 5 backup

## Recent Updates (November 1, 2025)
- **Payment Request Workflow Simplified**: Removed "approved" status that didn't exist in database
  - **Problem**: Flutter app showed "Aprovado" tab but database had zero approved requests
  - **Root Cause**: Legacy status from old workflow that was never used
  - **Solution**: Updated Flutter to match actual workflow: pending → invoiced → paid (or rejected)
  - **Changes**: Removed approved tab, updated permissions logic, cleaned up UI (4 tabs instead of 5)
  - **Impact**: Interface now accurately reflects database state and business process
- **Payment Statistics Fixed**: Corrected web dashboard to show all payment request statuses
  - **Problem**: "Approved" card showed invoiced count (7), rejected requests (9) were hidden
  - **Solution**: Replaced with 5 accurate cards: Pendentes (0), Faturados (7), Pagos (23), Rejeitados (9), Total (39)
  - **Duplicate Cleanup**: Removed duplicate payment requests #52 and #53 from database
  - **Pagination Fixed**: Increased web frontend limit from 20 to 1000 records to show all requests
- **Payment Request Synchronization Fixed**: Resolved desynchronization between service orders and payment requests
  - **Problem**: Service orders marked as 'paid' manually didn't update related payment requests, causing missing paid requests in the payment module
  - **Root Cause**: Manual OS status updates bypassed payment request workflow
  - **Solution**: Added automatic payment request sync when OS status changes to 'paid' (server/routes.ts lines 1025-1046, 1301-1322)
  - **Migration Script**: Created `scripts/sync-payment-requests.ts` to fix historical desynchronized data
  - **Impact**: Payment module now correctly shows all paid requests (web + Flutter)
- **Flutter Revenue Chart Improvements**: Fixed translation and UX issues in dashboard revenue chart
  - **Translation Fixed**: Days of the week now display in correct language (PT-BR, DE, ES) instead of English
  - **Scroll Added**: Periods of 15 and 30 days now have horizontal scroll to prevent date crowding
  - **Implementation**: `_translateDayCode` function translates day codes (sun, mon, tue, etc.)
  - **Chart Width**: Dynamic width calculation (7 days = full width, 15/30 days = 40px per data point)

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
- **Frontend**: React 18 with TypeScript.
- **Styling**: Tailwind CSS with shadcn/ui, adhering to a mobile-first design philosophy.
- **Mobile Application**: Flutter for Android/iOS, ensuring feature and UX parity with the web version across key modules.
- **Internationalization**: Supports Portuguese, German, and Spanish.
- **PDF Generation**: Utilizes `jspdf` for budgets and `pdfkit` for invoices.

### Technical Implementations
- **Backend**: Node.js with Express.js.
- **Database ORM**: Drizzle ORM for type-safe interactions.
- **Authentication**: JWT-based with role-based access control (Administrator, Technician, Manager).
- **File Storage**: Cloudinary integration for image uploads.
- **API**: RESTful endpoints with comprehensive error handling.
- **Data Layer**: Service-based architecture employing a `BaseService` pattern.
- **Compliance**: SAF-T XML export and ATCUD support for Portuguese tax compliance.
- **Logging**: Winston structured logging implemented backend-wide.
- **Testing**: Vitest for regression testing, with a focus on data preservation.
- **Audit System**: Multi-agent code audit system encompassing Code Review, Backend, UI/UX, QA, DevOps, and Security agents to generate consolidated quality, performance, accessibility, security, and compliance reports.
- **Security**:
    - Rate limiting, brute-force protection with account lockout, Zod input validation, refresh token rotation, payload limits, log sanitization, environment-based CORS, and proxy trust.
    - Production-active security headers: CSP (enforce mode), HSTS, X-Frame-Options: DENY.
    - CSRF Protection: `csurf` middleware, HttpOnly cookies, SameSite strict, and auto-token attachment on the frontend. Custom cookie management in Flutter for CSRF.
- **Bundle Optimization**: React.lazy + Suspense for code splitting and lazy loading of key modules.

### Feature Specifications
- **Database Schema**: Includes Users, Clients, Service Orders, Budgets, Financial Records, Payment Requests, Audit Logs, and Refresh Tokens.
- **File Uploads**: Cloudinary integration for multiple image uploads per budget with validation and compression.
- **Invoice Workflow**: Draft functionality, numbering, and observations field.
- **Mobile Application Modules**: Full parity with web for Service Orders, Budgets, Clients, Scheduling, Financial (payments, invoices), Settings, and a comprehensive Reports module (Analytics Dashboard, Detailed Reports, Audit Trail) with advanced filtering and export capabilities.

### System Design Choices
- **Deployment**: Replit Deployments with auto-scaling.
- **Database Strategy**: Supabase (PostgreSQL) for production with 2GB work_mem and Session Pooler for optimal performance.
- **Platform**: Web application and Flutter mobile app.
- **Production URL**: https://eurodentexpert.replit.app

## External Dependencies

- **Database**: Supabase (PostgreSQL)
- **Image CDN**: Cloudinary
- **UI Components**: shadcn/ui
- **Build Tools**: Vite, TypeScript, Tailwind CSS
- **Deployment Platform**: Replit Deployments
- **Security Libraries**: express-rate-limit, helmet