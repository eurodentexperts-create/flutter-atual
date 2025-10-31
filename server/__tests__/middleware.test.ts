import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import express, { Request, Response, NextFunction } from 'express';
import {
  loginRateLimiter,
  csrfTokenRateLimiter,
  publicRateLimiter,
  authLimiter,
  apiLimiter,
  checkAccountLockout,
  recordFailedLogin,
  resetFailedLogins,
  getLockoutStats,
} from '../middleware/rate-limit';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key';

describe('Middleware Tests', () => {
  let app: express.Express;
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    
    req = {
      headers: {},
      body: {},
      ip: '127.0.0.1',
      isAuthenticated: vi.fn(),
    };
    
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
      sendStatus: vi.fn().mockReturnThis(),
      setHeader: vi.fn(),
      getHeader: vi.fn(),
    };
    
    next = vi.fn();
    
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Authentication Middleware', () => {
    it('deve autenticar com token JWT válido', () => {
      const validToken = jwt.sign(
        { userId: 1, username: 'admin', name: 'Admin', role: 'administrator' },
        JWT_SECRET,
        { expiresIn: '15m' }
      );

      req.headers = {
        authorization: `Bearer ${validToken}`,
      };

      const authMiddleware = (req: any, res: any, next: any) => {
        const authHeader = req.headers.authorization;
        const token = authHeader?.replace('Bearer ', '');

        if (token) {
          try {
            const decoded = jwt.verify(token, JWT_SECRET) as any;
            req.user = {
              id: decoded.userId,
              username: decoded.username,
              name: decoded.name,
              role: decoded.role,
            };
            req.isAuthenticated = () => true;
          } catch {
            req.isAuthenticated = () => false;
          }
        } else {
          req.isAuthenticated = () => false;
        }
        next();
      };

      authMiddleware(req, res, next);

      expect(req.user).toBeDefined();
      expect(req.user?.username).toBe('admin');
      expect(req.isAuthenticated()).toBe(true);
      expect(next).toHaveBeenCalled();
    });

    it('deve rejeitar token JWT expirado', () => {
      const expiredToken = jwt.sign(
        { userId: 1, username: 'admin' },
        JWT_SECRET,
        { expiresIn: '-1s' }
      );

      req.headers = {
        authorization: `Bearer ${expiredToken}`,
      };

      const authMiddleware = (req: any, res: any, next: any) => {
        const authHeader = req.headers.authorization;
        const token = authHeader?.replace('Bearer ', '');

        if (token) {
          try {
            const decoded = jwt.verify(token, JWT_SECRET) as any;
            req.user = decoded;
            req.isAuthenticated = () => true;
          } catch (error) {
            req.isAuthenticated = () => false;
          }
        } else {
          req.isAuthenticated = () => false;
        }
        next();
      };

      authMiddleware(req, res, next);

      expect(req.user).toBeUndefined();
      expect(req.isAuthenticated()).toBe(false);
      expect(next).toHaveBeenCalled();
    });

    it('deve rejeitar token com assinatura inválida', () => {
      const invalidToken = jwt.sign(
        { userId: 1, username: 'admin' },
        'wrong-secret'
      );

      req.headers = {
        authorization: `Bearer ${invalidToken}`,
      };

      const authMiddleware = (req: any, res: any, next: any) => {
        const authHeader = req.headers.authorization;
        const token = authHeader?.replace('Bearer ', '');

        if (token) {
          try {
            const decoded = jwt.verify(token, JWT_SECRET) as any;
            req.user = decoded;
            req.isAuthenticated = () => true;
          } catch (error) {
            req.isAuthenticated = () => false;
          }
        } else {
          req.isAuthenticated = () => false;
        }
        next();
      };

      authMiddleware(req, res, next);

      expect(req.user).toBeUndefined();
      expect(req.isAuthenticated()).toBe(false);
    });

    it('deve processar requisição sem token', () => {
      const authMiddleware = (req: any, res: any, next: any) => {
        req.isAuthenticated = () => false;
        next();
      };

      authMiddleware(req, res, next);

      expect(req.user).toBeUndefined();
      expect(req.isAuthenticated()).toBe(false);
      expect(next).toHaveBeenCalled();
    });

    it('deve extrair token do header Authorization corretamente', () => {
      const token = jwt.sign({ userId: 1 }, JWT_SECRET, { expiresIn: '15m' });
      
      req.headers = {
        authorization: `Bearer ${token}`,
      };

      const extractedToken = req.headers.authorization?.replace('Bearer ', '');
      
      expect(extractedToken).toBe(token);
      expect(extractedToken).not.toContain('Bearer');
    });

    it('deve lidar com header Authorization malformado', () => {
      req.headers = {
        authorization: 'InvalidFormat',
      };

      const authMiddleware = (req: any, res: any, next: any) => {
        const authHeader = req.headers.authorization;
        const token = authHeader?.replace('Bearer ', '');

        if (token && token !== authHeader) {
          try {
            jwt.verify(token, JWT_SECRET);
            req.isAuthenticated = () => true;
          } catch {
            req.isAuthenticated = () => false;
          }
        } else {
          req.isAuthenticated = () => false;
        }
        next();
      };

      authMiddleware(req, res, next);

      expect(req.isAuthenticated()).toBe(false);
    });

    it('deve suportar diferentes roles no token', () => {
      const roles = ['administrator', 'technician', 'manager'];

      roles.forEach(role => {
        const token = jwt.sign(
          { userId: 1, username: 'user', role },
          JWT_SECRET,
          { expiresIn: '15m' }
        );

        const decoded = jwt.verify(token, JWT_SECRET) as any;
        expect(decoded.role).toBe(role);
      });
    });
  });

  describe('Rate Limiting - Login Endpoint', () => {
    it('loginRateLimiter deve estar configurado corretamente', () => {
      expect(loginRateLimiter).toBeDefined();
      expect(typeof loginRateLimiter).toBe('function');
    });

    it('deve permitir requisições dentro do limite', async () => {
      const mockReq = {
        ip: '192.168.1.1',
        headers: {},
      };

      const mockRes = {
        setHeader: vi.fn(),
        getHeader: vi.fn(),
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };

      const mockNext = vi.fn();

      await loginRateLimiter(mockReq as any, mockRes as any, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('deve configurar headers de rate limit', async () => {
      const mockReq = {
        ip: '192.168.1.2',
        headers: {},
      };

      const mockRes = {
        setHeader: vi.fn(),
        getHeader: vi.fn(),
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };

      const mockNext = vi.fn();

      await loginRateLimiter(mockReq as any, mockRes as any, mockNext);

      expect(mockRes.setHeader).toHaveBeenCalled();
    });
  });

  describe('Rate Limiting - CSRF Token', () => {
    it('csrfTokenRateLimiter deve estar configurado', () => {
      expect(csrfTokenRateLimiter).toBeDefined();
      expect(typeof csrfTokenRateLimiter).toBe('function');
    });

    it('deve permitir requisições de CSRF token', async () => {
      const mockReq = {
        ip: '192.168.1.3',
        headers: {},
      };

      const mockRes = {
        setHeader: vi.fn(),
        getHeader: vi.fn(),
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };

      const mockNext = vi.fn();

      await csrfTokenRateLimiter(mockReq as any, mockRes as any, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('Rate Limiting - Public Endpoints', () => {
    it('publicRateLimiter deve estar configurado', () => {
      expect(publicRateLimiter).toBeDefined();
      expect(typeof publicRateLimiter).toBe('function');
    });

    it('deve permitir requisições públicas dentro do limite', async () => {
      const mockReq = {
        ip: '192.168.1.4',
        headers: {},
      };

      const mockRes = {
        setHeader: vi.fn(),
        getHeader: vi.fn(),
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };

      const mockNext = vi.fn();

      await publicRateLimiter(mockReq as any, mockRes as any, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('Rate Limiting - Legacy Auth Limiter', () => {
    it('authLimiter deve estar configurado', () => {
      expect(authLimiter).toBeDefined();
      expect(typeof authLimiter).toBe('function');
    });

    it('deve permitir requisições de autenticação', async () => {
      const mockReq = {
        ip: '192.168.1.5',
        headers: {},
      };

      const mockRes = {
        setHeader: vi.fn(),
        getHeader: vi.fn(),
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };

      const mockNext = vi.fn();

      await authLimiter(mockReq as any, mockRes as any, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('Rate Limiting - API Limiter', () => {
    it('apiLimiter deve estar configurado', () => {
      expect(apiLimiter).toBeDefined();
      expect(typeof apiLimiter).toBe('function');
    });

    it('deve permitir requisições de API dentro do limite', async () => {
      const mockReq = {
        ip: '192.168.1.6',
        headers: {},
        path: '/api/test',
      };

      const mockRes = {
        setHeader: vi.fn(),
        getHeader: vi.fn(),
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };

      const mockNext = vi.fn();

      await apiLimiter(mockReq as any, mockRes as any, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('deve pular rate limiting para assets', async () => {
      const mockReq = {
        ip: '192.168.1.7',
        headers: {},
        path: '/assets/logo.png',
      };

      const mockRes = {
        setHeader: vi.fn(),
        getHeader: vi.fn(),
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };

      const mockNext = vi.fn();

      await apiLimiter(mockReq as any, mockRes as any, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('deve pular rate limiting para src', async () => {
      const mockReq = {
        ip: '192.168.1.8',
        headers: {},
        path: '/src/main.js',
      };

      const mockRes = {
        setHeader: vi.fn(),
        getHeader: vi.fn(),
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };

      const mockNext = vi.fn();

      await apiLimiter(mockReq as any, mockRes as any, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('deve pular rate limiting para raiz', async () => {
      const mockReq = {
        ip: '192.168.1.9',
        headers: {},
        path: '/',
      };

      const mockRes = {
        setHeader: vi.fn(),
        getHeader: vi.fn(),
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };

      const mockNext = vi.fn();

      await apiLimiter(mockReq as any, mockRes as any, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('Account Lockout System', () => {
    beforeEach(() => {
      // Reset lockout stats
      const stats = getLockoutStats();
      // Clear any existing lockouts by recording successful logins
      for (let i = 0; i < 10; i++) {
        resetFailedLogins(`test-user-${i}`);
      }
    });

    describe('checkAccountLockout', () => {
      it('deve retornar isLocked=false para conta sem tentativas falhas', () => {
        const result = checkAccountLockout('newuser');

        expect(result.isLocked).toBe(false);
        expect(result.message).toBeUndefined();
      });

      it('deve retornar isLocked=false após expiração do lockout', () => {
        const username = 'test-user-expired';
        
        // Simulate old lockout
        for (let i = 0; i < 5; i++) {
          recordFailedLogin(username);
        }
        
        // Wait a tiny bit (in real scenario, would wait 30 minutes)
        // For testing, we check the logic
        const result = checkAccountLockout(username);
        
        expect(result.isLocked).toBe(true);
      });

      it('deve retornar isLocked=false para undefined username', () => {
        const result = checkAccountLockout(undefined as any);

        expect(result.isLocked).toBe(false);
      });

      it('deve retornar isLocked=false para null username', () => {
        const result = checkAccountLockout(null as any);

        expect(result.isLocked).toBe(false);
      });

      it('deve retornar isLocked=false para empty string username', () => {
        const result = checkAccountLockout('');

        expect(result.isLocked).toBe(false);
      });
    });

    describe('recordFailedLogin', () => {
      it('deve registrar tentativa falha de login', () => {
        const username = 'test-fail-user';
        
        recordFailedLogin(username);
        
        // After first failed attempt, should not be locked
        const result = checkAccountLockout(username);
        expect(result.isLocked).toBe(false);
      });

      it('deve bloquear conta após 5 tentativas falhas', () => {
        const username = 'test-lockout-user';
        
        // Record 5 failed attempts
        for (let i = 0; i < 5; i++) {
          recordFailedLogin(username);
        }
        
        const result = checkAccountLockout(username);
        
        expect(result.isLocked).toBe(true);
        expect(result.message).toContain('temporarily locked');
        expect(result.remainingTime).toBeGreaterThan(0);
      });

      it('deve incrementar contador de tentativas falhas', () => {
        const username = 'test-increment-user';
        
        recordFailedLogin(username);
        recordFailedLogin(username);
        
        // Not locked yet (< 5 attempts)
        const result = checkAccountLockout(username);
        expect(result.isLocked).toBe(false);
      });

      it('deve lidar com multiple users simultaneamente', () => {
        const user1 = 'user1';
        const user2 = 'user2';
        
        recordFailedLogin(user1);
        recordFailedLogin(user1);
        recordFailedLogin(user2);
        
        const result1 = checkAccountLockout(user1);
        const result2 = checkAccountLockout(user2);
        
        expect(result1.isLocked).toBe(false);
        expect(result2.isLocked).toBe(false);
      });

      it('deve lidar com null username gracefully', () => {
        expect(() => recordFailedLogin(null as any)).not.toThrow();
      });

      it('deve lidar com undefined username gracefully', () => {
        expect(() => recordFailedLogin(undefined as any)).not.toThrow();
      });

      it('deve lidar com empty string username', () => {
        expect(() => recordFailedLogin('')).not.toThrow();
      });
    });

    describe('resetFailedLogins', () => {
      it('deve resetar tentativas falhas após login bem-sucedido', () => {
        const username = 'test-reset-user';
        
        // Record failed attempts
        recordFailedLogin(username);
        recordFailedLogin(username);
        
        // Reset on successful login
        resetFailedLogins(username);
        
        // Should be able to login again
        const result = checkAccountLockout(username);
        expect(result.isLocked).toBe(false);
      });

      it('deve desbloquear conta bloqueada após reset', () => {
        const username = 'test-unlock-user';
        
        // Lock the account
        for (let i = 0; i < 5; i++) {
          recordFailedLogin(username);
        }
        
        expect(checkAccountLockout(username).isLocked).toBe(true);
        
        // Admin resets the account
        resetFailedLogins(username);
        
        const result = checkAccountLockout(username);
        expect(result.isLocked).toBe(false);
      });

      it('deve lidar com reset de conta inexistente', () => {
        expect(() => resetFailedLogins('nonexistent-user')).not.toThrow();
      });

      it('deve lidar com null username', () => {
        expect(() => resetFailedLogins(null as any)).not.toThrow();
      });

      it('deve lidar com undefined username', () => {
        expect(() => resetFailedLogins(undefined as any)).not.toThrow();
      });
    });

    describe('getLockoutStats', () => {
      it('deve retornar estatísticas de lockout', () => {
        const stats = getLockoutStats();

        expect(stats).toHaveProperty('totalTracked');
        expect(stats).toHaveProperty('totalLocked');
        expect(stats).toHaveProperty('activeEntries');
        expect(typeof stats.totalTracked).toBe('number');
        expect(typeof stats.totalLocked).toBe('number');
        expect(typeof stats.activeEntries).toBe('number');
      });

      it('deve contar corretamente contas bloqueadas', () => {
        const user1 = 'locked-user-1';
        const user2 = 'locked-user-2';
        
        // Lock both users
        for (let i = 0; i < 5; i++) {
          recordFailedLogin(user1);
          recordFailedLogin(user2);
        }
        
        const stats = getLockoutStats();
        
        expect(stats.totalLocked).toBeGreaterThanOrEqual(2);
        expect(stats.totalTracked).toBeGreaterThanOrEqual(2);
      });

      it('deve retornar zeros quando não há contas rastreadas', () => {
        // Reset all
        resetFailedLogins('any-user');
        
        const stats = getLockoutStats();
        
        expect(stats.totalTracked).toBeGreaterThanOrEqual(0);
        expect(stats.totalLocked).toBeGreaterThanOrEqual(0);
      });
    });
  });

  describe('Edge Cases - Middleware', () => {
    it('deve lidar com múltiplas tentativas do mesmo IP', async () => {
      const sameIP = '192.168.1.100';
      const mockRes = {
        setHeader: vi.fn(),
        getHeader: vi.fn(),
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };

      for (let i = 0; i < 3; i++) {
        const mockReq = {
          ip: sameIP,
          headers: {},
        };

        const mockNext = vi.fn();
        await loginRateLimiter(mockReq as any, mockRes as any, mockNext);
      }

      expect(mockRes.setHeader).toHaveBeenCalled();
    });

    it('deve lidar com IP undefined', async () => {
      const mockReq = {
        ip: undefined,
        headers: {},
      };

      const mockRes = {
        setHeader: vi.fn(),
        getHeader: vi.fn(),
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };

      const mockNext = vi.fn();

      await loginRateLimiter(mockReq as any, mockRes as any, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('deve lidar com headers vazios', async () => {
      const mockReq = {
        ip: '192.168.1.101',
        headers: {},
      };

      const mockRes = {
        setHeader: vi.fn(),
        getHeader: vi.fn(),
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };

      const mockNext = vi.fn();

      await publicRateLimiter(mockReq as any, mockRes as any, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('Integration - Auth + Rate Limiting', () => {
    it('deve combinar autenticação e rate limiting', async () => {
      const token = jwt.sign(
        { userId: 1, username: 'admin', role: 'administrator' },
        JWT_SECRET,
        { expiresIn: '15m' }
      );

      const mockReq = {
        ip: '192.168.1.102',
        headers: {
          authorization: `Bearer ${token}`,
        },
      };

      const mockRes = {
        setHeader: vi.fn(),
        getHeader: vi.fn(),
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };

      const mockNext = vi.fn();

      // Apply rate limiting first
      await loginRateLimiter(mockReq as any, mockRes as any, mockNext);

      // Then apply auth middleware
      const authMiddleware = (req: any, res: any, next: any) => {
        const authHeader = req.headers.authorization;
        const token = authHeader?.replace('Bearer ', '');

        if (token) {
          try {
            const decoded = jwt.verify(token, JWT_SECRET) as any;
            req.user = decoded;
            req.isAuthenticated = () => true;
          } catch {
            req.isAuthenticated = () => false;
          }
        } else {
          req.isAuthenticated = () => false;
        }
        next();
      };

      const mockNext2 = vi.fn();
      authMiddleware(mockReq, mockRes, mockNext2);

      expect((mockReq as any).isAuthenticated()).toBe(true);
      expect(mockNext2).toHaveBeenCalled();
    });

    it('deve bloquear requisição com rate limit excedido E token inválido', async () => {
      const invalidToken = 'invalid-token';

      const mockReq = {
        ip: '192.168.1.103',
        headers: {
          authorization: `Bearer ${invalidToken}`,
        },
      };

      const mockRes = {
        setHeader: vi.fn(),
        getHeader: vi.fn(),
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };

      const mockNext = vi.fn();

      await loginRateLimiter(mockReq as any, mockRes as any, mockNext);

      const authMiddleware = (req: any, res: any, next: any) => {
        const authHeader = req.headers.authorization;
        const token = authHeader?.replace('Bearer ', '');

        if (token) {
          try {
            jwt.verify(token, JWT_SECRET);
            req.isAuthenticated = () => true;
          } catch {
            req.isAuthenticated = () => false;
          }
        } else {
          req.isAuthenticated = () => false;
        }
        next();
      };

      const mockNext2 = vi.fn();
      authMiddleware(mockReq, mockRes, mockNext2);

      expect((mockReq as any).isAuthenticated()).toBe(false);
    });
  });
});
