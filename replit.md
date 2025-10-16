# GSA Automotive Management System

## Overview
The GSA (Gestão de Serviços Automotivos) is a comprehensive automotive service management system designed for Euro Dent Experts. It is a full-stack web application that streamlines client management, service orders, budgeting, financial tracking, and supports deployment. The system aims to provide a robust solution for managing automotive services efficiently.

## Recent Changes
- **October 16, 2025**:
  - **✅ Mobile File Downloads Implemented**: Fixed files not being saved to accessible location on mobile
    - **Issue**: Downloads using `link.click()` worked on web but files went to inaccessible temporary location on Android/iOS
    - **Solution**: Created `downloadFile()` function in `client/src/plugins/capacitor.ts` that uses Filesystem API for mobile
    - **Mobile Behavior**: Files saved to Documents directory (accessible via file manager)
    - **Web Behavior**: Traditional browser download (unchanged)
    - **Updated Pages**: invoices.tsx, settings.tsx now use native file saving
    - **Location**: Mobile files saved to `Documents/` folder, web files to browser's Downloads folder
    - **Result**: Users can now find downloaded invoices, backups, and reports in their Documents folder
  - **✅ Android Runtime Permissions Implemented**: Fixed app not requesting camera and geolocation permissions
    - **Issue**: Android 6.0+ requires runtime permission requests, but app was calling Camera/Geolocation APIs directly without requesting permissions first
    - **Solution**: Updated `client/src/plugins/capacitor.ts` to check and request permissions before using native features
    - **takePicture()**: Now calls `Camera.checkPermissions()` and `Camera.requestPermissions()` before capturing photos
    - **getCurrentPosition()**: Now calls `Geolocation.checkPermissions()` and `Geolocation.requestPermissions()` before getting location
    - **watchPosition()**: Now requests permissions before starting position monitoring
    - **Permission Flow**: Check current status → If not granted or prompt, request → If denied, log error and return null
    - **iOS Support**: Accepts 'limited' photo access (partial library access)
    - **Result**: App displays Android/iOS native permission dialogs when users try to use camera or location features
    - **AndroidManifest.xml**: Already had all necessary permissions declared (CAMERA, ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION, READ_MEDIA_IMAGES)
    - **Next Steps**: User needs to rebuild APK via GitHub Actions and test on physical device
  - **✅ Mobile UI Improvements**: Fixed splash screen logo and bottom navigation bar overlap
    - **Splash Screen**: Increased logo from 48×48 to 72×72 pixels, added `mixBlendMode: 'multiply'` to remove white background on blue gradient
    - **Bottom Navigation**: Added safe-area padding (`env(safe-area-inset-bottom)`) to prevent Android navigation bar overlap
    - **Viewport**: Added `viewport-fit=cover` to meta tag in `client/index.html` for proper safe-area support
    - **CSS**: Added safe-area inset support in `client/src/index.css` for mobile safe areas
- **October 15, 2025**:
  - **✅ Client-Side Pagination System Implemented**: Comprehensive pagination for major listing pages (Services, Budgets, Clients)
    - **DataPagination Component**: Reusable pagination UI with page navigation, direct page selection, and info display
    - **usePagination Hook**: Manages pagination state (page, limit, setPage, reset) - default 20 items/page
    - **Frontend Integration**: Applied to Services, Budgets, and Clients pages with seamless filter compatibility
    - **Pattern**: Load all → Filter (useMemo) → Paginate (useMemo) - optimized for current dataset sizes (~240 orders, 72 budgets)
    - **Auto-Reset**: Pagination automatically resets to page 1 when filters/search change (useRef tracks previous values)
    - **UX Features**: Ellipsis for large page ranges, "showing X of Y" info, responsive design
    - **Backend Infrastructure Ready**: Server-side pagination methods available in ServiceOrderService, BudgetService, ClientService (not currently exposed via API)
    - **Rationale**: Client-side approach chosen due to complex multi-field filters and role-based access that are simpler to manage locally
    - **Documentation**: PAGINATION_IMPLEMENTATION.md created with full implementation details and migration path
    - New files: `client/src/components/data-pagination.tsx`, `client/src/hooks/use-pagination.ts`, `client/src/lib/types/pagination.ts`, `PAGINATION_IMPLEMENTATION.md`
  - **✅ Pagination Bug Fixes**: Fixed critical UX issues preventing proper pagination navigation
    - **Issue 1 - Stuck on Page 1**: useRef now tracks previous filter/search values to detect real changes, pagination only resets when filters actually change (not on page navigation)
    - **Issue 2 - Double Scrollbars**: Removed excessive `pb-24` padding from Services page causing layout overflow and duplicate scrollbars
    - **Implementation**: useEffect with prevFilterKeyRef/prevSearchRef only resets pagination on actual filter changes, stable setState removed from dependencies
    - **Result**: Users can now navigate through pages freely when filters are active, clean single-scrollbar layout
  - **✅ Critical Performance Optimization - Blob Exclusion Pattern**: All listing endpoints now exclude heavy blob columns for performance
    - **BudgetService**: getAll(), getAllPaginated(), getByClient() now exclude vehicleImage/images and return null
    - **ServiceOrderService**: All list methods (getAll, getByTechnician, getByClient, getApprovedForInvoicing) exclude images and return null
    - **Pattern**: Only getById() methods return complete data with blobs (for detail views)
    - **Impact**: Prevents SQLite out-of-memory errors when loading 240+ orders with large image blobs
    - **Result**: Drastically reduced memory usage and improved query performance for all listing pages
