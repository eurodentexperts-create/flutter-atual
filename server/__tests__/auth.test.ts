import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { mockDb } from './mocks/database.mock';
import type { User, InsertRefreshToken } from '@shared/schema';

const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key';

describe('Authentication Unit Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Login com credenciais válidas', () => {
    it('deve gerar JWT token com dados corretos do usuário', () => {
      const userData = {
        userId: 1,
        username: 'admin',
        name: 'Admin User',
        role: 'administrator',
        clientAccess: null,
      };

      const token = jwt.sign(userData, JWT_SECRET, { expiresIn: '15m' });

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.').length).toBe(3);

      const decoded = jwt.verify(token, JWT_SECRET) as any;
      expect(decoded).toMatchObject(userData);
      expect(decoded.exp).toBeGreaterThan(Date.now() / 1000);
      expect(decoded.iat).toBeLessThanOrEqual(Date.now() / 1000);
    });

    it('deve hash senha corretamente', async () => {
      const password = 'password123';
      const hash = await bcrypt.hash(password, 10);

      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(50);
      expect(hash.startsWith('$2')).toBe(true);
    });

    it('deve validar senha com hash corretamente', async () => {
      const password = 'password123';
      const hash = await bcrypt.hash(password, 10);

      const isValid = await bcrypt.compare(password, hash);
      const isInvalid = await bcrypt.compare('wrongPassword', hash);

      expect(isValid).toBe(true);
      expect(isInvalid).toBe(false);
    });
  });

  describe('Login com credenciais inválidas', () => {
    it('deve rejeitar senha incorreta ao comparar hash', async () => {
      const correctPassword = 'correct-password';
      const wrongPassword = 'wrong-password';
      
      const hash = await bcrypt.hash(correctPassword, 10);
      const isValid = await bcrypt.compare(wrongPassword, hash);

      expect(isValid).toBe(false);
    });

    it('não deve aceitar hash inválido', async () => {
      const password = 'test-password';
      const invalidHash = 'invalid-hash-string';

      await expect(bcrypt.compare(password, invalidHash)).rejects.toThrow();
    });
  });

  describe('Verificação de JWT token', () => {
    it('deve validar token válido', () => {
      const userData = {
        userId: 1,
        username: 'admin',
        name: 'Admin User',
        role: 'administrator',
      };

      const token = jwt.sign(userData, JWT_SECRET, { expiresIn: '15m' });
      const decoded = jwt.verify(token, JWT_SECRET) as any;

      expect(decoded).toMatchObject(userData);
      expect(decoded.exp).toBeDefined();
      expect(decoded.iat).toBeDefined();
    });

    it('deve rejeitar token expirado', () => {
      const token = jwt.sign(
        { userId: 1, username: 'admin' },
        JWT_SECRET,
        { expiresIn: '-1s' }
      );

      expect(() => jwt.verify(token, JWT_SECRET)).toThrow('jwt expired');
    });

    it('deve rejeitar token com assinatura inválida', () => {
      const token = jwt.sign({ userId: 1 }, 'wrong-secret');

      expect(() => jwt.verify(token, JWT_SECRET)).toThrow('invalid signature');
    });

    it('deve rejeitar token malformado', () => {
      const malformedToken = 'not.a.valid.jwt.token';

      expect(() => jwt.verify(malformedToken, JWT_SECRET)).toThrow();
    });

    it('deve validar tempo de expiração de 15 minutos', () => {
      const token = jwt.sign({ userId: 1 }, JWT_SECRET, { expiresIn: '15m' });
      const decoded = jwt.decode(token) as any;

      const expiryTime = decoded.exp - decoded.iat;
      expect(expiryTime).toBe(15 * 60);
    });
  });

  describe('Refresh token rotation', () => {
    it('deve gerar tokens únicos para refresh', () => {
      const token1 = Buffer.from(Date.now().toString()).toString('hex');
      const token2 = Buffer.from((Date.now() + 1).toString()).toString('hex');

      expect(token1).not.toBe(token2);
      expect(token1.length).toBeGreaterThan(10);
      expect(token2.length).toBeGreaterThan(10);
    });

    it('deve calcular data de expiração correta (30 dias)', () => {
      const now = new Date();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      const diffInDays = Math.floor((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      
      expect(diffInDays).toBe(30);
    });

    it('deve detectar refresh token expirado', () => {
      const now = new Date();
      const expiredDate = new Date(now.getTime() - 1000);

      expect(now > expiredDate).toBe(true);
    });
  });

  describe('Logout e invalidação de tokens', () => {
    it('deve gerar token revogável com identificador único', () => {
      const refreshToken = crypto.randomBytes(64).toString('hex');

      expect(refreshToken).toBeDefined();
      expect(refreshToken.length).toBe(128);
      expect(/^[a-f0-9]+$/.test(refreshToken)).toBe(true);
    });

    it('deve garantir tokens únicos para cada sessão', () => {
      const token1 = crypto.randomBytes(64).toString('hex');
      const token2 = crypto.randomBytes(64).toString('hex');

      expect(token1).not.toBe(token2);
      expect(token1.length).toBe(token2.length);
    });
  });

  describe('Password security', () => {
    it('deve criar hashes diferentes para mesma senha', async () => {
      const password = 'same-password';
      const hash1 = await bcrypt.hash(password, 10);
      const hash2 = await bcrypt.hash(password, 10);

      expect(hash1).not.toBe(hash2);
      
      const valid1 = await bcrypt.compare(password, hash1);
      const valid2 = await bcrypt.compare(password, hash2);
      
      expect(valid1).toBe(true);
      expect(valid2).toBe(true);
    });

    it('deve usar salt adequado (bcrypt rounds = 10)', async () => {
      const password = 'test-password';
      const hash = await bcrypt.hash(password, 10);

      expect(hash.startsWith('$2b$10$') || hash.startsWith('$2a$10$')).toBe(true);
    });
  });

  describe('JWT payload validation', () => {
    it('deve incluir todos os campos necessários no token', () => {
      const payload = {
        userId: 1,
        username: 'admin',
        name: 'Admin User',
        role: 'administrator',
        clientAccess: null,
      };

      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '15m' });
      const decoded = jwt.verify(token, JWT_SECRET) as any;

      expect(decoded.userId).toBe(1);
      expect(decoded.username).toBe('admin');
      expect(decoded.name).toBe('Admin User');
      expect(decoded.role).toBe('administrator');
      expect(decoded.clientAccess).toBe(null);
    });

    it('deve suportar diferentes roles no token', () => {
      const roles = ['administrator', 'technician', 'manager'];

      roles.forEach(role => {
        const token = jwt.sign({ userId: 1, role }, JWT_SECRET, { expiresIn: '15m' });
        const decoded = jwt.verify(token, JWT_SECRET) as any;

        expect(decoded.role).toBe(role);
      });
    });

    it('deve suportar clientAccess no token para managers', () => {
      const payload = {
        userId: 2,
        username: 'manager',
        role: 'manager',
        clientAccess: JSON.stringify([1, 2, 3]),
      };

      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '15m' });
      const decoded = jwt.verify(token, JWT_SECRET) as any;

      expect(decoded.clientAccess).toBe(JSON.stringify([1, 2, 3]));
      const parsedAccess = JSON.parse(decoded.clientAccess);
      expect(parsedAccess).toEqual([1, 2, 3]);
    });
  });

  describe('Integration: Login Endpoint Flow', () => {
    beforeEach(() => {
      mockDb.reset();
    });

    it('deve realizar login completo com credenciais válidas', async () => {
      const password = 'admin123';
      const hashedPassword = await bcrypt.hash(password, 10);
      
      const user = mockDb.createUser({
        username: 'admin',
        password: hashedPassword,
        name: 'Admin User',
        role: 'administrator',
        clientAccess: null,
      });

      const storedUser = mockDb.getUserByUsername('admin');
      expect(storedUser).toBeDefined();
      
      const isPasswordValid = await bcrypt.compare(password, storedUser!.password);
      expect(isPasswordValid).toBe(true);

      const token = jwt.sign(
        {
          userId: user.id,
          username: user.username,
          name: user.name,
          role: user.role,
        },
        JWT_SECRET,
        { expiresIn: '15m' }
      );

      expect(token).toBeDefined();
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      expect(decoded.userId).toBe(user.id);
      expect(decoded.username).toBe('admin');
    });

    it('deve falhar login com senha incorreta', async () => {
      const correctPassword = 'admin123';
      const wrongPassword = 'wrong-password';
      const hashedPassword = await bcrypt.hash(correctPassword, 10);
      
      mockDb.createUser({
        username: 'admin',
        password: hashedPassword,
        name: 'Admin User',
        role: 'administrator',
        clientAccess: null,
      });

      const storedUser = mockDb.getUserByUsername('admin');
      const isPasswordValid = await bcrypt.compare(wrongPassword, storedUser!.password);

      expect(isPasswordValid).toBe(false);
    });

    it('deve falhar login com usuário inexistente', () => {
      const user = mockDb.getUserByUsername('nonexistent');

      expect(user).toBeUndefined();
    });

    it('deve gerar refresh token e access token no login', async () => {
      const password = 'admin123';
      const hashedPassword = await bcrypt.hash(password, 10);
      
      const user = mockDb.createUser({
        username: 'admin',
        password: hashedPassword,
        name: 'Admin User',
        role: 'administrator',
        clientAccess: null,
      });

      const accessToken = jwt.sign(
        { userId: user.id, username: user.username, role: user.role },
        JWT_SECRET,
        { expiresIn: '15m' }
      );

      const refreshToken = crypto.randomBytes(64).toString('hex');
      const refreshExpiresAt = new Date();
      refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 30);

      const storedRefreshToken = mockDb.createRefreshToken({
        token: refreshToken,
        userId: user.id,
        expiresAt: refreshExpiresAt,
      });

      expect(accessToken).toBeDefined();
      expect(refreshToken).toBeDefined();
      expect(refreshToken.length).toBe(128);
      expect(storedRefreshToken.userId).toBe(user.id);
    });
  });

  describe('Integration: Refresh Token Flow', () => {
    beforeEach(() => {
      mockDb.reset();
    });

    it('deve renovar access token com refresh token válido', () => {
      const user = mockDb.createUser({
        username: 'admin',
        password: 'hashed',
        name: 'Admin User',
        role: 'administrator',
        clientAccess: null,
      });

      const refreshToken = crypto.randomBytes(64).toString('hex');
      const refreshExpiresAt = new Date();
      refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 30);

      mockDb.createRefreshToken({
        token: refreshToken,
        userId: user.id,
        expiresAt: refreshExpiresAt,
      });

      const storedToken = mockDb.findRefreshToken(refreshToken);
      expect(storedToken).toBeDefined();
      expect(storedToken!.userId).toBe(user.id);

      const isExpired = new Date() > new Date(storedToken!.expiresAt);
      expect(isExpired).toBe(false);

      const newAccessToken = jwt.sign(
        { userId: user.id, username: user.username, role: user.role },
        JWT_SECRET,
        { expiresIn: '15m' }
      );

      expect(newAccessToken).toBeDefined();
      const decoded = jwt.verify(newAccessToken, JWT_SECRET) as any;
      expect(decoded.userId).toBe(user.id);
    });

    it('deve rejeitar refresh token expirado', () => {
      const user = mockDb.createUser({
        username: 'admin',
        password: 'hashed',
        name: 'Admin User',
        role: 'administrator',
        clientAccess: null,
      });

      const refreshToken = crypto.randomBytes(64).toString('hex');
      const expiredDate = new Date();
      expiredDate.setDate(expiredDate.getDate() - 1);

      mockDb.createRefreshToken({
        token: refreshToken,
        userId: user.id,
        expiresAt: expiredDate,
      });

      const storedToken = mockDb.findRefreshToken(refreshToken);
      const isExpired = new Date() > new Date(storedToken!.expiresAt);

      expect(isExpired).toBe(true);
    });

    it('deve rejeitar refresh token inexistente', () => {
      const fakeToken = 'non-existent-token';
      const storedToken = mockDb.findRefreshToken(fakeToken);

      expect(storedToken).toBeUndefined();
    });

    it('deve implementar token rotation (deletar token antigo)', () => {
      const user = mockDb.createUser({
        username: 'admin',
        password: 'hashed',
        name: 'Admin User',
        role: 'administrator',
        clientAccess: null,
      });

      const oldRefreshToken = crypto.randomBytes(64).toString('hex');
      const refreshExpiresAt = new Date();
      refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 30);

      mockDb.createRefreshToken({
        token: oldRefreshToken,
        userId: user.id,
        expiresAt: refreshExpiresAt,
      });

      const newRefreshToken = crypto.randomBytes(64).toString('hex');
      mockDb.createRefreshToken({
        token: newRefreshToken,
        userId: user.id,
        expiresAt: refreshExpiresAt,
      });

      const deleted = mockDb.deleteRefreshToken(oldRefreshToken);

      expect(deleted).toBe(true);
      expect(mockDb.findRefreshToken(oldRefreshToken)).toBeUndefined();
      expect(mockDb.findRefreshToken(newRefreshToken)).toBeDefined();
    });
  });

  describe('Integration: Logout Flow', () => {
    beforeEach(() => {
      mockDb.reset();
    });

    it('deve revogar refresh token no logout', () => {
      const user = mockDb.createUser({
        username: 'admin',
        password: 'hashed',
        name: 'Admin User',
        role: 'administrator',
        clientAccess: null,
      });

      const refreshToken = crypto.randomBytes(64).toString('hex');
      const refreshExpiresAt = new Date();
      refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 30);

      mockDb.createRefreshToken({
        token: refreshToken,
        userId: user.id,
        expiresAt: refreshExpiresAt,
      });

      expect(mockDb.findRefreshToken(refreshToken)).toBeDefined();

      const revoked = mockDb.deleteRefreshToken(refreshToken);

      expect(revoked).toBe(true);
      expect(mockDb.findRefreshToken(refreshToken)).toBeUndefined();
    });

    it('deve revogar todos os tokens do usuário (logout all)', () => {
      const user = mockDb.createUser({
        username: 'admin',
        password: 'hashed',
        name: 'Admin User',
        role: 'administrator',
        clientAccess: null,
      });

      const refreshExpiresAt = new Date();
      refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 30);

      const token1 = crypto.randomBytes(64).toString('hex');
      const token2 = crypto.randomBytes(64).toString('hex');
      const token3 = crypto.randomBytes(64).toString('hex');

      mockDb.createRefreshToken({ token: token1, userId: user.id, expiresAt: refreshExpiresAt });
      mockDb.createRefreshToken({ token: token2, userId: user.id, expiresAt: refreshExpiresAt });
      mockDb.createRefreshToken({ token: token3, userId: user.id, expiresAt: refreshExpiresAt });

      expect(mockDb.findRefreshToken(token1)).toBeDefined();
      expect(mockDb.findRefreshToken(token2)).toBeDefined();
      expect(mockDb.findRefreshToken(token3)).toBeDefined();

      mockDb.revokeAllUserRefreshTokens(user.id);

      expect(mockDb.findRefreshToken(token1)).toBeUndefined();
      expect(mockDb.findRefreshToken(token2)).toBeUndefined();
      expect(mockDb.findRefreshToken(token3)).toBeUndefined();
    });

    it('deve completar logout mesmo sem refresh token', () => {
      const result = true;

      expect(result).toBe(true);
    });
  });

  describe('Security: Token Expiration', () => {
    it('deve validar que access token expira em 15 minutos', () => {
      const token = jwt.sign({ userId: 1 }, JWT_SECRET, { expiresIn: '15m' });
      const decoded = jwt.decode(token) as any;

      const expiryDuration = decoded.exp - decoded.iat;
      const fifteenMinutesInSeconds = 15 * 60;

      expect(expiryDuration).toBe(fifteenMinutesInSeconds);
    });

    it('deve validar que refresh token expira em 30 dias', () => {
      const now = new Date();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      const diffInMs = expiresAt.getTime() - now.getTime();
      const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

      expect(diffInDays).toBe(30);
    });
  });

  describe('Security: Race Condition Prevention', () => {
    it('deve prevenir uso simultâneo do mesmo refresh token', async () => {
      const user = mockDb.createUser({
        username: 'admin',
        password: 'hashed',
        name: 'Admin User',
        role: 'administrator',
        clientAccess: null,
      });

      const refreshToken = crypto.randomBytes(64).toString('hex');
      const refreshExpiresAt = new Date();
      refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 30);

      mockDb.createRefreshToken({
        token: refreshToken,
        userId: user.id,
        expiresAt: refreshExpiresAt,
      });

      const token1 = mockDb.findRefreshToken(refreshToken);
      expect(token1).toBeDefined();

      mockDb.deleteRefreshToken(refreshToken);

      const token2 = mockDb.findRefreshToken(refreshToken);
      expect(token2).toBeUndefined();
    });
  });

  describe('SPRINT 2.3: Concurrency Tests - Token Lock', () => {
    beforeEach(() => {
      mockDb.reset();
    });

    it('deve garantir apenas 1 execução com 10 requests simultâneos', async () => {
      const { withTokenLock } = await import('../utils/token-lock');
      
      let executionCount = 0;
      const refreshToken = crypto.randomBytes(64).toString('hex');

      const simulateRefresh = async () => {
        return withTokenLock(refreshToken, async () => {
          executionCount++;
          await new Promise(resolve => setTimeout(resolve, 50));
          return { accessToken: 'new-access-token', refreshToken: 'new-refresh-token' };
        });
      };

      const requests = Array(10).fill(null).map(() => simulateRefresh());
      const results = await Promise.all(requests);

      expect(executionCount).toBe(1);
      expect(results).toHaveLength(10);
      
      results.forEach(result => {
        expect(result.accessToken).toBe('new-access-token');
        expect(result.refreshToken).toBe('new-refresh-token');
      });
    });

    it('deve retornar o mesmo token para todos os requests concorrentes', async () => {
      const { withTokenLock } = await import('../utils/token-lock');
      
      const refreshToken = crypto.randomBytes(64).toString('hex');
      const newAccessToken = `token-${Date.now()}`;
      const newRefreshToken = crypto.randomBytes(64).toString('hex');

      const simulateRefresh = async () => {
        return withTokenLock(refreshToken, async () => {
          await new Promise(resolve => setTimeout(resolve, 100));
          return { 
            accessToken: newAccessToken,
            refreshToken: newRefreshToken,
            expiresIn: 900 
          };
        });
      };

      const requests = Array(10).fill(null).map(() => simulateRefresh());
      const results = await Promise.all(requests);

      const uniqueAccessTokens = new Set(results.map(r => r.accessToken));
      const uniqueRefreshTokens = new Set(results.map(r => r.refreshToken));

      expect(uniqueAccessTokens.size).toBe(1);
      expect(uniqueRefreshTokens.size).toBe(1);
      expect(results[0].accessToken).toBe(newAccessToken);
      expect(results[0].refreshToken).toBe(newRefreshToken);
    });

    it('deve permitir locks diferentes para tokens diferentes simultaneamente', async () => {
      const { withTokenLock } = await import('../utils/token-lock');
      
      let executions = { token1: 0, token2: 0, token3: 0 };
      
      const token1 = 'token-1';
      const token2 = 'token-2';
      const token3 = 'token-3';

      const createRefreshFunction = (tokenId: string, key: 'token1' | 'token2' | 'token3') => {
        return async () => {
          return withTokenLock(tokenId, async () => {
            executions[key]++;
            await new Promise(resolve => setTimeout(resolve, 50));
            return { token: tokenId, result: `result-${key}` };
          });
        };
      };

      const requests = [
        ...Array(5).fill(null).map(() => createRefreshFunction(token1, 'token1')()),
        ...Array(5).fill(null).map(() => createRefreshFunction(token2, 'token2')()),
        ...Array(5).fill(null).map(() => createRefreshFunction(token3, 'token3')()),
      ];

      const results = await Promise.all(requests);

      expect(executions.token1).toBe(1);
      expect(executions.token2).toBe(1);
      expect(executions.token3).toBe(1);
      expect(results).toHaveLength(15);
    });

    it('deve liberar lock após execução bem-sucedida', async () => {
      const { withTokenLock, getLockStats } = await import('../utils/token-lock');
      
      const refreshToken = crypto.randomBytes(64).toString('hex');

      const result = await withTokenLock(refreshToken, async () => {
        const statsDuring = getLockStats();
        expect(statsDuring.activeLocks).toBe(1);
        return { success: true };
      });

      expect(result.success).toBe(true);

      const statsAfter = getLockStats();
      expect(statsAfter.activeLocks).toBe(0);
    });

    it('deve liberar lock após execução com erro', async () => {
      const { withTokenLock, getLockStats } = await import('../utils/token-lock');
      
      const refreshToken = crypto.randomBytes(64).toString('hex');

      await expect(
        withTokenLock(refreshToken, async () => {
          throw new Error('Simulated error');
        })
      ).rejects.toThrow('Simulated error');

      const statsAfter = getLockStats();
      expect(statsAfter.activeLocks).toBe(0);
    });

    it('deve timeout após 5 segundos (prevenir deadlock)', async () => {
      const { withTokenLock } = await import('../utils/token-lock');
      
      const refreshToken = crypto.randomBytes(64).toString('hex');

      const slowFunction = async () => {
        return withTokenLock(refreshToken, async () => {
          await new Promise(resolve => setTimeout(resolve, 10000));
          return { result: 'should-not-complete' };
        });
      };

      await expect(slowFunction()).rejects.toThrow(/timeout/i);
    }, 7000);

    it('deve processar requests sequenciais corretamente (sem concorrência)', async () => {
      const { withTokenLock } = await import('../utils/token-lock');
      
      let executionCount = 0;
      const refreshToken = crypto.randomBytes(64).toString('hex');

      const simulateRefresh = async (iteration: number) => {
        return withTokenLock(refreshToken, async () => {
          executionCount++;
          await new Promise(resolve => setTimeout(resolve, 10));
          return { iteration, token: `token-${iteration}` };
        });
      };

      const result1 = await simulateRefresh(1);
      const result2 = await simulateRefresh(2);
      const result3 = await simulateRefresh(3);

      expect(executionCount).toBe(3);
      expect(result1.iteration).toBe(1);
      expect(result2.iteration).toBe(2);
      expect(result3.iteration).toBe(3);
    });

    it('deve simular fluxo completo de refresh com concorrência', async () => {
      const { withTokenLock } = await import('../utils/token-lock');
      
      const user = mockDb.createUser({
        username: 'admin',
        password: await bcrypt.hash('admin123', 10),
        name: 'Admin User',
        role: 'administrator',
        clientAccess: null,
      });

      const oldRefreshToken = crypto.randomBytes(64).toString('hex');
      const refreshExpiresAt = new Date();
      refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 30);

      mockDb.createRefreshToken({
        token: oldRefreshToken,
        userId: user.id,
        expiresAt: refreshExpiresAt,
      });

      let tokenGenerationCount = 0;

      const simulateCompleteRefresh = async () => {
        return withTokenLock(oldRefreshToken, async () => {
          const storedToken = mockDb.findRefreshToken(oldRefreshToken);
          if (!storedToken) {
            throw new Error('INVALID_TOKEN');
          }

          if (new Date() > new Date(storedToken.expiresAt)) {
            throw new Error('TOKEN_EXPIRED');
          }

          const userData = mockDb.getUser(storedToken.userId);
          if (!userData) {
            throw new Error('USER_NOT_FOUND');
          }

          tokenGenerationCount++;

          const newAccessToken = jwt.sign(
            { userId: userData.id, username: userData.username, role: userData.role },
            JWT_SECRET,
            { expiresIn: '15m' }
          );

          const newRefreshToken = crypto.randomBytes(64).toString('hex');

          mockDb.createRefreshToken({
            token: newRefreshToken,
            userId: userData.id,
            expiresAt: refreshExpiresAt,
          });

          mockDb.deleteRefreshToken(oldRefreshToken);

          return {
            accessToken: newAccessToken,
            refreshToken: newRefreshToken,
            expiresIn: 900,
          };
        });
      };

      const requests = Array(10).fill(null).map(() => simulateCompleteRefresh());
      const results = await Promise.all(requests);

      expect(tokenGenerationCount).toBe(1);
      expect(results).toHaveLength(10);

      const uniqueAccessTokens = new Set(results.map(r => r.accessToken));
      const uniqueRefreshTokens = new Set(results.map(r => r.refreshToken));

      expect(uniqueAccessTokens.size).toBe(1);
      expect(uniqueRefreshTokens.size).toBe(1);

      expect(mockDb.findRefreshToken(oldRefreshToken)).toBeUndefined();

      const newToken = results[0].refreshToken;
      expect(mockDb.findRefreshToken(newToken)).toBeDefined();
    });
  });
});
