# GSA Automotive Management System

## Overview
The GSA (Gestão de Serviços Automotivos) is a comprehensive automotive service management system designed for Euro Dent Experts. It is a full-stack web application that streamlines client management, service orders, budgeting, financial tracking, and supports deployment. The system aims to provide a robust solution for managing automotive services efficiently, providing a robust solution for managing automotive services efficiently.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
- **Frontend Framework**: React 18 with TypeScript.
- **Styling**: Tailwind CSS with shadcn/ui for components.
- **Responsiveness**: Mobile-first design approach.
- **Internationalization**: Supports multiple languages (Portuguese, German).
- **PDF Generation**: Uses `jspdf` for budgets and `pdfkit` for invoices.
- **Invoice Layout**: 4-column header layout (LOGO - EMISSOR - RECEPTOR - QR CODE) with company logo display.

### Technical Implementations
- **Backend**: Node.js with Express.js.
- **Database ORM**: Drizzle ORM for type-safe database interactions.
- **Authentication**: JWT-based authentication with access and refresh tokens, supporting role-based access control (Administrator, Technician, Manager). Features include automatic token refresh and secure storage.
- **File Storage**: Cloudinary integration for image uploads.
- **API**: RESTful endpoints with error handling and retry resilience.
- **Data Layer Architecture**: Service-based architecture with 11 domain services utilizing a `BaseService` pattern.
- **Pagination**: Client-side pagination for major listing pages.
- **File Downloads**: Web-native downloads for PDFs, Excel files, and backups.
- **Performance Optimization**: Listing endpoints exclude heavy blob columns.
- **SAF-T Export**: Implemented SAF-T (Standard Audit File for Tax) XML export for Portuguese tax compliance.
- **ATCUD Support**: Implemented support for 4 separate ATCUD validation codes for different document types.
- **Camera Access**: Uses HTML5 file input for mobile camera access.
- **Geolocation**: Uses standard browser `navigator.geolocation` API.
- **In-App Debug Logging**: Comprehensive logging system with in-memory storage, terminal-style UI, search, filtering, and export capabilities.
- **Regression Testing**: Comprehensive test suite using Vitest to prevent critical bugs from reoccurring, specifically data preservation during partial updates. Includes 23+ tests covering BaseService.sanitizeUpdate() and all 8 services with update methods. Tests verify that undefined fields are removed before database operations, preventing data loss.

### Feature Specifications
- **Database Schema**: Includes Users, Clients, Service Orders, Budgets (with image uploads), Financial Records, Payment Requests, Audit Logs, and Refresh Tokens.
- **Authentication**: Role-based access control, client access restrictions, JWT-based session management.
- **File Upload System**: Cloudinary integration for multiple image uploads per budget, with validation and compression.
- **Data Flow**: Client requests processed by Express.js, authenticated, business logic applied, database operations handled by Drizzle ORM.
- **Invoice Workflow**: Includes draft functionality, proper numbering, and observations field.
- **Internationalization**: Comprehensive translation for analytics dashboard metrics.

### System Design Choices
- **Deployment**: Replit Deployments with auto-scaling.
- **Database Strategy**: Turso (LibSQL) for production with global replication; local SQLite for development.
- **Platform**: Web application accessible via modern web browsers and Flutter mobile app (Android/iOS).

