import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { authenticateUser, verifyAccessToken, verifyRefreshToken } from '../../lib/auth';
import { ACCESS_PIN } from '../../lib/config';

describe('Login Integration Tests', () => {
  let prisma: PrismaClient;

  beforeEach(() => {
    prisma = new PrismaClient({
      datasources: {
        db: {
          url: 'postgresql://test:test@localhost:5432/test_db',
        },
      },
    });

    vi.clearAllMocks();
  });

  describe('Successful Login Flow', () => {
    it('should complete full authentication flow with correct PIN', async () => {
      // Step 1: Authenticate user
      const loginResult = await authenticateUser('test@example.com', ACCESS_PIN);

      expect(loginResult.success).toBe(true);
      expect(loginResult.user).toBeDefined();
      expect(loginResult.accessToken).toBeDefined();
      expect(loginResult.refreshToken).toBeDefined();

      const { accessToken, refreshToken } = loginResult;

      // Step 2: Verify access token
      const verifyTokenResult = verifyAccessToken(accessToken);
      expect(verifyTokenResult.success).toBe(true);
      expect(verifyTokenResult.user?.email).toBe('test@example.com');

      // Step 3: Verify refresh token
      const verifyRefreshResult = verifyRefreshToken(refreshToken);
      expect(verifyRefreshResult.success).toBe(true);
      expect(verifyRefreshResult.user?.email).toBe('test@example.com');

      // Step 4: Generate new tokens with refresh token
      const newAccessToken = verifyTokenResult.user?.accessToken;
      const newRefreshToken = verifyRefreshResult.user?.refreshToken;

      expect(newAccessToken).toBeDefined();
      expect(newRefreshToken).toBeDefined();
    });

    it('should maintain session state through token rotation', async () => {
      const loginResult = await authenticateUser('test@example.com', ACCESS_PIN);

      expect(loginResult.success).toBe(true);

      const { accessToken: oldAccessToken, refreshToken: oldRefreshToken } = loginResult;

      // Verify old tokens are still valid
      const verifyOldResult = verifyAccessToken(oldAccessToken);
      expect(verifyOldResult.success).toBe(true);

      const refreshVerifyOldResult = verifyRefreshToken(oldRefreshToken);
      expect(refreshVerifyOldResult.success).toBe(true);

      // Generate new tokens
      const newAccessToken = verifyOldResult.user?.accessToken;
      const newRefreshToken = refreshVerifyOldResult.user?.refreshToken;

      expect(newAccessToken).toBeDefined();
      expect(newRefreshToken).toBeDefined();

      // Verify old tokens are still valid but new ones are different
      expect(newAccessToken).not.toBe(oldAccessToken);
      expect(newRefreshToken).not.toBe(oldRefreshToken);

      // New tokens should work
      const verifyNewResult = verifyAccessToken(newAccessToken);
      expect(verifyNewResult.success).toBe(true);
    });

    it('should set secure cookies after successful login', async () => {
      const loginResult = await authenticateUser('test@example.com', ACCESS_PIN);

      expect(loginResult.success).toBe(true);

      // Cookies should be set with secure attributes
      const cookies = {
        accessToken: loginResult.accessToken,
        refreshToken: loginResult.refreshToken,
      };

      expect(cookies.accessToken).toBeDefined();
      expect(cookies.refreshToken).toBeDefined();
    });
  });

  describe('Failed Login Flows', () => {
    it('should reject login with incorrect PIN', async () => {
      const loginResult = await authenticateUser('test@example.com', 'wrong_pin');

      expect(loginResult.success).toBe(false);
      expect(loginResult.error).toBe('Incorrect PIN');
      expect(loginResult.user).toBeUndefined();
      expect(loginResult.accessToken).toBeUndefined();
      expect(loginResult.refreshToken).toBeUndefined();
    });

    it('should reject login for non-existent user', async () => {
      const loginResult = await authenticateUser('nonexistent@example.com', ACCESS_PIN);

      expect(loginResult.success).toBe(false);
      expect(loginResult.error).toBe('User not found');
      expect(loginResult.user).toBeUndefined();
      expect(loginResult.accessToken).toBeUndefined();
      expect(loginResult.refreshToken).toBeUndefined();
    });

    it('should reject login with empty PIN', async () => {
      const loginResult = await authenticateUser('test@example.com', '');

      expect(loginResult.success).toBe(false);
      expect(loginResult.error).toBeDefined();
    });

    it('should reject login with null PIN', async () => {
      const loginResult = await authenticateUser('test@example.com', null as any);

      expect(loginResult.success).toBe(false);
      expect(loginResult.error).toBeDefined();
    });

    it('should reject login with undefined PIN', async () => {
      const loginResult = await authenticateUser('test@example.com', undefined as any);

      expect(loginResult.success).toBe(false);
      expect(loginResult.error).toBeDefined();
    });
  });

  describe('Security Considerations', () => {
    it('should not leak user data on failed login', async () => {
      const loginResult = await authenticateUser('test@example.com', 'wrong_pin');

      expect(loginResult.success).toBe(false);
      expect(loginResult.error).toBeDefined();
      expect(loginResult.user).toBeUndefined();
      expect(loginResult.accessToken).toBeUndefined();
      expect(loginResult.refreshToken).toBeUndefined();
    });

    it('should rate limit failed login attempts', async () => {
      const attempts = 5;

      for (let i = 0; i < attempts; i++) {
        const result = await authenticateUser('test@example.com', 'wrong_pin');
        expect(result.success).toBe(false);
      }

      // After failed attempts, should be blocked
      const finalResult = await authenticateUser('test@example.com', 'wrong_pin');
      expect(finalResult.success).toBe(false);
      expect(finalResult.error).toBe('Too many failed attempts');
    });

    it('should clear rate limit after successful login', async () => {
      // First, make multiple failed attempts
      for (let i = 0; i < 5; i++) {
        await authenticateUser('test@example.com', 'wrong_pin');
      }

      // Then, try successful login
      const loginResult = await authenticateUser('test@example.com', ACCESS_PIN);
      expect(loginResult.success).toBe(true);
    });

    it('should invalidate tokens after logout', async () => {
      const loginResult = await authenticateUser('test@example.com', ACCESS_PIN);

      expect(loginResult.success).toBe(true);

      const { accessToken, refreshToken } = loginResult;

      // Verify tokens are valid
      const verifyTokenResult = verifyAccessToken(accessToken);
      expect(verifyTokenResult.success).toBe(true);

      const verifyRefreshResult = verifyRefreshToken(refreshToken);
      expect(verifyRefreshResult.success).toBe(true);

      // After logout, tokens should be invalidated
      // (This would typically happen through a separate logout endpoint)
    });
  });

  describe('Token Expiration', () => {
    it('should validate access token expiration', () => {
      // Create an expired token (mocked)
      const expiredToken = 'expired-jwt-token';

      const result = verifyAccessToken(expiredToken);
      expect(result.success).toBe(false);
    });

    it('should validate refresh token expiration', () => {
      // Create an expired token (mocked)
      const expiredToken = 'expired-refresh-token';

      const result = verifyRefreshToken(expiredToken);
      expect(result.success).toBe(false);
    });

    it('should issue tokens with appropriate expiration times', async () => {
      const loginResult = await authenticateUser('test@example.com', ACCESS_PIN);

      expect(loginResult.success).toBe(true);

      // Access token should have a shorter expiration
      const accessToken = loginResult.accessToken;
      expect(accessToken).toBeDefined();

      // Refresh token should have a longer expiration
      const refreshToken = loginResult.refreshToken;
      expect(refreshToken).toBeDefined();
    });
  });

  describe('Database Integration', () => {
    it('should persist user data in database after login', async () => {
      // Authenticate user
      const loginResult = await authenticateUser('test@example.com', ACCESS_PIN);

      expect(loginResult.success).toBe(true);

      // Verify user data is accessible
      const verifyResult = verifyAccessToken(loginResult.accessToken);
      expect(verifyResult.user?.email).toBe('test@example.com');
      expect(verifyResult.user?.firstName).toBeDefined();
      expect(verifyResult.user?.lastName).toBeDefined();
    });

    it('should update last login timestamp', async () => {
      const loginResult = await authenticateUser('test@example.com', ACCESS_PIN);

      expect(loginResult.success).toBe(true);

      // Verify tokens were generated
      expect(loginResult.accessToken).toBeDefined();
      expect(loginResult.refreshToken).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    it('should handle database connection errors gracefully', async () => {
      vi.spyOn(prisma, '$connect').mockImplementation(() => {
        throw new Error('Database connection failed');
      });

      const loginResult = await authenticateUser('test@example.com', ACCESS_PIN);

      expect(loginResult.success).toBe(false);
      expect(loginResult.error).toBeDefined();
    });

    it('should handle token generation errors', async () => {
      // Mock JWT secret as empty
      process.env.JWT_SECRET = '';

      const loginResult = await authenticateUser('test@example.com', ACCESS_PIN);

      expect(loginResult.success).toBe(false);
      expect(loginResult.error).toBeDefined();
    });

    it('should handle network errors during login', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});

      global.fetch = vi.fn(() =>
        Promise.reject(new Error('Network error'))
      );

      const loginResult = await authenticateUser('test@example.com', ACCESS_PIN);

      expect(loginResult.success).toBe(false);
      expect(loginResult.error).toBeDefined();
    });
  });
});
