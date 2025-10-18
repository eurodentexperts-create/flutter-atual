import bcrypt from "bcryptjs";
import { Express, Request } from "express";
import { storageFacade } from "./storage-facade";

// Estender o tipo Request para incluir propriedades de autenticação
interface AuthenticatedRequest extends Request {
  user?: any;
  isAuthenticated: () => boolean;
}

// Simple in-memory session store for authentication
const activeSessions = new Map<string, { user: any; expiresAt: number }>();

// Session duration: 24 hours in milliseconds (for offline support)
const SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 horas

async function hashPassword(password: string) {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
}

async function comparePasswords(supplied: string, stored: string) {
  return await bcrypt.compare(supplied, stored);
}

function generateSessionToken() {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

// Clean up expired sessions periodically
setInterval(() => {
  const now = Date.now();
  const entries = Array.from(activeSessions.entries());
  for (const [token, session] of entries) {
    if (session.expiresAt < now) {
      activeSessions.delete(token);
    }
  }
}, 60 * 60 * 1000); // Run cleanup every hour

// Middleware para autenticação
function authMiddleware(req: any, res: any, next: any) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (token && activeSessions.has(token)) {
    const session = activeSessions.get(token);
    
    // Check if session has expired
    if (session && session.expiresAt > Date.now()) {
      req.user = session.user;
      req.isAuthenticated = () => true;
    } else {
      // Session expired, remove it
      activeSessions.delete(token);
      req.isAuthenticated = () => false;
    }
  } else {
    req.isAuthenticated = () => false;
  }
  
  next();
}

export function setupAuth(app: Express) {
  // Aplicar middleware de autenticação
  app.use(authMiddleware);

  // Rota de registro removida - agora o registro é feito pela rota /api/users 
  // que já existe e é protegida apenas para administradores

  app.post("/api/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      const user = await storageFacade.getUserByUsername(username);
      
      if (!user || !(await comparePasswords(password, user.password))) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const token = generateSessionToken();
      const userData = { id: user.id, username: user.username, name: user.name, role: user.role, clientAccess: user.clientAccess };
      const expiresAt = Date.now() + SESSION_DURATION;
      
      activeSessions.set(token, { user: userData, expiresAt });

      res.status(200).json({ user: userData, token, expiresAt });
    } catch (error) {
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.post("/api/logout", (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (token && activeSessions.has(token)) {
      activeSessions.delete(token);
    }
    res.status(200).json({ message: "Logged out successfully" });
  });

  app.get("/api/user", (req: any, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    res.json(req.user);
  });
}