### Mobile Application (Flutter)
- **Architecture**: Flutter app → Express.js API (HTTPS) → Turso Database (LibSQL).
- **Authentication**: JWT-based with secure token storage.
- **API Integration**: All endpoints accessed via ApiService with automatic token refresh and retry logic.
- **API Response Parsing**: Centralized `ApiService.extractList()` helper handles multiple response formats (direct arrays, `{data: [...]}`, `{data: {items: [...]}}`), eliminating parsing errors and ensuring consistency across all API consumers.
- **Error Handling**: User-friendly error messages and null-safety validation.
- **Security**: Lazy initialization of FlutterSecureStorage, explicit null checks, and auto-refresh token only on authenticated requests.
- **Build System**: GitHub Actions for automated APK compilation.
- **Navigation**: Modular bottom navigation with 5 tabs mirroring web structure.
- **Calendar**: Uses `table_calendar` package for scheduling.
- **Notifications**: Uses fluttertoast (v8.2.5) for consistent toast notifications replacing SnackBars.
- **Completed Features**: 
  - Modular Navigation
  - Client Details
  - Service Orders Module (COMPLETE WEB PARITY):
    - List screen with search bar, 9 advanced filters (status/client/technician/service type/date range/value range), multi-field sorting (6 fields), client-side pagination (20/page)
    - Inline creation modal
    - Details screen with rich header, image gallery with zoom/swipe/delete, role-based status permissions
    - Edit dialog with all fields
    - Technician workflow: can move any non-completed status → in_progress, in_progress → completed, cannot downgrade completed
  - Budgets Module (COMPLETE WEB PARITY):
    - List screen with search bar, 6 advanced filters (status/client/date range/value range), multi-field sorting (5 fields: date/client/status/value/vehicle), client-side pagination (20/page)
    - Professional PDF generation with native sharing (logo, client info, vehicle details, images)
    - Inline creation modal with fixed client loading using ApiService.extractList()
    - Details screen with vehicle damage grid (3x5), image gallery, financial info, and client details
    - Vehicle damage grid displays all part damages (20/30/40 values) and special materials (A/K/P) in read-only mode
    - Optimized grid layout with childAspectRatio 0.58 to prevent component overlap
    - Note: Technician/service type filters intentionally excluded (budgets schema lacks these fields)
  - Scheduling Screen
  - Settings Screen (Profile, Password, Users, Company tabs with role-based access)
