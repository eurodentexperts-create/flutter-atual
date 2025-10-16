import express, { type Request, Response, NextFunction } from "express";
import fileUpload from "express-fileupload";
import cors from "cors";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { initializeBackupScheduler } from "./backup-scheduler";
import { db } from "./db";
import { sql } from "drizzle-orm";

const app = express();

// Configure CORS for mobile app support
app.use(cors({
  origin: [
    'capacitor://localhost',
    'http://localhost',
    'https://localhost',
    'http://localhost:5000',
    'https://eurodentexperts.com'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: false, limit: '50mb' }));
app.use(fileUpload({
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  useTempFiles: true,
  tempFileDir: '/tmp/'
}));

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
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

// Run database migrations for ATCUD fields
async function runATCUDMigration() {
  try {
    // Add new ATCUD fields if they don't exist
    const migrations = [
      `ALTER TABLE company_settings ADD COLUMN atcud_validation_code_ft TEXT`,
      `ALTER TABLE company_settings ADD COLUMN atcud_series_ft TEXT DEFAULT 'GSA-FT2025'`,
      `ALTER TABLE company_settings ADD COLUMN atcud_validation_code_fr TEXT`,
      `ALTER TABLE company_settings ADD COLUMN atcud_series_fr TEXT DEFAULT 'GSA-FR2025'`,
      `ALTER TABLE company_settings ADD COLUMN atcud_validation_code_nc TEXT`,
      `ALTER TABLE company_settings ADD COLUMN atcud_series_nc TEXT DEFAULT 'GSA-NC2025'`,
      `ALTER TABLE company_settings ADD COLUMN atcud_validation_code_nd TEXT`,
      `ALTER TABLE company_settings ADD COLUMN atcud_series_nd TEXT DEFAULT 'GSA-ND2025'`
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
    log('ATCUD migration completed');
  } catch (error) {
    console.error('Failed to run ATCUD migration:', error);
  }
}

(async () => {
  // Run migrations before starting server
  await runATCUDMigration();
  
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
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on port 5000
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = 5000;
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
    initializeBackupScheduler();
  });
})();
