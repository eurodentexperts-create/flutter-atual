# GSA Automotive Management System

## Overview
The GSA (Gestão de Serviços Automotivos) is a comprehensive automotive service management system designed for Euro Dent Experts. It is a full-stack web application that streamlines client management, service orders, budgeting, financial tracking, and supports deployment. The system aims to provide a robust solution for managing automotive services efficiently.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
- **Frontend Framework**: React 18 with TypeScript.
- **Styling**: Tailwind CSS with shadcn/ui for components.
- **Responsiveness**: Mobile-first design approach.
- **Internationalization**: Supports multiple languages (Portuguese, German).
- **PDF Generation**: Uses `pdfkit` for invoices, supporting multi-language.
- **Invoice Layout**: 4-column header layout (LOGO - EMISSOR - RECEPTOR - QR CODE) with company logo display.
- **Mobile UI**: Enhanced splash screen, safe-area padding for bottom navigation, and `viewport-fit=cover` for proper safe-area support.

### Technical Implementations
- **Backend**: Node.js with Express.js.
- **Database ORM**: Drizzle ORM for type-safe database interactions.
- **Authentication**: Session-based with bcrypt for password hashing and role-based access control (Administrator, Technician, Manager).
- **File Storage**: Cloudinary integration for image uploads.
- **API**: RESTful endpoints with error handling.
- **Data Layer Architecture**: Service-based architecture with 10 domain services (User, Client, Budget, ServiceOrder, Schedule, PaymentRequest, FinancialRecord, Audit, Invoice, CompanySettings) utilizing a `BaseService` pattern for shared logging, DB access, and error handling. A `StorageFacade` provides backward compatibility.
- **Pagination**: Client-side pagination implemented for major listing pages (Services, Budgets, Clients) using a reusable `DataPagination` component and `usePagination` hook, optimized for current dataset sizes and compatible with filtering.
- **Mobile API Requests**: Uses CapacitorHttp plugin for native mobile API requests to ensure report data loads correctly on Android/iOS.
- **Mobile File Downloads (Android 13+ Compatible)**: Uses two-step approach: (1) Save to app cache (Directory.Cache - no permissions needed), (2) Use @capacitor/share plugin to let user choose where to save permanently. This approach is fully compatible with Android 13+ Scoped Storage restrictions.
- **Runtime Permissions**: Implemented runtime permission requests for Camera and Geolocation on Android/iOS using Capacitor plugins. Storage permissions removed as they're no longer needed with Share API approach.
- **Performance Optimization**: Listing endpoints exclude heavy blob columns (e.g., images) to prevent out-of-memory errors and improve query performance.
- **SAF-T Export**: Implemented SAF-T (Standard Audit File for Tax) XML export for Portuguese tax authority compliance, generating SAF-T PT v1.04_01 format.
- **ATCUD Support**: Implemented support for 4 separate ATCUD validation codes for different document types (Fatura, Fatura-Recibo, Nota de Crédito, Nota de Débito) with corresponding series.
- **Offline-First Architecture**: Complete offline functionality for mobile app (Android/iOS only - web platform disabled due to SQLite limitations) using Capacitor SQLite with automatic bidirectional synchronization when connectivity is restored. Local database stores Clients, Service Orders, and Budgets with proper JSON serialization for complex fields (images, workedParts, vehicleDamage). Features include: (1) Platform detection via isOfflineSupported flag, (2) Cache tables for server data download, (3) Sync queue pattern with exponential backoff capped at 16s - items NEVER discarded, retry indefinitely until success, (4) Last-Write-Wins conflict resolution, (5) Automatic retry mechanism with network monitoring, (6) Automatic recovery from encrypted database migrations - when upgrading from encrypted to non-encrypted builds, the system detects and cleanly migrates by deleting the old encrypted database and creating a fresh non-encrypted one. Sessions persist for 24 hours to support extended offline workflows. Sync status visible via badges and progress bars. Cached data preserves all server fields without corruption during merge operations. SQLite plugin version 7.0.2+ uses app-internal storage (no permissions needed). **TanStack Query mutations configured with `networkMode: 'always'` to execute immediately while offline** - eliminates previous 19-second delay caused by default 'online' mode waiting for network. **CapacitorHttp plugin used for all sync operations on mobile** to ensure proper session cookie handling (fetch() doesn't maintain sessions correctly on Capacitor). **Force refetch after offline mutations** ensures UI updates immediately when creating/editing/deleting data offline. **Robust schema migration system (v3)** with automatic integrity verification: detects and repairs corrupted schemas (e.g., NOT NULL constraints on nullable columns) using PRAGMA table_info inspection, automatically rebuilds tables when integrity checks fail, and ensures all cache operations use INSERT OR REPLACE to prevent UNIQUE constraint violations. Schema verification runs after every migration and at startup. Comprehensive debug logging and mobile log collection tools (debug-mobile-logs.sh) available for troubleshooting.
- **In-App Debug Logging**: Comprehensive logging system for mobile debugging without USB connection. LogCollector service intercepts all console.log/warn/error calls and stores last 1000 entries in memory with timestamps. Debug Logs page (accessible via Menu → Debug Logs) provides terminal-style UI with color-coded log levels, real-time auto-refresh, text search and level filtering, statistics dashboard, and Share API integration for exporting logs via WhatsApp/Email/etc. Enables remote debugging and troubleshooting of offline functionality and mobile-specific issues without requiring developer tools or USB debugging.

### Feature Specifications
- **Database Schema**: Includes Users, Clients, Service Orders, Budgets (with image uploads), Financial Records, Payment Requests, and Audit Logs.
- **Authentication**: Role-based access control, client access restrictions, manager read-only access with client filtering, secure session management.
- **File Upload System**: Cloudinary integration for multiple image uploads per budget, with validation and compression.
- **Data Flow**: Client requests are processed by the Express.js server, authenticated, business logic applied, database operations handled by Drizzle ORM, and responses returned. Image uploads go directly to Cloudinary, with URLs stored in the database.
- **Invoice Workflow**: Includes draft functionality, proper numbering considering all invoices, and an observations field for custom notes.
- **Internationalization**: Comprehensive translation for analytics dashboard metrics.

### System Design Choices
- **Deployment**: Replit Deployments with auto-scaling.
- **Database Strategy**: Turso (LibSQL) for production with global replication; local SQLite for development. Drizzle for migrations.
- **Mobile Support**: Utilizes Capacitor for Android and iOS builds, integrating native features like camera and geolocation.
- **Android Manifest**: Permissions are correctly declared before the `<application>` tag, including Android 13+ media permissions and `requestLegacyExternalStorage` for backward compatibility.

## External Dependencies

- **Database**: Turso (LibSQL)
- **Image CDN**: Cloudinary
- **UI Components**: shadcn/ui
- **Build Tools**: Vite, TypeScript, Tailwind CSS
- **Mobile Framework**: Capacitor (for Android and iOS builds)
- **Deployment Platform**: Replit Deployments