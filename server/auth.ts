import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Express, Request, Response } from "express";
import { storageFacade } from "./storage-facade";
import crypto from "crypto";
import { loginRateLimiter, checkAccountLockout, recordFailedLogin, resetFailedLogins } from "./middleware/rate-limit";
import { log as logger } from "./utils/logger";
import { withTokenLock } from "./utils/token-lock";

// JWT Configuration
if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required for token signing');
}
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_ACCESS_EXPIRY = '15m'; // 15 minutes
const JWT_REFRESH_EXPIRY_DAYS = 30; // 30 days

// Extend Express Request type for authentication
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        username: string;
        name: string;
        role: string;
        clientAccess?: string | null;
      };
    }
  }
}

// Helper functions
async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10);
}

async function comparePasswords(supplied: string, stored: string): Promise<boolean> {
  return await bcrypt.compare(supplied, stored);
}

function generateAccessToken(user: { id: number; username: string; name: string; role: string; clientAccess?: string | null }): string {
  return jwt.sign(
    {
      userId: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      clientAccess: user.clientAccess,
    },
    JWT_SECRET,
    { expiresIn: JWT_ACCESS_EXPIRY }
  );
}

function generateRefreshToken(): string {
  return crypto.randomBytes(64).toString('hex');
}

function verifyAccessToken(token: string): any {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

// JWT Authentication middleware
function authMiddleware(req: any, res: any, next: any) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.replace('Bearer ', '');

  if (token) {
    const decoded = verifyAccessToken(token);
    if (decoded) {
      req.user = {
        id: decoded.userId,
        username: decoded.username,
        name: decoded.name,
        role: decoded.role,
        clientAccess: decoded.clientAccess,
      };
      req.isAuthenticated = () => true;
    } else {
      req.isAuthenticated = () => false;
    }
  } else {
    req.isAuthenticated = () => false;
  }

  next();
}

// Cleanup expired refresh tokens periodically (every hour)
setInterval(async () => {
  try {
    await storageFacade.cleanupExpiredRefreshTokens();
  } catch (error) {
    logger.error('[AUTH] Error cleaning up expired tokens', { error: error instanceof Error ? error.message : String(error) });
  }
}, 60 * 60 * 1000); // 1 hour

