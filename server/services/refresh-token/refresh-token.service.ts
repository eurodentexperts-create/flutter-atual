import { eq, lt, and, isNull } from "drizzle-orm";
import { refreshTokens, type RefreshToken, type InsertRefreshToken } from "@shared/schema";
import { BaseService } from "../base.service";
import bcrypt from "bcryptjs";

export class RefreshTokenService extends BaseService {
  async create(tokenData: InsertRefreshToken): Promise<RefreshToken> {
    try {
      const hashedToken = await bcrypt.hash(tokenData.token, 10);
      
      const [token] = await this.db
        .insert(refreshTokens)
        .values({
          ...tokenData,
          token: hashedToken,
        })
        .returning();
      
      this.log('Refresh token created (hashed)', { userId: token.userId });
      return token;
    } catch (error) {
      this.logError('Error creating refresh token', error);
      throw error;
    }
  }

  async findByToken(token: string): Promise<RefreshToken | undefined> {
    try {
      const allActiveTokens = await this.db
        .select()
        .from(refreshTokens)
        .where(isNull(refreshTokens.revokedAt));

      for (const storedToken of allActiveTokens) {
        const isMatch = await bcrypt.compare(token, storedToken.token);
        if (isMatch) {
          return storedToken;
        }
      }

      return undefined;
    } catch (error) {
      this.logError('Error finding refresh token', error);
      throw error;
    }
  }

  async revokeToken(token: string): Promise<boolean> {
    try {
      const foundToken = await this.findByToken(token);
      
      if (!foundToken) {
        this.log('Token not found for revocation');
        return false;
      }

      await this.db
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokens.id, foundToken.id));
      
      this.log('Refresh token revoked', { tokenId: foundToken.id });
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
      return 0;
    } catch (error) {
      this.logError('Error cleaning up expired tokens', error);
      return 0;
    }
  }

  async deleteToken(token: string): Promise<boolean> {
    try {
      const foundToken = await this.findByToken(token);
      
      if (!foundToken) {
        this.log('Token not found for deletion');
        return false;
      }

      await this.db
        .delete(refreshTokens)
        .where(eq(refreshTokens.id, foundToken.id));
      
      this.log('Refresh token deleted', { tokenId: foundToken.id });
      return true;
    } catch (error) {
      this.logError('Error deleting refresh token', error);
      return false;
    }
  }

  async getAll(): Promise<RefreshToken[]> {
    try {
      const tokens = await this.db
        .select()
        .from(refreshTokens);
      
      this.log('All refresh tokens retrieved', { count: tokens.length });
      return tokens;
    } catch (error) {
      this.logError('Error getting all refresh tokens', error);
      return [];
    }
  }
}

export const refreshTokenService = new RefreshTokenService();
