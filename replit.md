# GSA Automotive Management System

## Overview
The GSA (Gestão de Serviços Automotivos) is a full-stack web application for Euro Dent Experts. It streamlines client management, service orders, budgeting, financial tracking, and deployment, providing a robust solution for efficient automotive service management. The project aims to deliver a comprehensive system that enhances operational efficiency and financial oversight for automotive service businesses.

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
- **Database Strategy**: Turso (LibSQL) for production with global replication; local SQLite for development.
- **Platform**: Web application and Flutter mobile app.
- **Production URL**: https://eurodentexpert.replit.app

## External Dependencies

- **Database**: Turso (LibSQL)
- **Image CDN**: Cloudinary
- **UI Components**: shadcn/ui
- **Build Tools**: Vite, TypeScript, Tailwind CSS
- **Deployment Platform**: Replit Deployments
- **Security Libraries**: express-rate-limit, helmet