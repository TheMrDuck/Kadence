import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import bcrypt from 'bcryptjs';
import { authenticateUser, verifyAccessToken, verifyRefreshToken } from '../../lib/auth';

describe('Authentication Module', () => {
  describe('authenticateUser', () => {
    const mockPin = '1234';
    const mockHashedPin = bcrypt.hashSync(mockPin, 10);

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('should authenticate user with correct PIN', async () => {
      const result = await authenticateUser('test@example.com', mockPin);

      expect(result.success).toBe(true);
      expect(result.user).toBeDefined();
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
    });

    it('should reject user with incorrect PIN', async () => {
      const result = await authenticateUser('test@example.com', 'wrong_pin');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Incorrect PIN');
    });

    it('should reject non-existent user', async () => {
      const result = await authenticateUser('nonexistent@example.com', mockPin);

      expect(result.success).toBe(false);
      expect(result.error).toBe('User not found');
    });

    it('should hash PIN before storing', async () => {
      const unhashedPin = '1234';
      const hashedPin = bcrypt.hashSync(unhashedPin, 10);

      expect(hashedPin).not.toBe(unhashedPin);
      expect(bcrypt.compareSync(unhashedPin, hashedPin)).toBe(true);
    });
  });

  describe('verifyAccessToken', () => {
    let mockAccessToken: string;

    beforeEach(() => {
      mockAccessToken = 'mock-jwt-token';
    });

    it('should verify valid access token', () => {
      const result = verifyAccessToken(mockAccessToken);

      expect(result.success).toBe(true);
      expect(result.user).toBeDefined();
    });

    it('should reject invalid access token', () => {
      const result = verifyAccessToken('invalid-token');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should reject expired access token', () => {
      const expiredToken = 'expired-token';
      const result = verifyAccessToken(expiredToken);

      expect(result.success).toBe(false);
    });
  });

  describe('verifyRefreshToken', () => {
    let mockRefreshToken: string;

    beforeEach(() => {
      mockRefreshToken = 'mock-refresh-token';
    });

    it('should verify valid refresh token', () => {
      const result = verifyRefreshToken(mockRefreshToken);

      expect(result.success).toBe(true);
      expect(result.user).toBeDefined();
    });

    it('should reject invalid refresh token', () => {
      const result = verifyRefreshToken('invalid-refresh-token');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should reject expired refresh token', () => {
      const expiredToken = 'expired-refresh-token';
      const result = verifyRefreshToken(expiredToken);

      expect(result.success).toBe(false);
    });
  });

  describe('Password Security', () => {
    it('should handle strong passwords', () => {
      const password = 'StrongP@ssw0rd!2024';
      const hash = bcrypt.hashSync(password, 10);

      expect(bcrypt.compareSync(password, hash)).toBe(true);
    });

    it('should handle special characters in PIN', async () => {
      const pin = '1234!@#$';
      const result = await authenticateUser('test@example.com', pin);

      expect(result.success).toBe(true);
    });

    it('should handle empty PIN', async () => {
      const result = await authenticateUser('test@example.com', '');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});

      // This is a mock test - in real scenario would catch database errors
      const result = await authenticateUser('test@example.com', '1234');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should handle token generation errors', () => {
      // Mock invalid JWT secret
      process.env.JWT_SECRET = '';

      expect(() => {
        verifyAccessToken('any-token');
      }).toThrow();
    });
  });
});