- **Improvements**: Web app color palette parity, persistent privacy toggle, consistent visual theming, centralized utility class for service order mappings, advanced filtering widget, image gallery viewer, robust API response parsing.
- **Recent Fixes** (Oct 2025): 
  - Fixed critical parsing bug where dropdowns showed "Cliente não encontrado" by implementing flexible API response unwrapping via centralized `ApiService.extractList()` helper, ensuring client/technician data loads correctly across all screens and providers.
  - Fixed image preservation during status updates: Backend now sanitizes update payloads to remove undefined fields, preventing Drizzle from overwriting existing images/data during partial updates (affects service orders and budgets).
  - Budgets details screen now displays vehicle damage grid matching web functionality (3x5 grid with damage types and materials).
  - Budget creation form fixed to load clients correctly using ApiService.extractList().
  - Vehicle damage grid layout optimized to prevent component overlap (childAspectRatio adjusted from 0.75 to 0.58, reduced padding and font sizes).
  - **Three Critical Budget Module Fixes** (Oct 25, 2025):
    1. **Budget list "Cliente não encontrado"**: BudgetProvider now uses `ApiService.extractList()` for robust API response parsing, matching service orders fix.
    2. **Cross-platform damage grid compatibility**: Standardized damage grid keys to `part_{row}_{col}` format in both Flutter screens (AddBudget, BudgetDetails), ensuring data created on Flutter displays correctly on web and vice-versa.
    3. **Flutter budget images not appearing on web**: POST `/api/budgets` endpoint now processes `images` array identically to PATCH endpoint (parses JSON, uploads base64 to Cloudinary, stores URLs), ensuring image persistence across platforms.
  - **API Method Parity Fixes** (Oct 25, 2025):
    1. **Backend PATCH support for Service Orders**: Added PATCH handler for `/api/service-orders/:id` (Web client uses PATCH but backend only had PUT, causing 404 errors). Handler mirrors PUT logic with auth, validation, role guards, and image processing.
    2. **Backend PATCH support for Clients**: Added PATCH handler for `/api/clients/:id` (Web client uses PATCH but backend only had PUT, causing 404 errors). Handler identical to PUT.
    3. **Unified Budget PUT/PATCH behavior**: PUT endpoint now processes `vehicleImage` and `images` array uploads to Cloudinary identically to PATCH, ensuring Flutter (uses PUT) has same behavior as Web (uses PATCH).
    4. **Flutter BudgetProvider standardization**: Changed from `ApiService.put` to `ApiService.patch` for consistency with Web client.
    5. **ApiService.patch implementation**: Added `patch()` method to Flutter ApiService with timeout handling, 401 token refresh, and retry logic matching other HTTP verbs.
    6. **Budget list clientName enrichment**: Fixed GET `/api/budgets` endpoint to include `clientName` in response for all roles (technician/manager/administrator), mirroring service orders behavior. Leverages existing INNER JOIN in budgetService.getAll() to populate client data.
    7. **Flutter budget vehicle image display**: Fixed vehicle damage grid center cell to display actual vehicle image (supports both Cloudinary URLs and base64 data). Implemented robust format detection: HTTP/HTTPS URLs use Image.network(), everything else treated as base64 (with or without data URI prefix) using Image.memory(). Ensures parity with web display.
  - **Flutter PDF Generation Parity** (Oct 25, 2025):
    - **Complete rewrite of Flutter budget PDF generator** to achieve 100% visual parity with Web PDF:
      - Added vehicle damage grid (3x5 cells) with damage fields (20/30/40mm) and material badges (A/K/P)
      - Integrated vehicle image in grid center cell (supports Cloudinary URLs and base64)
      - Added materials legend with premium gold-accented design
      - Implemented color constants matching Web (#192337 header, #FFC107 gold accent, damage type colors)
      - Pre-loads data asynchronously before PDF generation to maintain synchronous page builder
      - PDF structure: Header → ClientInfo → VehicleDamageGrid → MaterialsLegend → BudgetDetails → Footer
      - Removed standalone vehicle image display (now integrated in grid)
      - File expanded from 381 to 716 lines with complete feature parity
      - **Bug fix**: Fixed NoSuchMethodError by safely converting damage values from JSON (handles both int and String types) before numeric comparisons
  - **Image Preservation Bug Fix** (Oct 25, 2025):
    - **Critical fix**: PATCH `/api/budgets/:id` endpoint was overwriting existing images with undefined during partial updates (status changes, field edits)
    - Root cause: Drizzle ORM was receiving undefined fields which it converted to null, erasing existing image URLs
    - **Solution**: Added sanitization filter to remove undefined fields before database update (matching PUT endpoint behavior)
    - Impact: Prevents accidental image deletion when updating budget status or any other field
    - **Status**: Service Orders endpoints already had this protection; Budgets PATCH now matches this behavior
  - **System-Wide Data Preservation Fixes** (Oct 25, 2025):
    - **Critical discovery**: Undefined field bug pattern found affecting 8 services across the entire system
    - **Solution implemented**: Created centralized `sanitizeUpdate()` helper in BaseService that removes undefined fields before all database updates
    - **Services fixed (100% coverage)**:
      1. **BudgetService** (CRITICAL): Protected images and vehicleImage fields
      2. **ServiceOrderService** (CRITICAL): Protected images field  
      3. **UserService** (CRITICAL): Protected fiscalData and clientAccess JSON fields
      4. **PaymentRequestService** (HIGH): Protected description, amount, status fields
      5. **InvoiceService** (HIGH): Protected serviceOrderIds array and metadata object
      6. **CompanySettingsService** (HIGH): Protected logo, branding, and invoicing configuration
      7. **ClientService** (MEDIUM): Protected all client data fields
      8. **ScheduleService** (MEDIUM): Protected all schedule data fields
    - **Implementation details**:
      - Added `sanitizeUpdate()` method to BaseService with logging of removed undefined fields
      - Guard against empty updates (returns existing record if no valid fields to update)
      - All 8 services now use consistent sanitization pattern before db.update()
      - Routes (PATCH /api/budgets/:id) also apply sanitization before calling service layer
    - **Schema fix**: Removed clientAccess from insertUserSchema.omit() to properly support manager client access control
    - **Impact**: Complete system protection against data loss during partial updates, ensuring data integrity across all 8 entity types
  - **Regression Test Suite Implementation** (Oct 25, 2025):
    - **Created comprehensive test suite** to prevent data preservation bugs from reoccurring
    - **Test files created**:
      1. `server/__tests__/setup.ts` - Test environment configuration
      2. `server/__tests__/services/base.service.test.ts` - 8 unit tests for sanitizeUpdate() method
      3. `server/__tests__/services/data-preservation.test.ts` - 15+ regression tests covering all 8 services
    - **Test coverage includes**:
      - BaseService.sanitizeUpdate() edge cases (null, empty strings, zeros, booleans, arrays)
      - Critical scenarios for all 8 services (Budget, ServiceOrder, User, PaymentRequest, Invoice, CompanySettings, Client, Schedule)
      - Real-world scenarios (web client updates, Flutter app updates, sequential partial updates)
    - **Running tests**: Use `./run-tests.sh` or `bun run vitest run server/__tests__`
    - **Documentation**: See `TESTING_GUIDE.md` for detailed testing instructions and test philosophy

## External Dependencies

- **Database**: Turso (LibSQL)
- **Image CDN**: Cloudinary
- **UI Components**: shadcn/ui
- **Build Tools**: Vite, TypeScript, Tailwind CSS
- **Deployment Platform**: Replit Deployments