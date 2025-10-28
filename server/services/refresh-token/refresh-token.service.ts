import { eq, lt, and, isNull, sql } from "drizzle-orm";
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
      // PERFORMANCE FIX: Only check recent tokens (last 30 days) and limit to 100
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const recentActiveTokens = await this.db
        .select()
        .from(refreshTokens)
        .where(
          and(
            isNull(refreshTokens.revokedAt),
            // Only check tokens created in last 30 days (old tokens are expired anyway)
            (() => {
              if (refreshTokens.createdAt) {
                return sql`${refreshTokens.createdAt} > ${thirtyDaysAgo.toISOString()}`;
              }
              return sql`true`;
            })()
          )
        )
        .limit(100); // Safety limit

      // Parallel bcrypt comparisons for better performance
      const matchPromises = recentActiveTokens.map(async (storedToken) => {
        const isMatch = await bcrypt.compare(token, storedToken.token);
        return isMatch ? storedToken : null;
      });

      const results = await Promise.all(matchPromises);
      const matchedToken = results.find((result) => result !== null);

      return matchedToken || undefined;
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
}

export const refreshTokenService = new RefreshTokenService();
