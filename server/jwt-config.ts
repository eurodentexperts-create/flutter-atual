import jwt from 'jsonwebtoken';
import crypto from 'crypto';

// JWT Secrets (em produção, usar variáveis de ambiente)
export const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'gsa-access-secret-key-change-in-production';
export const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'gsa-refresh-secret-key-change-in-production';

// Durações dos tokens
export const ACCESS_TOKEN_EXPIRY = '15m'; // 15 minutos
export const REFRESH_TOKEN_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000; // 30 dias em ms
export const REFRESH_TOKEN_EXPIRY_JWT = '30d'; // 30 dias para JWT

// Interface do payload JWT
export interface JWTPayload {
  userId: number;
  username: string;
  name: string;
  role: string;
  clientAccess?: string | null;
}

// Gerar Access Token (JWT assinado)
export function generateAccessToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_ACCESS_SECRET, { 
    expiresIn: ACCESS_TOKEN_EXPIRY 
  });
}

// Gerar Refresh Token (string aleatória)
export function generateRefreshToken(): string {
  return crypto.randomBytes(64).toString('hex');
}

// Verificar Access Token
export function verifyAccessToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_ACCESS_SECRET) as JWTPayload;
  } catch (error) {
    return null;
  }
}
