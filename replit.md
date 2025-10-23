# GSA Automotive Management System

## Overview
The GSA (Gestão de Serviços Automotivos) is a comprehensive automotive service management system designed for Euro Dent Experts. It is a full-stack web application that streamlines client management, service orders, budgeting, financial tracking, and supports deployment. The system aims to provide a robust solution for managing automotive services efficiently.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
- **Frontend Framework**: React 18 with TypeScript.
- **Styling**: Tailwind CSS with shadcn/ui for components.
- **Responsiveness**: Mobile-first design approach (responsive web design).
- **Internationalization**: Supports multiple languages (Portuguese, German).
- **PDF Generation**: Uses `jspdf` for budgets and `pdfkit` for invoices, supporting multi-language.
- **Invoice Layout**: 4-column header layout (LOGO - EMISSOR - RECEPTOR - QR CODE) with company logo display.

### Technical Implementations
- **Backend**: Node.js with Express.js.
- **Database ORM**: Drizzle ORM for type-safe database interactions.
- **Authentication**: JWT-based authentication with access tokens (15 min expiry) and refresh tokens (30 day expiry). Features include:
  - Secure token generation using JWT_SECRET environment variable
  - Refresh tokens hashed with bcrypt before database storage for security
  - Automatic token refresh every 10 minutes via frontend hook
  - Network-tolerant: doesn't logout on transient network errors
  - Auto-cleanup of expired tokens (runs hourly)
  - Logout from all devices support
  - Role-based access control (Administrator, Technician, Manager)
- **File Storage**: Cloudinary integration for image uploads.
- **API**: RESTful endpoints with error handling and retry resilience (3 attempts with exponential backoff for read operations).
- **Data Layer Architecture**: Service-based architecture with 11 domain services (User, Client, Budget, ServiceOrder, Schedule, PaymentRequest, FinancialRecord, Audit, Invoice, CompanySettings, RefreshToken) utilizing a `BaseService` pattern for shared logging, DB access, and error handling. A `StorageFacade` provides backward compatibility.
- **Pagination**: Client-side pagination implemented for major listing pages (Services, Budgets, Clients) using a reusable `DataPagination` component and `usePagination` hook, optimized for current dataset sizes and compatible with filtering.
- **File Downloads**: Web-native file downloads using `window.URL.createObjectURL()` and programmatic `<a>` element clicks for PDFs, Excel files, and backups.
- **Performance Optimization**: Listing endpoints exclude heavy blob columns (e.g., images) to prevent out-of-memory errors and improve query performance.
- **SAF-T Export**: Implemented SAF-T (Standard Audit File for Tax) XML export for Portuguese tax authority compliance, generating SAF-T PT v1.04_01 format.
- **ATCUD Support**: Implemented support for 4 separate ATCUD validation codes for different document types (Fatura, Fatura-Recibo, Nota de Crédito, Nota de Débito) with corresponding series.
- **Camera Access**: Uses HTML5 file input with `capture="environment"` attribute for mobile camera access via web browser.
- **Geolocation**: Uses standard browser `navigator.geolocation` API for location tracking.
- **In-App Debug Logging**: Comprehensive logging system for debugging. LogCollector service intercepts all console.log/warn/error calls and stores last 1000 entries in memory with timestamps. Debug Logs page (accessible via Menu → Debug Logs) provides terminal-style UI with color-coded log levels, real-time auto-refresh, text search and level filtering, statistics dashboard, and clipboard integration for exporting logs. Enables debugging and troubleshooting without requiring developer tools.

### Feature Specifications
- **Database Schema**: Includes Users, Clients, Service Orders, Budgets (with image uploads), Financial Records, Payment Requests, Audit Logs, and Refresh Tokens (hashed).
- **Authentication**: Role-based access control, client access restrictions, manager read-only access with client filtering, JWT-based session management with automatic token refresh.
- **File Upload System**: Cloudinary integration for multiple image uploads per budget, with validation and compression.
- **Data Flow**: Client requests are processed by the Express.js server, authenticated, business logic applied, database operations handled by Drizzle ORM, and responses returned. Image uploads go directly to Cloudinary, with URLs stored in the database.
- **Invoice Workflow**: Includes draft functionality, proper numbering considering all invoices, and an observations field for custom notes.
- **Internationalization**: Comprehensive translation for analytics dashboard metrics.

### System Design Choices
- **Deployment**: Replit Deployments with auto-scaling.
- **Database Strategy**: Turso (LibSQL) for production with global replication; local SQLite for development. Drizzle for migrations.
- **Platform**: Web application accessible via modern web browsers (Chrome, Firefox, Safari, Edge) + Flutter mobile app (Android/iOS).

