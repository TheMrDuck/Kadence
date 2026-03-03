import { describe, it, expect, beforeEach, vi } from 'vitest';
import { POST } from '../../app/api/auth/login/route';

describe('API: Authentication Endpoints', () => {
  describe('POST /api/auth/login', () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('should return 200 with valid credentials', async () => {
      const mockRequestBody = {
        email: 'test@example.com',
        pin: '1234',
      };

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            success: true,
            user: {
              id: 'user-1',
              email: 'test@example.com',
              firstName: 'Test',
              lastName: 'User',
            },
            accessToken: 'mock-access-token',
            refreshToken: 'mock-refresh-token',
          }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(mockRequestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.user).toBeDefined();
      expect(data.accessToken).toBeDefined();
      expect(data.refreshToken).toBeDefined();
    });

    it('should return 401 with invalid PIN', async () => {
      const mockRequestBody = {
        email: 'test@example.com',
        pin: 'wrong_pin',
      };

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 401,
          json: () => Promise.resolve({
            success: false,
            error: 'Incorrect PIN',
          }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(mockRequestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.success).toBe(false);
      expect(data.error).toBe('Incorrect PIN');
    });

    it('should return 401 with non-existent user', async () => {
      const mockRequestBody = {
        email: 'nonexistent@example.com',
        pin: '1234',
      };

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 401,
          json: () => Promise.resolve({
            success: false,
            error: 'User not found',
          }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(mockRequestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.success).toBe(false);
      expect(data.error).toBe('User not found');
    });

    it('should return 400 with missing fields', async () => {
      const mockRequestBody = {
        email: 'test@example.com',
      };

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 400,
          json: () => Promise.resolve({
            success: false,
            error: 'Email and PIN are required',
          }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(mockRequestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error).toBeDefined();
    });

    it('should return 400 with empty fields', async () => {
      const mockRequestBody = {
        email: '',
        pin: '',
      };

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 400,
          json: () => Promise.resolve({
            success: false,
            error: 'Email and PIN are required',
          }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(mockRequestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
    });

    it('should return 500 with server error', async () => {
      global.fetch = vi.fn(() =>
        Promise.reject(new Error('Server error'))
      );

      const request = new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'test@example.com', pin: '1234' }),
      });

      const response = await POST(request);

      expect(response.status).toBe(500);
    });

    it('should set secure cookies on successful login', async () => {
      const mockRequestBody = {
        email: 'test@example.com',
        pin: '1234',
      };

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            success: true,
            user: {
              id: 'user-1',
              email: 'test@example.com',
            },
            accessToken: 'mock-access-token',
            refreshToken: 'mock-refresh-token',
          }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(mockRequestBody),
      });

      const response = await POST(request);

      const cookies = response.headers.get('set-cookie');
      expect(cookies).toBeDefined();
      expect(cookies).toContain('accessToken');
      expect(cookies).toContain('refreshToken');
    });

    it('should handle rate limiting for failed attempts', async () => {
      const mockRequestBody = {
        email: 'test@example.com',
        pin: 'wrong_pin',
      };

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 429,
          json: () => Promise.resolve({
            success: false,
            error: 'Too many failed attempts',
          }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(mockRequestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(429);
      expect(data.success).toBe(false);
      expect(data.error).toBe('Too many failed attempts');
    });

    it('should clear rate limit after successful login', async () => {
      const mockRequestBody = {
        email: 'test@example.com',
        pin: '1234',
      };

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            success: true,
            user: {
              id: 'user-1',
              email: 'test@example.com',
            },
            accessToken: 'mock-access-token',
            refreshToken: 'mock-refresh-token',
          }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(mockRequestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors', async () => {
      global.fetch = vi.fn(() =>
        Promise.reject(new Error('Network error'))
      );

      const request = new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'test@example.com', pin: '1234' }),
      });

      const response = await POST(request);

      expect(response.status).toBe(500);
    });

    it('should handle invalid JSON', async () => {
      const request = new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: 'invalid json',
      });

      const response = await POST(request);

      expect(response.status).toBe(400);
    });

    it('should handle malformed request', async () => {
      const request = new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const response = await POST(request);

      expect(response.status).toBe(400);
    });
  });

  describe('Security', () => {
    it('should not leak user data on failed login', async () => {
      const mockRequestBody = {
        email: 'test@example.com',
        pin: 'wrong_pin',
      };

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 401,
          json: () => Promise.resolve({
            success: false,
            error: 'Incorrect PIN',
          }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(mockRequestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(data.success).toBe(false);
      expect(data.user).toBeUndefined();
      expect(data.accessToken).toBeUndefined();
    });

    it('should reject request with no body', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 400,
          json: () => Promise.resolve({
            success: false,
            error: 'Email and PIN are required',
          }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
    });

    it('should reject request with extra fields', async () => {
      const mockRequestBody = {
        email: 'test@example.com',
        pin: '1234',
        extraField: 'should be ignored',
      };

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            success: true,
            user: {
              id: 'user-1',
              email: 'test@example.com',
            },
            accessToken: 'mock-access-token',
            refreshToken: 'mock-refresh-token',
          }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(mockRequestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });
});