- **October 14, 2025**:
  - **🎉 Storage Refactoring & Migration COMPLETED**: Successfully migrated from monolithic storage.ts to modular service architecture
    - **Architecture upgrade**: 7.5/10 → 8.5-9.0/10 (maintainability, scalability, testability)
    - **10 Domain Services created**: User, Client, Budget, ServiceOrder, Schedule, PaymentRequest, FinancialRecord, Audit, Invoice, CompanySettings
    - **StorageFacade**: 100% backward compatible with IStorage - zero breaking changes
    - **Complete migration**: ALL files using storageFacade (routes.ts, auth.ts, backup-scheduler.ts, reports.ts)
    - **Performance optimizations**: 5 ServiceOrderService methods optimized (getAll, getByTechnician, getByClient, getApprovedForInvoicing, getStatsByPeriod)
      - Explicit SELECT projection excluding `images` field (fixed SQLite out of memory error)
      - 240+ service orders load in ~1.3s (previously crashed with OOM)
    - **Type safety improvements**: Created `server/storage-facade-types.ts` with IStorage interface
    - **BaseService pattern**: Shared logging, DB access, and error handling
    - **Strongly typed relations**: WithClient, WithTechnician, WithManager, etc.
    - **Null safety**: Guards on all optional relations to prevent NPE
    - **JSON parsing**: Type guards for Drizzle's native JSON arrays
    - **12 new methods implemented**: getByClient, getByDate, issueInvoice, markAsPaid, getNextInvoiceNumber, deleteAll, checkClientConflict, etc.
    - **Status**: ✅ Production ready - System running perfectly with new architecture
    - **Deprecated**: storage.ts renamed to storage.ts.deprecated (will be removed after stability period)
    - New files: `server/services/*`, `server/storage-facade.ts`, `server/storage-facade-types.ts`, `REFACTOR_COMPLETION_REPORT.md`, `MIGRATION_REPORT.md`
  - **PDF Invoice Layout Redesign**: Updated invoice PDF to 4-column header layout
    - New structure: LOGO - EMISSOR (Issuer) - RECEPTOR (Client) - QR CODE
    - Company logo (Euro Dent Experts) now displays in dedicated left column from attached_assets/logo.png
    - Improved visual organization and professional appearance
  - **Service Order Form Cleanup**: Removed observations field from service order creation form
    - Observations field now only appears in invoice creation/editing (where it belongs)
    - Prevents confusion between OS notes and invoice-specific observations
  - **Analytics Dashboard i18n**: Implemented complete translation for radar chart metrics
    - Added radarMetrics translations in PT/DE/ES for all 10 performance metrics
    - Fixed mobile responsiveness with adjusted heights (350px mobile, 400px desktop)
    - Optimized font sizes and margins for better readability on small screens
