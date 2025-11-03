# GSA Automotive Management System

## Overview
The GSA (Gestão de Serviços Automotivos) is a full-stack web application for Euro Dent Experts. It aims to streamline client management, service orders, budgeting, financial tracking, and deployment, enhancing operational efficiency and financial oversight for automotive service businesses.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
- **Frontend**: React 18 with TypeScript, Tailwind CSS, and shadcn/ui (mobile-first design).
- **Mobile Application**: Flutter for Android/iOS, ensuring feature and UX parity.
- **Internationalization**: Supports Portuguese, German, and Spanish.
- **PDF Generation**: `jspdf` for budgets and `pdfkit` for invoices.
- **Flutter Financial Module Redesign**: Modernized visual design focusing on compact components, space reduction, and information prioritization. Implemented KPI Ribbons, CollapsibleFilterTrays, ResponsiveChartContainers, and CompactChartCards. Optimized padding and icon sizes for better information density and user experience.

### Technical Implementations
- **Backend**: Node.js with Express.js.
- **Database ORM**: Drizzle ORM.
- **Authentication**: JWT-based with role-based access control (Administrator, Technician, Manager).
- **API**: RESTful endpoints with comprehensive error handling.
- **Data Layer**: Service-based architecture using a `BaseService` pattern.
- **Compliance**: SAF-T XML export and ATCUD support for Portuguese tax compliance.
- **Logging**: Winston structured logging.
- **Testing**: Vitest for regression testing.
- **Audit System**: Multi-agent code audit system for quality, performance, accessibility, security, and compliance reports.
- **Security**:
    - Rate limiting, brute-force protection, Zod input validation, refresh token rotation, payload limits, log sanitization, environment-based CORS, and proxy trust.
    - Production security headers: CSP, HSTS, X-Frame-Options: DENY.
    - CSRF Protection: `csurf` middleware, HttpOnly cookies, `SameSite: 'lax'` for compatibility with native clients, auto-token attachment on frontend, custom cookie management in Flutter.
    - **CSRF Token and Session Management Fixes**: Resolved infinite authentication loops, CSRF token validation failures, and backup list refresh issues across web and Flutter clients by implementing a persistent Cookie Jar in Flutter, single-flight CSRF token fetching, enhanced refresh token flows, and correct cookie configurations (`SameSite: 'lax'`) on the server.
- **Bundle Optimization**: React.lazy + Suspense for code splitting and lazy loading.

### Feature Specifications
- **Database Schema**: Includes Users, Clients, Service Orders, Budgets, Financial Records, Payment Requests, Audit Logs, and Refresh Tokens.
- **File Uploads**: Cloudinary integration for multiple image uploads per budget with validation and compression.
- **Invoice Workflow**: Draft functionality, numbering, and observations field.
- **Mobile Application Modules**: Full feature parity with the web for Service Orders, Budgets, Clients, Scheduling, Financial (payments, invoices), Settings, and a comprehensive Reports module (Analytics Dashboard, Detailed Reports, Audit Trail) with advanced filtering and export capabilities.
- **Intelligent Backup System**: Automated daily backups (23:30 Brazil time) with change detection. System queries latest modification timestamps across business data tables (excluding session tables like refresh_tokens) and skips backups when no data has changed since last backup, optimizing Google Drive storage usage. Includes JSON + PostgreSQL dual backups with Cloudinary links preserved.

### System Design Choices
- **Deployment**: Replit Deployments with auto-scaling.
- **Database Strategy**: Supabase (PostgreSQL) with 2GB work_mem and Session Pooler.
- **Platform**: Web application and Flutter mobile app.
- **Production URLs**: https://eurodentexpert2.replit.app and https://eurodentexperts.com.

## External Dependencies

- **Database**: Supabase (PostgreSQL)
- **Image CDN**: Cloudinary
- **Backup Storage**: Google Drive (via Replit Connectors)
- **UI Components**: shadcn/ui
- **Build Tools**: Vite, TypeScript, Tailwind CSS
- **Deployment Platform**: Replit Deployments
- **Security Libraries**: express-rate-limit, helmet