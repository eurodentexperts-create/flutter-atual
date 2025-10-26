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
- **PDF Generation**: Uses `jspdf` for budgets and `pdfkit` for invoices, with a 4-column header layout and company logo display.

### Technical Implementations
- **Backend**: Node.js with Express.js.
- **Database ORM**: Drizzle ORM for type-safe database interactions.
- **Authentication**: JWT-based authentication with access and refresh tokens, supporting role-based access control (Administrator, Technician, Manager).
- **File Storage**: Cloudinary integration for image uploads.
- **API**: RESTful endpoints with error handling.
- **Data Layer Architecture**: Service-based architecture with 11 domain services utilizing a `BaseService` pattern.
- **Pagination**: Client-side pagination for major listing pages.
- **File Downloads**: Web-native downloads for PDFs, Excel files, and backups.
- **Performance Optimization**: Listing endpoints exclude heavy blob columns.
- **SAF-T Export**: Implemented SAF-T (Standard Audit File for Tax) XML export for Portuguese tax compliance.
- **ATCUD Support**: Implemented support for 4 separate ATCUD validation codes for different document types.
- **Camera Access**: Uses HTML5 file input for mobile camera access.
- **Geolocation**: Uses standard browser `navigator.geolocation` API.
- **In-App Debug Logging**: Comprehensive logging system with in-memory storage, terminal-style UI, search, filtering, and export capabilities.
- **Regression Testing**: Comprehensive test suite using Vitest to prevent critical bugs, specifically data preservation during partial updates, covering `BaseService.sanitizeUpdate()` and all services with update methods.
- **Security Hardening** (Oct 25, 2025): Comprehensive security measures implemented:
  - **Rate Limiting**: IP-based (100 req/15min API-wide) and auth-specific (5 attempts/15min on login) using `express-rate-limit`
  - **Brute-Force Protection**: Dual-layer account lockout system (5 failed attempts = 30 min lockout) with automatic cleanup
  - **Input Validation**: Zod validation on all user management endpoints (create/update/profile/password) prevents data injection
  - **Refresh Token Rotation**: Tokens auto-rotate on each refresh, reducing replay window from 30 days to ~15 minutes
  - **Payload Limits**: Reduced from 50MB to 10MB to prevent DoS attacks
  - **Log Sanitization**: Automatic redaction of sensitive fields (passwords, tokens, secrets) in all API logs
  - **Security Headers**: Helmet.js provides XSS, clickjacking, and MIME-sniffing protection
  - **Environment-Based CORS**: HTTP localhost only in dev, HTTPS-only in production
  - **Proxy Trust**: Configured for accurate IP detection behind load balancers/proxies

