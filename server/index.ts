import express, { type Request, Response, NextFunction } from "express";
import fileUpload from "express-fileupload";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import csrf from "csurf";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { initializeBackupScheduler } from "./backup-scheduler";
import { db } from "./db";
import { sql } from "drizzle-orm";
import { apiLimiter } from "./middleware/rate-limit";
import { sanitizeForLog } from "./utils/log-sanitizer";

const app = express();

// SECURITY: Trust proxy - required for accurate IP detection behind proxies (Replit, load balancers)
app.set('trust proxy', 1);

// SECURITY: Add helmet for security headers (protects against common vulnerabilities)
const isDev = process.env.NODE_ENV === 'development';

app.use(helmet({
  // CSP in report-only mode (SEC-001 fix - audit compliance)
  contentSecurityPolicy: isDev ? false : {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"], // unsafe-inline for inline scripts (review later)
      styleSrc: ["'self'", "'unsafe-inline'"], // unsafe-inline for Tailwind CSS
      imgSrc: ["'self'", "data:", "https://res.cloudinary.com"], // Cloudinary for images
      connectSrc: ["'self'"], // API calls
      fontSrc: ["'self'", "data:"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"], // No iframes
    },
    reportOnly: true, // REPORT-ONLY MODE - monitor violations without blocking
  },
  
  // HSTS in report-only mode (SEC-002 fix - audit compliance)
  strictTransportSecurity: process.env.NODE_ENV === 'production' ? {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: false, // Not ready for preload list yet
  } : false,
  
  // X-Frame-Options (SEC-003 fix - audit compliance)
  frameguard: {
    action: 'deny', // Prevent clickjacking attacks
  },
  
  crossOriginEmbedderPolicy: false, // Disabled for Cloudinary compatibility
}));

// SECURITY: Configure CORS based on environment
const isDevelopment = process.env.NODE_ENV === 'development';
const allowedOrigins = isDevelopment 
  ? [
      'http://localhost',
      'https://localhost',
      'http://localhost:5000',
      'http://localhost:5173', // Vite dev server
    ]
  : [
      'https://eurodentexperts.com', // Production - HTTPS only
    ];

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token']
}));

app.use(cookieParser());

// SECURITY: Reduce payload limits from 50MB to 10MB to prevent DoS attacks
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: false, limit: '10mb' }));
app.use(fileUpload({
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max file size
  useTempFiles: true,
  tempFileDir: '/tmp/',
  abortOnLimit: true,
  limitHandler: (req, res) => {
    res.status(413).json({ message: 'File size exceeds the 10MB limit' });
  }
}));

// SECURITY: Apply rate limiting to all API routes (prevents DoS attacks)
app.use("/api", apiLimiter);

// SECURITY (SEC-004): CSRF protection - ENABLED for production readiness
// Protects against Cross-Site Request Forgery attacks
const csrfProtection = csrf({ 
  cookie: { 
    httpOnly: true, 
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' 
  } 
});

// CSRF token endpoint - must be protected to issue cookie
app.get('/api/csrf-token', csrfProtection, (req, res) => {
  try {
    const token = req.csrfToken();
    res.json({ csrfToken: token });
  } catch (error) {
    log('CSRF token generation failed:', error);
    res.status(500).json({ message: 'Failed to generate CSRF token' });
  }
});