### Mobile Application (Flutter)
- **Architecture**: Flutter app → Express.js API (HTTPS) → Turso Database (LibSQL). No direct database connection from mobile.
- **Authentication**: JWT-based with secure token storage using FlutterSecureStorage with encrypted shared preferences on Android.
- **API Integration**: All endpoints accessed via ApiService with automatic token refresh and retry logic.
- **Error Handling**: User-friendly error messages in Portuguese with proper null-safety validation.
- **Security**: 
  - Lazy initialization of FlutterSecureStorage to prevent crashes
  - Explicit null checks before type casts to prevent runtime errors
  - Auto-refresh token only on authenticated requests (prevents false errors on login failures)
  - Token validation before storage with clear error messages
- **Build System**: GitHub Actions for automated APK compilation on push to main branch.
- **Package Name**: com.eurodent.gsa (Euro Dent Experts GSA Automotive).
- **Navigation**: Modular bottom navigation with 5 tabs (Home, Produção, Financeiro, Relatórios, Settings) mirroring web structure.
- **Calendar**: Uses table_calendar package (v3.0.9) for scheduling functionality.
- **Recent Fixes** (Oct 2025):
  - Fixed login flow: Added null-safe token validation before storage (prevents "Null is not a subtype of String" errors)
  - Fixed auto-refresh: Only attempts token refresh on requests requiring authentication (includeAuth flag)
  - Corrected API endpoints: /api/login, /api/user, /api/logout (not /api/auth/*)
  - Corrected dashboard endpoint: Changed from /api/analytics/summary to /api/dashboard-stats with proper field mappings (totalOrders, pendingOrders, completedOrders, avgTicket)
  - Server enhanced: Returns refreshToken in JSON response for mobile compatibility (in addition to httpOnly cookie)
  - FlutterSecureStorage: Lazy initialization prevents crashes on app launch
  - MainActivity.kt: Corrected package name to com.eurodent.gsa
  - **Dashboard Status Fix** (Jan 2026):
    - Backend: Added "open" alias in serviceOrdersByStatus for web compatibility (maps to "in_progress")
    - Flutter: Filters out "open" alias to show only "Em Andamento" (prevents duplicate display)
    - HTML/JSON Error: Implemented warm-up detection and automatic retry for Replit cold-start responses
    - Error handling: Content-type check detects HTML responses, retries up to 2 times with exponential backoff (2s, 3s)
    - UX: Loading spinner stays active during retry, friendly error messages with "Try again" action
    - Smart error display: Warm-up errors retry silently, real errors (network/auth) show immediately
    - Data preservation: Previous data remains visible during retries for seamless UX

#### Flutter Feature Parity Roadmap (Oct 2025)
**Web Application Structure (20+ pages):**
- Core: Auth, Dashboard (3 role variants), Settings (4 tabs), Debug Logs
- Produção (7): Clients List/Details, Services List/Details, Budgets List/Details, Scheduling
- Financeiro (3): Financial Records, Payment Management, Invoices
- Relatórios (3): Analytics Dashboard, Detailed Reports, Audit Trail

**Flutter Current State (18 screens):**
✅ Splash, Login, Home (modular navigation), Dashboard, Clients List, **Client Details**, Service Orders List, **Service Order Create**, **Service Order Details + Edit**, Budgets List, **Budget Create**, **Budget Details + Edit + Image Gallery**, **Scheduling Calendar**, Financial, Invoices, Settings (4 tabs)

**Completed Features (Jan 2026):**
1. ✅ **Modular Navigation**: IndexedStack-based navigation with 5 tabs (Home, Produção, Financeiro, Relatórios, Settings), global AppBar, no nested Scaffolds, state preservation
2. ✅ **Client Details Screen**: Full client info, 4 statistics cards (total orders/revenue/completed/pending), service history with complete web parity - shows vehicle, plate, date, Euro symbol + value, adminValue display for administrators with base value, service type & status badges with AppColors, technician name, chassis, visual dividers between sections, role-based value display
3. ✅ **Service Order Create**: Complete creation form matching web (12 fields: client, vehicle, plate/chassis, date, service type, worked parts multi-select, AW count with auto-calc, technician assignment, service/admin values, images up to 15), role-based field visibility (admin: all fields, technician: auto-assigned no admin fields, manager: FAB hidden), automatic granizo pricing (AW×3.5, tax calculation), image capture via camera/gallery with base64 conversion
4. ✅ **Service Order Details + Edit**: Full CRUD with role-based permissions (admin: full, tech: edit+complete, manager: read-only), status management, result propagation for list refresh
5. ✅ **Budget Create**: Complete creation form with 3x5 vehicle damage grid (14 parts + vehicle image slot), semantic part keys (pLamaE, capo, teto, etc.), 3 damage type inputs per part (20/30/40mm with color coding), 3 material checkboxes (A=Alumínio +25%, K=Cola +30%, P=Pintura), complex AW calculation engine with 600+ data points in lookup tables, horizontal/vertical part classification (capo/teto/pMalasS=horizontal, others=vertical), real-time total recalculation (totalAW × 2.8€), vehicle image upload (camera/gallery), budget images up to 30, role-based FAB (hidden for managers)
6. ✅ **Budget Details Screen**: Full budget viewing, image gallery (JSON parsing + fullscreen viewer with pinch-to-zoom), basic editing (vehicle, plate, chassis, values), status management, delete with confirmation, result propagation (Advanced features deferred: Cloudinary upload, vehicle damage grid editor, PDF generation)
7. ✅ **Scheduling Screen**: Monthly calendar view using table_calendar package, period-specific colored markers (morning=green, afternoon=orange, full_day=blue), schedule creation form, status management (scheduled→confirmed→completed→cancelled), role-based permissions (admin/tech can manage, manager read-only), filter cancelled schedules
8. ✅ **Settings Screen**: 4 tabs (Profile, Password, Users, Company) with dynamic TabController that rebuilds on user role changes, all users access Profile+Password tabs, admin-only access to Users+Company tabs, full CRUD for users (create/edit/delete with role assignment), profile management (name/username), password change with validation, basic company settings (name, NIF, address, email, phone)

**Bug Fixes:**
- Fixed pending orders calculation (web + mobile): now excludes final states instead of filtering for non-existent 'pending' status
- Fixed TabController lifecycle in Settings: recreate controller in didChangeDependencies when user role changes to prevent length mismatch crashes

**Recent Improvements (Oct 2025):**
- **Theme System**: Created AppColors class with complete web app color palette parity (primary, success, destructive, status colors, service type colors, chart colors)
- **Privacy Persistence**: Dashboard privacy toggle now persists across sessions using SharedPreferences with graceful error handling
- **Visual Consistency**: All dashboard components now use AppColors for consistent theming (stat cards, service types, status indicators, revenue card)
- **Service Order Utils**: Created centralized utility class (ServiceOrderUtils) for status/service type mappings with complete coverage (pending, in_progress, completed, pending_approval, approved, invoiced, paid) and AppColors integration
- **Client Details Enhancement** (Jan 2026): Complete refactor for web parity - proper adminValue handling, badge styling with AppColors, visual dividers, technician/chassis display, Euro icon integration

**Implementation Plan (12 tasks remaining in 3 phases):**

**Phase 1 - Critical (2-3 weeks remaining):**
7. Multi-language support (Portuguese + German)
8. Role-based dashboards (Admin/Technician/Manager variants)

**Phase 2 - Important (4-6 weeks):**
9. Financial Records Screen (with filters)
10. Payment Management Screen (approval/rejection)
11. Enhanced Invoices (PDF preview + download)
12. Global Search (clients, orders, budgets)
13. Missing services: ScheduleService, PaymentRequestService, ReportsService, CompanySettingsService, AuditService

**Phase 3 - Nice-to-have (3-4 weeks):**
14. Analytics Dashboard (charts via syncfusion_flutter_charts)
15. Detailed Reports (Excel export)
16. Audit Trail Screen
17. Debug Logs Screen
18. Reusable components (DataCard, FilterDrawer, StatusChip, MetricWidget)

**Recommended Flutter Packages:**
- Navigation: go_router or auto_route
- State: provider (current), optional riverpod migration
- HTTP: dio (enhanced networking)
- i18n: flutter_i18n
- PDF: syncfusion_flutter_pdfviewer
- Charts: syncfusion_flutter_charts
- Calendar: calendar_view
- Excel: excel package
- File operations: file_picker, flutter_downloader
- Images: image_picker + http for Cloudinary

## External Dependencies

- **Database**: Turso (LibSQL)
- **Image CDN**: Cloudinary
- **UI Components**: shadcn/ui
- **Build Tools**: Vite, TypeScript, Tailwind CSS
- **Deployment Platform**: Replit Deployments