### Feature Specifications
- **Database Schema**: Includes Users, Clients, Service Orders, Budgets (with image uploads), Financial Records, Payment Requests, Audit Logs, and Refresh Tokens.
- **Authentication**: Role-based access control and JWT-based session management.
- **File Upload System**: Cloudinary integration for multiple image uploads per budget, with validation and compression.
- **Data Flow**: Client requests processed by Express.js, authenticated, business logic applied, database operations handled by Drizzle ORM.
- **Invoice Workflow**: Includes draft functionality, proper numbering, and observations field.
- **Internationalization**: Comprehensive translation for analytics dashboard metrics.
- **Mobile Application (Flutter)**:
    - **Architecture**: Flutter app → Express.js API (HTTPS) → Turso Database (LibSQL).
    - **Authentication**: JWT-based with secure token storage.
    - **API Integration**: All endpoints accessed via ApiService with automatic token refresh and retry logic.
    - **API Response Parsing**: Centralized `ApiService.extractList()` helper handles multiple response formats.
    - **Error Handling**: User-friendly error messages and null-safety validation.
    - **Security**: Lazy initialization of FlutterSecureStorage, explicit null checks, and auto-refresh token only on authenticated requests.
    - **Build System**: GitHub Actions for automated APK compilation.
    - **Navigation**: Modular bottom navigation with 5 tabs mirroring web structure.
    - **Calendar**: Uses `table_calendar` package for scheduling.
    - **Notifications**: Uses `fluttertoast` for consistent toast notifications.
    - **Key Modules**: Complete parity for Service Orders, Budgets, Clients, and Scheduling modules (list, create, detail, edit, PDF generation with vehicle damage grid and images), Client Details, and Settings with role-based access.
    - **Scheduling Parity** (Oct 25, 2025): Achieved 100% feature and UX parity between Web and Flutter:
        - Full i18n support (PT/DE/ES) with 50+ translated strings
        - Calendar displays technician names with period-based color coding (green=morning, orange=afternoon, blue=full_day)
        - "+N" overflow indicator for days with more than 3 schedules
        - Inline confirm/cancel actions on schedule cards
        - Dynamic locale support for calendar month/day names
        - Identical form fields, validation, and error handling
    - **Clients Screen Parity** (Oct 25, 2025): Achieved 100% feature parity between Web and Flutter:
        - Search functionality with real-time filtering by name and location
        - Client-side pagination (20 items/page) with proper boundary handling
        - Full i18n support (PT/DE/ES) with 17 client-specific translation keys
        - Modern card-based UI replacing basic ListTiles
        - TextEditingController for search synchronization (prevents UI/state desync)
        - Pull-to-refresh, loading states, and contextual empty states
        - Complete CRUD operations with inline edit/delete actions
    - **Financial Module Parity** (Oct 25, 2025): Completed Flutter financial management with full feature parity:
        - **Payment Management**: Tab-based view (Pending/Confirmed/Overdue), advanced search/filter, pagination with boundary validation
        - **Invoice Management**: Complete CRUD operations with draft/issued/paid/cancelled status workflow
        - Full i18n support (PT/DE/ES) with 50+ invoice-specific translation keys
        - Binary file handling: PDF downloads and SAF-T XML exports with proper persistence to device documents directory
        - Critical bug fixes: Corrected API endpoints (POST /api/invoices/{id}/update), implemented real binary download handlers
        - Financial module now has complete parity with web version across Payment Requests and Invoices screens
    - **Reports Module** (Oct 26, 2025): Complete reporting and analytics system with full web parity and mobile-optimized navigation:
        - **Architecture**: 3 specialized screens (Analytics Dashboard, Detailed Reports, Audit Trail) with role-based access control
        - **Data Models**: ReportSummary, TechnicianPerformance, AuditLog, AuditLogPage with type-safe JSON parsing
        - **Analytics Dashboard**: Period selector (Week/Month/Quarter/Year), 8 KPI cards with icons and gradients, 3 interactive charts (fl_chart: Line/Pie/Bar), PDF export, compact header design
        - **Detailed Reports**: Floating auto-hide AppBar (gains ~100px when scrolling), icon-only filter trigger (AppBar), horizontal TabBar navigation, compact summary cards, color-coded status badges, client-side pagination (20 items/page), Excel export
        - **Audit Trail** (Admin only): Timeline visualization with gradient connectors, 4 stats cards with gradients, advanced filters, server-side pagination with filtered totals, JSON prettification, color-coded action badges (CREATE/UPDATE/DELETE/LOGIN)
        - **ReportsService**: Dedicated API service for /api/reports/summary, /api/reports/technicians, /api/audit-logs endpoints with proper error handling
        - **Navigation Integration**: Hybrid approach balancing usability and space optimization
        - **Main Navigation**: Drawer-based hamburger menu (Analytics, Detailed Reports, Audit Trail) with admin-only gating and active item highlighting
        - **Sub-Navigation**: Horizontal TabBar (Services, Financials, Clients) for quick switching with visual feedback
        - **Filter System**: Single filter icon in AppBar opens BottomSheet with all advanced filters (date, technician, client, type, status, value range) and Limpar/Aplicar actions
        - **Export Capabilities**: PDF generation (Analytics), Excel export (Detailed Reports) with proper formatting and device storage
        - **Token Rotation**: ApiService correctly saves both accessToken and refreshToken on refresh to support backend token rotation security
        - **Backend Integration**: New /api/reports/summary endpoint with period-based aggregation and role-based financial visibility
        - Full i18n support (PT/DE/ES) with 90+ translation keys covering all report elements
        - **UI/UX Enhancements**: Compact headers (48px), circular icon backgrounds, semantic color coding (green=success, blue=info, red=error, orange=warning, purple=auth), improved shadows and contrast
        - **Space Optimization**: Strategic UI compacting freed ~245px static + ~100px dynamic vertical space:
          - Initial compact design (headers, cards, padding): ~130px
          - Main menu Drawer (removed TabBar): +84px
          - Filter icon-only trigger (removed ExpansionTile card): +60px
          - Compact summary cards (reduced padding/fonts): +25px
          - Sub-navigation TabBar (restored for usability): -54px
          - **Dynamic gain**: Floating AppBar with auto-hide on scroll (NestedScrollView + SliverAppBar): +100px when scrolling up, reappe ars smoothly on scroll down
        - Critical fixes: Token rotation support, endpoint alignment (/api/audit-logs), pagination with filtered API totals, Excel export compatibility (excel 2.1.0)
    - **Flutter UX Improvements** (Oct 26, 2025): Implemented 5 critical UX improvements across 22 Flutter screens to achieve 5-star UX quality:
        - **Improvement 1 - add_budget_screen Accessibility**: Increased font sizes (11→13px, 12→14px, 13→14px), enlarged all IconButtons to 24px icons + 12dp padding, standardized ElevatedButton to 48dp minimum height, maintained Checkbox at 24x24dp - resolves critical mobile usability issues
        - **Improvement 2 - Touch Targets**: Standardized all interactive elements to ≥48x48dp across 7+ screens (invoices, budgets, clients, budget_details, scheduling, analytics_dashboard, home) - all IconButtons now use 24px icons + 12dp padding for accessibility compliance
        - **Improvement 3 - Skeleton Loading**: Verified SkeletonLoading implementation in 9+ screens (detailed_reports, service_orders, clients, budgets, audit_trail, invoices, payment_management, scheduling, financial_records) - legacy LoadingWidget completely removed, modern shimmer loading provides superior UX
        - **Improvement 4 - Reusable Components**: Confirmed proper implementation of 5 core components (SkeletonLoading with shimmer + 3 variants, StatusBadge with semantic colors, CustomCard with consistent elevation, EmptyState with icon+message+action, AppSpacing with 8dp grid system)
        - **Improvement 5 - AppSpacing Standardization**: Applied AppSpacing tokens across 10+ screens replacing raw spacing literals - service_order_details (36 usages), financial_records (26 usages), add_service_order, invoices, budgets, clients - maintains 12dp values outside 8dp grid (4/8/16/24/32/48) intentionally for non-standard spacing requirements

### System Design Choices
- **Deployment**: Replit Deployments with auto-scaling.
- **Database Strategy**: Turso (LibSQL) for production with global replication; local SQLite for development.
- **Platform**: Web application accessible via modern web browsers and Flutter mobile app (Android/iOS).

## External Dependencies

- **Database**: Turso (LibSQL)
- **Image CDN**: Cloudinary
- **UI Components**: shadcn/ui
- **Build Tools**: Vite, TypeScript, Tailwind CSS
- **Deployment Platform**: Replit Deployments
- **Security Libraries**: express-rate-limit (v8.1.0), helmet (v8.1.0)