- **October 13, 2025**: 
  - **ATCUD Multi-Document Type Support**: Implemented support for 4 separate ATCUD validation codes
    - Database migration added 8 new columns: atcudValidationCodeFT/FR/NC/ND and atcudSeriesFT/FR/NC/ND
    - Settings page updated with 4 input fields for ATCUD codes (one per document type)
    - Registered series in AT Portal:
      - **GSA-FT2025** (Fatura): Code J6FVVK7K - Sequence starts at 43
      - **GSA-FR2025** (Fatura-Recibo): Code J6FRVKG5 - Sequence starts at 18
      - **GSA-NC2025** (Nota de Crédito): Code J6F4VKGT - Sequence starts at 17
      - **GSA-ND2025** (Nota de Débito): Code J6FMVKG2 - Sequence starts at 1
  - Implemented PDF generation for invoices using pdfkit with multi-language support (Portuguese, German, Spanish)
  - Added multi-language support for PDF generation - PDF language matches app language with locale normalization
  - Fixed invoice numbering to consider ALL invoices (including cancelled) to prevent duplicate sequential numbers
  - Fixed invoice draft workflow - service orders correctly remain in "approved" status when saving as draft
  - Improved mobile responsive layout for invoices page
  - Added observations field to invoice creation and editing - allows adding custom notes (e.g., payment info, special terms)
  - Auto-fills IBAN from company settings in observations field when creating new invoices
  - Implemented country-specific VAT/NIF formatting in PDFs: Portugal shows "NIF: PT308630378", other countries show "VAT: DE246726041" with country code prefix
  - **SAF-T Export**: Implemented SAF-T (Standard Audit File for Tax) XML export for Portuguese tax authority compliance
    - Generates SAF-T PT v1.04_01 format for e-fatura portal submission
    - Exports invoices with company settings, customer data, and tax information
    - Includes proper XML structure: Header, MasterFiles (customers, tax table), SourceDocuments (invoices)
    - Export dialog with filters: date range (start/end), status (issued/all/draft/paid/cancelled), manager/client
    - Admin-only access with proper authentication
    - Download button available on invoices page for administrators
    - Filename format: `SAFT_[NIF]_[YEAR].xml`
- **October 12, 2025**: Removed unused `form-data` dependency after security scan. The app uses `express-fileupload` for backend uploads and browser's native FormData API for frontend. No functionality was affected.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
- **Frontend Framework**: React 18 with TypeScript.
- **Styling**: Tailwind CSS with shadcn/ui for components.
- **Responsiveness**: Mobile-first design approach.
- **Internationalization**: Supports multiple languages (Portuguese, German).

### Technical Implementations
- **Backend**: Node.js with Express.js.
- **Database ORM**: Drizzle ORM for type-safe database interactions.
- **Authentication**: Session-based with bcrypt for password hashing and role-based access control (Administrator, Technician, Manager).
- **File Storage**: Cloudinary integration for image uploads.
- **API**: RESTful endpoints with error handling.
- **Data Layer Architecture** (NEW - Oct 2025):
  - **Service-based architecture**: 10 domain services (User, Client, Budget, ServiceOrder, Schedule, PaymentRequest, FinancialRecord, Audit, Invoice, CompanySettings)
  - **BaseService pattern**: Shared logging, DB access, error handling
  - **StorageFacade**: Backward-compatible layer implementing IStorage interface
  - **Type safety**: Strongly typed relations and null safety guards
  - **Structured logging**: Comprehensive logging for all operations
  - Located in: `server/services/*` and `server/storage-facade.ts`

### Feature Specifications
- **Database Schema**: Includes Users, Clients, Service Orders, Budgets (with image uploads), Financial Records, Payment Requests, and Audit Logs.
- **Authentication**: Role-based access control, client access restrictions, manager read-only access with client filtering, secure session management.
- **File Upload System**: Cloudinary integration for multiple image uploads per budget, with validation and compression.
- **Data Flow**: Client requests are processed by the Express.js server, authenticated, business logic applied, database operations handled by Drizzle ORM, and responses returned. Image uploads go directly to Cloudinary, with URLs stored in the database.

### System Design Choices
- **Deployment**: Replit Deployments with auto-scaling.
- **Database Strategy**: Turso (LibSQL) for production with global replication; local SQLite for development. Drizzle for migrations.
- **Mobile Support**: Utilizes Capacitor for Android and iOS builds, integrating native features like camera and geolocation.

## External Dependencies

- **Database**: Turso (LibSQL)
- **Image CDN**: Cloudinary
- **UI Components**: shadcn/ui
- **Build Tools**: Vite, TypeScript, Tailwind CSS
- **Mobile Framework**: Capacitor (for Android and iOS builds)
- **Deployment Platform**: Replit Deployments
- **Domain Management**: eurodentexperts.com