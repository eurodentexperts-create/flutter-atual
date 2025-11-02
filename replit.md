# GSA Automotive Management System

## Overview
The GSA (Gestão de Serviços Automotivos) is a full-stack web application designed for Euro Dent Experts. Its primary purpose is to streamline client management, service orders, budgeting, financial tracking, and deployment within an automotive service business. The project aims to provide a comprehensive and robust solution to enhance operational efficiency and financial oversight.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
- **Frontend**: React 18 with TypeScript.
- **Styling**: Tailwind CSS with shadcn/ui, mobile-first design.
- **Mobile Application**: Flutter for Android/iOS, ensuring feature and UX parity.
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
- **Logging**: Winston structured logging.
- **Testing**: Vitest for regression testing, focusing on data preservation.
- **Audit System**: Multi-agent code audit system for quality, performance, accessibility, security, and compliance reports.
- **Security**:
    - Rate limiting, brute-force protection, Zod input validation, refresh token rotation, payload limits, log sanitization, environment-based CORS, and proxy trust.
    - Production security headers: CSP (enforce mode), HSTS, X-Frame-Options: DENY.
    - CSRF Protection: `csurf` middleware, HttpOnly cookies, SameSite strict, auto-token attachment on frontend, custom cookie management in Flutter.
- **Bundle Optimization**: React.lazy + Suspense for code splitting and lazy loading.

### Feature Specifications
- **Database Schema**: Includes Users, Clients, Service Orders, Budgets, Financial Records, Payment Requests, Audit Logs, and Refresh Tokens.
- **File Uploads**: Cloudinary integration for multiple image uploads per budget with validation and compression.
- **Invoice Workflow**: Draft functionality, numbering, and observations field.
- **Mobile Application Modules**: Full parity with web for Service Orders, Budgets, Clients, Scheduling, Financial (payments, invoices), Settings, and a comprehensive Reports module (Analytics Dashboard, Detailed Reports, Audit Trail) with advanced filtering and export capabilities.

### System Design Choices
- **Deployment**: Replit Deployments with auto-scaling.
- **Database Strategy**: Supabase (PostgreSQL) for production with 2GB work_mem and Session Pooler.
- **Platform**: Web application and Flutter mobile app.
- **Production URL**: https://eurodentexpert.replit.app

## External Dependencies

- **Database**: Supabase (PostgreSQL)
- **Image CDN**: Cloudinary
- **UI Components**: shadcn/ui
- **Build Tools**: Vite, TypeScript, Tailwind CSS
- **Deployment Platform**: Replit Deployments
- **Security Libraries**: express-rate-limit, helmet