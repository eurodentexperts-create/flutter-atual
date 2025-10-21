import bcrypt from "bcryptjs";
import { Express, Request } from "express";
import { storageFacade } from "./storage-facade";
import { db } from "./db";
import { refreshTokens } from "@shared/schema";
import { eq, lt, sql } from "drizzle-orm";
import { 
  generateAccessToken, 
  generateRefreshToken, 
  verifyAccessToken, 
  JWTPayload, 
  REFRESH_TOKEN_EXPIRY_MS 
} from "./jwt-config";

// Estender o tipo Request global do Express para incluir JWT
declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
      isAuthenticated: () => boolean;
    }
  }
}

async function hashPassword(password: string) {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
}

async function comparePasswords(supplied: string, stored: string) {
  return await bcrypt.compare(supplied, stored);
}

// Middleware de autenticação JWT (apenas para rotas /api)
function authMiddleware(req: any, res: any, next: any) {
  // Apenas processar rotas /api
  if (!req.path.startsWith('/api')) {
    req.isAuthenticated = () => false;
    return next();
  }
  
  const authHeader = req.headers.authorization;
  const token = authHeader?.replace('Bearer ', '');
  
  console.log('[Auth] API request:', {
    path: req.path,
    method: req.method,
    hasToken: !!token,
    tokenLength: token?.length || 0
  });
  
  if (token) {
    const payload = verifyAccessToken(token);
    if (payload) {
      console.log('[Auth] ✅ Token válido para usuário:', payload.username);
      req.user = payload;
      req.isAuthenticated = () => true;
    } else {
      console.log('[Auth] ❌ Token inválido ou expirado');
      req.isAuthenticated = () => false;
    }
  } else {
    req.isAuthenticated = () => false;
  }
  
  next();
}

// Limpeza automática de tokens expirados (a cada hora)
setInterval(async () => {
  try {
    const now = new Date();
    await db.delete(refreshTokens).where(lt(refreshTokens.expiresAt, now));
    console.log('[Auth] Expired refresh tokens cleaned up');
  } catch (error) {
    console.error('[Auth] Error cleaning up expired tokens:', error);
  }
}, 60 * 60 * 1000); // 1 hora

export function setupAuth(app: Express) {
  // Aplicar middleware de autenticação JWT
  app.use(authMiddleware);

  // Login: Gerar access + refresh tokens
  app.post("/api/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      const user = await storageFacade.getUserByUsername(username);
      
      if (!user || !(await comparePasswords(password, user.password))) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Payload do JWT
      const payload: JWTPayload = {
        userId: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        clientAccess: user.clientAccess
      };

      // Gerar tokens
      const accessToken = generateAccessToken(payload);
      const refreshToken = generateRefreshToken();
      const expiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRY_MS);

      // Hashear e salvar refresh token no banco (segurança extra)
      const { hashRefreshToken } = await import('./jwt-config');
      const hashedToken = await hashRefreshToken(refreshToken);
      
      await db.insert(refreshTokens).values({
        userId: user.id,
        token: hashedToken,
        expiresAt: expiresAt,
        revokedAt: null
      });

      res.status(200).json({
        user: payload,
        accessToken,
        refreshToken,
        expiresIn: 15 * 60 // 15 minutos em segundos
      });
    } catch (error) {
      console.error('[Auth] Login error:', error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  // Refresh: Renovar access token
  app.post("/api/auth/refresh", async (req, res) => {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        return res.status(400).json({ message: "Refresh token required" });
      }

      // Buscar todos os refresh tokens não revogados
      const allTokens = await db
        .select()
        .from(refreshTokens)
        .where(sql`${refreshTokens.revokedAt} IS NULL`);

      // Verificar qual token corresponde (comparar hash)
      const { verifyRefreshTokenHash } = await import('./jwt-config');
      let tokenRecord = null;
      
      for (const record of allTokens) {
        if (await verifyRefreshTokenHash(refreshToken, record.token)) {
          tokenRecord = record;
          break;
        }
      }

      if (!tokenRecord) {
        return res.status(401).json({ message: "Invalid refresh token" });
      }

      // Verificar se foi revogado
      if (tokenRecord.revokedAt) {
        return res.status(401).json({ message: "Refresh token revoked" });
      }

      // Verificar expiração
      if (tokenRecord.expiresAt < new Date()) {
        return res.status(401).json({ message: "Refresh token expired" });
      }

      // Buscar usuário
      const user = await storageFacade.getUser(tokenRecord.userId);
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      // Gerar novo access token
      const payload: JWTPayload = {
        userId: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        clientAccess: user.clientAccess
      };
      const newAccessToken = generateAccessToken(payload);

      res.status(200).json({
        accessToken: newAccessToken,
        expiresIn: 15 * 60 // 15 minutos em segundos
      });
    } catch (error) {
      console.error('[Auth] Refresh error:', error);
      res.status(500).json({ message: "Token refresh failed" });
    }
  });

  // Logout: Revogar refresh token
  app.post("/api/logout", async (req, res) => {
    try {
      const { refreshToken } = req.body;
      
      if (refreshToken) {
        // Buscar e revogar token (comparar hash)
        const allTokens = await db
          .select()
          .from(refreshTokens)
          .where(sql`${refreshTokens.revokedAt} IS NULL`);

        const { verifyRefreshTokenHash } = await import('./jwt-config');
        
        for (const record of allTokens) {
          if (await verifyRefreshTokenHash(refreshToken, record.token)) {
            await db
              .update(refreshTokens)
              .set({ revokedAt: new Date() })
              .where(eq(refreshTokens.id, record.id));
            break;
          }
        }
      }
      
      res.status(200).json({ message: "Logged out successfully" });
    } catch (error) {
      console.error('[Auth] Logout error:', error);
      res.status(500).json({ message: "Logout failed" });
    }
  });

  // Get current user
  app.get("/api/user", (req: any, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    res.json(req.user);
  });
}