export function setupAuth(app: Express) {
  // Apply JWT authentication middleware
  app.use(authMiddleware);

  // Login endpoint - generates both access and refresh tokens
  // SECURITY: Apply strict IP-based rate limiting to prevent brute-force attacks (3 req/min)
  app.post("/api/login", loginRateLimiter, async (req: Request, res: Response) => {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ message: "Username and password are required" });
      }

      // SECURITY: Check account lockout before attempting authentication
      const lockStatus = checkAccountLockout(username);
      if (lockStatus.isLocked) {
        return res.status(429).json({ message: lockStatus.message });
      }

      const user = await storageFacade.getUserByUsername(username);

      if (!user || !(await comparePasswords(password, user.password))) {
        // SECURITY: Record failed login attempt for account lockout
        recordFailedLogin(username);
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // SECURITY: Reset failed login attempts on successful login
      resetFailedLogins(username);

      // Generate tokens
      const userData = {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        clientAccess: user.clientAccess,
      };

      const accessToken = generateAccessToken(userData);
      const refreshToken = generateRefreshToken();

      // Calculate refresh token expiry (30 days from now)
      const refreshExpiresAt = new Date();
      refreshExpiresAt.setDate(refreshExpiresAt.getDate() + JWT_REFRESH_EXPIRY_DAYS);

      // Store refresh token in database
      await storageFacade.createRefreshToken({
        token: refreshToken,
        userId: user.id,
        expiresAt: refreshExpiresAt,
      });

      // Set refresh token as httpOnly cookie for security
      // CRITICAL FIX: Changed sameSite to 'lax' for compatibility with native clients (Flutter/Capacitor)
      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax', // Changed from 'strict' - allows cookies in native mobile clients
        maxAge: JWT_REFRESH_EXPIRY_DAYS * 24 * 60 * 60 * 1000, // 30 days in milliseconds
        path: '/',
      });

      logger.info('[AUTH] User logged in successfully', { username });

      return res.status(200).json({
        user: userData,
        accessToken,
        refreshToken, // Also return in JSON for mobile apps
        expiresIn: 15 * 60, // 15 minutes in seconds
      });
    } catch (error) {
      logger.error('[AUTH] Login error', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      return res.status(500).json({ message: "Login failed" });
    }
  });

  // Refresh token endpoint - generates new access token
  // SECURITY: Now implements refresh token rotation with race condition prevention
  app.post("/api/auth/refresh", async (req: Request, res: Response) => {
    try {
      // Read refresh token from httpOnly cookie (secure) or fallback to body (legacy)
      const oldRefreshToken = req.cookies?.refreshToken || req.body.refreshToken;

      if (!oldRefreshToken) {
        return res.status(400).json({ message: "Refresh token is required" });
      }

      // SPRINT 2.3: Wrap critical section with token lock to prevent race conditions
      // This ensures only one refresh operation per token at a time
      const result = await withTokenLock(oldRefreshToken, async () => {
        // Find refresh token in database
        const storedToken = await storageFacade.findRefreshToken(oldRefreshToken);

        if (!storedToken) {
          throw new Error("INVALID_TOKEN");
        }

        // Check if token is expired
        if (new Date() > new Date(storedToken.expiresAt)) {
          // Delete expired token
          await storageFacade.deleteRefreshToken(oldRefreshToken);
          throw new Error("TOKEN_EXPIRED");
        }

        // Get user data
        const user = await storageFacade.getUser(storedToken.userId);

        if (!user) {
          throw new Error("USER_NOT_FOUND");
        }

        // Generate new access token
        const userData = {
          id: user.id,
          username: user.username,
          name: user.name,
          role: user.role,
          clientAccess: user.clientAccess,
        };

        const accessToken = generateAccessToken(userData);

        // SECURITY: Implement refresh token rotation
        // Generate new refresh token and invalidate old one
        const newRefreshToken = generateRefreshToken();
        const refreshExpiresAt = new Date();
        refreshExpiresAt.setDate(refreshExpiresAt.getDate() + JWT_REFRESH_EXPIRY_DAYS);

        // Store new refresh token
        await storageFacade.createRefreshToken({
          token: newRefreshToken,
          userId: user.id,
          expiresAt: refreshExpiresAt,
        });

        // Delete old refresh token (rotation - prevents reuse)
        await storageFacade.deleteRefreshToken(oldRefreshToken);

        logger.info('[AUTH] Token refreshed and rotated for user', { username: user.username });

        return {
          accessToken,
          newRefreshToken,
          userData,
        };
      });

      // Update httpOnly cookie with new refresh token
      // CRITICAL FIX: Changed sameSite to 'lax' for compatibility with native clients (Flutter/Capacitor)
      res.cookie('refreshToken', result.newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax', // Changed from 'strict' - allows cookies in native mobile clients
        maxAge: JWT_REFRESH_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
        path: '/',
      });

      return res.status(200).json({
        accessToken: result.accessToken,
        refreshToken: result.newRefreshToken, // Return new token for mobile apps
        expiresIn: 15 * 60, // 15 minutes in seconds
      });
    } catch (error) {
      // Handle specific error cases
      if (error instanceof Error) {
        if (error.message === "INVALID_TOKEN") {
          logger.warn('[AUTH] Invalid refresh token');
          return res.status(401).json({ message: "Invalid refresh token" });
        }
        if (error.message === "TOKEN_EXPIRED") {
          logger.warn('[AUTH] Refresh token expired');
          res.clearCookie('refreshToken', { path: '/' });
          return res.status(401).json({ message: "Refresh token expired" });
        }
        if (error.message === "USER_NOT_FOUND") {
          logger.warn('[AUTH] User not found for refresh token');
          return res.status(401).json({ message: "User not found" });
        }
      }
      
      logger.error('[AUTH] Refresh token error', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      return res.status(500).json({ message: "Token refresh failed" });
    }
  });

  // Logout endpoint - revokes refresh token
  app.post("/api/logout", async (req: Request, res: Response) => {
    try {
      // Read refresh token from httpOnly cookie (secure) or fallback to body (legacy)
      const refreshToken = req.cookies?.refreshToken || req.body.refreshToken;

      // Clear the httpOnly cookie IMMEDIATELY (user-facing logout is instant)
      res.clearCookie('refreshToken', { path: '/' });

      // Return success immediately to user - don't block on token revocation
      logger.info('[AUTH] User logged out (cookie cleared)');
      res.status(200).json({ message: "Logged out successfully" });

      // Revoke token in background (async, non-blocking)
      // If it fails, token will expire naturally anyway
      if (refreshToken) {
        storageFacade.revokeRefreshToken(refreshToken)
          .then((revoked) => {
            if (revoked) {
              logger.info('[AUTH] Refresh token revoked in background');
            } else {
              logger.warn('[AUTH] Failed to revoke refresh token in background');
            }
          })
          .catch((error) => {
            logger.error('[AUTH] Background token revocation error', { 
              error: error instanceof Error ? error.message : String(error) 
            });
          });
      }
    } catch (error) {
      logger.error('[AUTH] Logout error', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      return res.status(500).json({ message: "Logout failed" });
    }
  });

  // Logout from all devices - revokes all user's refresh tokens
  app.post("/api/auth/logout-all", async (req: any, res: Response) => {
    try {
      if (!req.isAuthenticated || !req.isAuthenticated()) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      await storageFacade.revokeAllUserRefreshTokens(req.user.id);

      // Clear the httpOnly cookie
      res.clearCookie('refreshToken', { path: '/' });

      logger.info('[AUTH] User logged out from all devices', { username: req.user.username });
      return res.status(200).json({ message: "Logged out from all devices" });
    } catch (error) {
      logger.error('[AUTH] Logout all error', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      return res.status(500).json({ message: "Logout failed" });
    }
  });

  // Get current user endpoint
  app.get("/api/user", (req: any, res: Response) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    res.json(req.user);
  });
}
