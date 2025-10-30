import * as Sentry from "@sentry/node";

export function initializeSentry() {
  const dsn = process.env.SENTRY_DSN;
  const environment = process.env.NODE_ENV || 'development';

  // Only initialize Sentry in production with a valid DSN
  if (environment !== 'production' || !dsn) {
    console.log('[Sentry] Skipping initialization (environment:', environment, ', DSN provided:', !!dsn, ')');
    return;
  }

  Sentry.init({
    dsn,
    environment,
    
    // Performance Monitoring
    tracesSampleRate: 1.0, // Capture 100% of transactions in production

    // Release tracking (optional - set via SENTRY_RELEASE env var)
    release: process.env.SENTRY_RELEASE,

    // Before send hook - sanitize sensitive data
    beforeSend(event, hint) {
      // Remove sensitive headers
      if (event.request?.headers) {
        delete event.request.headers['authorization'];
        delete event.request.headers['cookie'];
        delete event.request.headers['x-csrf-token'];
      }

      // Remove sensitive query params
      if (event.request?.query_string && typeof event.request.query_string === 'string') {
        const sanitizedParams = event.request.query_string
          .split('&')
          .filter((param: string) => !param.toLowerCase().includes('password') && !param.toLowerCase().includes('token'))
          .join('&');
        event.request.query_string = sanitizedParams;
      }

      return event;
    },
  });

  console.log('[Sentry] Initialized successfully for environment:', environment);
}

export { Sentry };
