import { eq, lt, and, isNull } from "drizzle-orm";
import { refreshTokens, type RefreshToken, type InsertRefreshToken } from "@shared/schema";
import { BaseService } from "../base.service";

export class RefreshTokenService extends BaseService {
  async create(tokenData: InsertRefreshToken): Promise<RefreshToken> {
    try {
      const [token] = await this.db.insert(refreshTokens).values(tokenData).returning();
      this.log('Refresh token created', { userId: token.userId });
      return token;
    } catch (error) {
      this.logError('Error creating refresh token', error);
      throw error;
    }
  }

  async findByToken(token: string): Promise<RefreshToken | undefined> {
    try {
      const [refreshToken] = await this.db
        .select()
        .from(refreshTokens)
        .where(
          and(
            eq(refreshTokens.token, token),
            isNull(refreshTokens.revokedAt)
          )
        )
        .limit(1);
      return refreshToken;
    } catch (error) {
      this.logError('Error finding refresh token', error);
      throw error;
    }
  }

  async revokeToken(token: string): Promise<boolean> {
    try {
      const result = await this.db
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokens.token, token));
      
      this.log('Refresh token revoked', { token: token.substring(0, 10) + '...' });
      return true;
    } catch (error) {
      this.logError('Error revoking refresh token', error);
      return false;
    }
  }

  async revokeAllUserTokens(userId: number): Promise<boolean> {
    try {
      await this.db
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(refreshTokens.userId, userId),
            isNull(refreshTokens.revokedAt)
          )
        );
      
      this.log('All user tokens revoked', { userId });
      return true;
    } catch (error) {
      this.logError('Error revoking all user tokens', error);
      return false;
    }
  }

  async cleanupExpiredTokens(): Promise<number> {
    try {
      const now = new Date();
      const result = await this.db
        .delete(refreshTokens)
        .where(lt(refreshTokens.expiresAt, now));
      
      this.log('Expired tokens cleaned up');
      return 0; // SQLite doesn't return affected rows count easily
    } catch (error) {
      this.logError('Error cleaning up expired tokens', error);
      return 0;
    }
  }

  async deleteToken(token: string): Promise<boolean> {
    try {
      await this.db
        .delete(refreshTokens)
        .where(eq(refreshTokens.token, token));
      
      this.log('Refresh token deleted', { token: token.substring(0, 10) + '...' });
      return true;
    } catch (error) {
      this.logError('Error deleting refresh token', error);
      return false;
    }
  }
}

export const refreshTokenService = new RefreshTokenService();
