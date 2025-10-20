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
- **Authentication**: JWT hybrid authentication with access tokens (15min expiry) and refresh tokens (30 days expiry), bcrypt for password hashing, and role-based access control (Administrator, Technician, Manager). Auto-refresh mechanism on frontend renews tokens every 10 minutes. Tokens stored in localStorage with graceful handling of expired sessions.
- **File Storage**: Cloudinary integration for image uploads.
- **API**: RESTful endpoints with error handling.
- **Data Layer Architecture**: Service-based architecture with 10 domain services (User, Client, Budget, ServiceOrder, Schedule, PaymentRequest, FinancialRecord, Audit, Invoice, CompanySettings) utilizing a `BaseService` pattern for shared logging, DB access, and error handling. A `StorageFacade` provides backward compatibility.
- **Pagination**: Client-side pagination implemented for major listing pages (Services, Budgets, Clients) using a reusable `DataPagination` component and `usePagination` hook, optimized for current dataset sizes and compatible with filtering.
- **File Downloads**: Web-native file downloads using `window.URL.createObjectURL()` and programmatic `<a>` element clicks for PDFs, Excel files, and backups.
- **Performance Optimization**: Listing endpoints exclude heavy blob columns (e.g., images) to prevent out-of-memory errors and improve query performance.
- **SAF-T Export**: Implemented SAF-T (Standard Audit File for Tax) XML export for Portuguese tax authority compliance, generating SAF-T PT v1.04_01 format.
- **ATCUD Support**: Implemented support for 4 separate ATCUD validation codes for different document types (Fatura, Fatura-Recibo, Nota de Crédito, Nota de Débito) with corresponding series.
- **Camera Access**: Uses HTML5 file input with `capture="environment"` attribute for mobile camera access via web browser.
- **Geolocation**: Uses standard browser `navigator.geolocation` API for location tracking.
- **In-App Debug Logging**: Comprehensive logging system for debugging. LogCollector service intercepts all console.log/warn/error calls and stores last 1000 entries in memory with timestamps. Debug Logs page (accessible via Menu → Debug Logs) provides terminal-style UI with color-coded log levels, real-time auto-refresh, text search and level filtering, statistics dashboard, and clipboard integration for exporting logs. Enables debugging and troubleshooting without requiring developer tools.

### Feature Specifications
- **Database Schema**: Includes Users, Clients, Service Orders, Budgets (with image uploads), Financial Records, Payment Requests, Audit Logs, Refresh Tokens (for JWT authentication), Invoices, Company Settings, and Schedules.
- **Authentication**: Role-based access control, client access restrictions, manager read-only access with client filtering, secure session management.
- **File Upload System**: Cloudinary integration for multiple image uploads per budget, with validation and compression.
- **Data Flow**: Client requests are processed by the Express.js server, authenticated, business logic applied, database operations handled by Drizzle ORM, and responses returned. Image uploads go directly to Cloudinary, with URLs stored in the database.
- **Invoice Workflow**: Includes draft functionality, proper numbering considering all invoices, and an observations field for custom notes.
- **Internationalization**: Comprehensive translation for analytics dashboard metrics.

### System Design Choices
- **Deployment**: Replit Deployments with auto-scaling.
- **Database Strategy**: Turso (LibSQL) for production with global replication; local SQLite for development. Drizzle for migrations.
- **Platform**: Web-only application accessible via modern web browsers (Chrome, Firefox, Safari, Edge).

## External Dependencies

- **Database**: Turso (LibSQL)
- **Image CDN**: Cloudinary
- **UI Components**: shadcn/ui
- **Build Tools**: Vite, TypeScript, Tailwind CSS
- **Deployment Platform**: Replit Deployments