// Apply CSRF protection to state-changing requests
app.use('/api', (req, res, next) => {
  // Note: req.path inside app.use('/api', ...) doesn't include '/api' prefix
  // Exempt routes that don't need CSRF:
  // - /login, /logout: Initial credential exchange (unauthenticated)
  // - /auth/refresh: Called automatically on page load (before CSRF token available)
  // - /public/: Public budget sharing
  // - /csrf-token: Token endpoint itself
  const exemptPrefixes = ['/public/', '/csrf-token', '/auth/'];
  const exemptExact = ['/login', '/logout'];
  
  const isExemptPrefix = exemptPrefixes.some(prefix => req.path.startsWith(prefix));
  const isExemptExact = exemptExact.includes(req.path);
  const isGetRequest = req.method === 'GET';
  
  if (isExemptPrefix || isExemptExact || isGetRequest) {
    return next();
  }
  
  // Protect POST, PUT, PATCH, DELETE on all other routes
  csrfProtection(req, res, next);
});

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      
      // SECURITY: Sanitize response data to prevent logging sensitive information
      if (capturedJsonResponse) {
        const sanitizedResponse = sanitizeForLog(capturedJsonResponse);
        logLine += ` :: ${JSON.stringify(sanitizedResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

// Run database migrations for ATCUD fields and invoice numbering
async function runATCUDMigration() {
  try {
    log('Starting ATCUD migration...');
    
    // Add new fields if they don't exist
    const migrations = [
      `ALTER TABLE company_settings ADD COLUMN cae TEXT`,
      `ALTER TABLE company_settings ADD COLUMN atcud_validation_code_ft TEXT`,
      `ALTER TABLE company_settings ADD COLUMN atcud_series_ft TEXT DEFAULT 'GSA-FT2025'`,
      `ALTER TABLE company_settings ADD COLUMN atcud_validation_code_fr TEXT`,
      `ALTER TABLE company_settings ADD COLUMN atcud_series_fr TEXT DEFAULT 'GSA-FR2025'`,
      `ALTER TABLE company_settings ADD COLUMN atcud_validation_code_nc TEXT`,
      `ALTER TABLE company_settings ADD COLUMN atcud_series_nc TEXT DEFAULT 'GSA-NC2025'`,
      `ALTER TABLE company_settings ADD COLUMN atcud_validation_code_nd TEXT`,
      `ALTER TABLE company_settings ADD COLUMN atcud_series_nd TEXT DEFAULT 'GSA-ND2025'`,
      `ALTER TABLE company_settings ADD COLUMN next_invoice_number_ft INTEGER NOT NULL DEFAULT 43`,
      `ALTER TABLE company_settings ADD COLUMN next_invoice_number_fr INTEGER NOT NULL DEFAULT 18`,
      `ALTER TABLE company_settings ADD COLUMN next_invoice_number_nc INTEGER NOT NULL DEFAULT 17`,
      `ALTER TABLE company_settings ADD COLUMN next_invoice_number_nd INTEGER NOT NULL DEFAULT 1`,
      `ALTER TABLE company_settings ADD COLUMN default_vat_rate REAL NOT NULL DEFAULT 0`,
      `ALTER TABLE company_settings ADD COLUMN vat_exemption_reason TEXT DEFAULT 'Art.º 40º do CIVA'`,
      `ALTER TABLE company_settings ADD COLUMN certificate_password TEXT`,
      `ALTER TABLE company_settings ADD COLUMN invoice_prefix TEXT`,
      `ALTER TABLE company_settings ADD COLUMN bank_name TEXT`,
      `ALTER TABLE company_settings ADD COLUMN iban TEXT`,
      `ALTER TABLE company_settings ADD COLUMN swift TEXT`,
      `ALTER TABLE invoices ADD COLUMN serie TEXT NOT NULL DEFAULT 'FT'`,
      `ALTER TABLE budgets ADD COLUMN public_token TEXT`
    ];

    for (const migration of migrations) {
      try {
        await db.run(sql.raw(migration));
      } catch (error: any) {
        // Ignore "duplicate column" errors
        if (!error.message?.includes('duplicate column') && !error.message?.includes('already exists')) {
          console.error(`Migration error: ${migration}`, error);
        }
      }
    }
    
    
    log('ATCUD migration completed successfully');
  } catch (error) {
    console.error('ATCUD migration failed (non-fatal):', error);
    // Don't throw - allow server to continue even if migration fails
  }
}

// Verify required environment variables
function verifyEnvironmentVariables() {
  const requiredSecrets = [
    'SESSION_SECRET',
    'TURSO_AUTH_TOKEN',
    'TURSO_DATABASE_URL',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
    'CLOUDINARY_CLOUD_NAME'
  ];

  const missingSecrets = requiredSecrets.filter(secret => !process.env[secret]);
  
  if (missingSecrets.length > 0) {
    console.warn('⚠️  Warning: Missing environment variables:', missingSecrets.join(', '));
    console.warn('⚠️  Some features may not work correctly without these variables.');
  } else {
    log('✓ All required environment variables are set');
  }
}

(async () => {
  try {
    log('Starting server initialization...');
    
    // Verify environment variables
    verifyEnvironmentVariables();
    
    log('Registering routes...');
    const server = await registerRoutes(app);

    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";

      res.status(status).json({ message });
      throw err;
    });

    // importantly only setup vite in development and after
    // setting up all the other routes so the catch-all route
    // doesn't interfere with the other routes
    if (app.get("env") === "development") {
      log('Setting up Vite for development...');
      await setupVite(app, server);
    } else {
      log('Serving static files for production...');
      serveStatic(app);
    }

    // ALWAYS serve the app on port 5000
    // this serves both the API and the client.
    // It is the only port that is not firewalled.
    const port = 5000;
    const host = "0.0.0.0";
    
    log(`Attempting to bind to ${host}:${port}...`);
    
    server.listen({
      port,
      host,
      reusePort: true,
    }, () => {
      log(`✓ Server successfully started on ${host}:${port}`);
      log(`✓ Environment: ${app.get("env")}`);
      
      // Run migrations AFTER server starts (non-blocking for health checks)
      runATCUDMigration().catch(error => {
        console.error('ATCUD migration failed (non-fatal):', error);
      });
      
      try {
        initializeBackupScheduler();
        log('✓ Backup scheduler initialized');
      } catch (error) {
        console.error('Failed to initialize backup scheduler:', error);
      }
    });

    // Handle server errors
    server.on('error', (error: any) => {
      console.error('❌ Server error:', error);
      if (error.code === 'EADDRINUSE') {
        console.error(`Port ${port} is already in use`);
      }
      process.exit(1);
    });

  } catch (error) {
    console.error('❌ Fatal error during server initialization:', error);
    console.error('Stack trace:', error instanceof Error ? error.stack : 'No stack trace available');
    process.exit(1);
  }
})();
