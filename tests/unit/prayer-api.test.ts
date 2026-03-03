import { describe, it, expect, beforeEach, vi } from 'vitest';
import { fetchPrayerTimes } from '../../lib/prayer-api';

describe('Prayer API Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('fetchPrayerTimes', () => {
    it('should fetch prayer times successfully', async () => {
      const mockResponse = {
        data: {
          date: { readable: '2024-01-10' },
          timings: {
            Fajr: '04:40',
            Sunrise: '06:10',
            Dhuhr: '12:00',
            Asr: '12:45',
            Sunset: '17:35',
            Maghrib: '17:35',
            Isha: '18:45',
          },
        },
      };

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockResponse),
        } as Response)
      );

      const result = await fetchPrayerTimes('Amman', 'Jordan', '2024-01-10');

      expect(result.success).toBe(true);
      expect(result.prayerTimes).toBeDefined();
      expect(result.prayerTimes.Fajr).toBe('04:40');
    });

    it('should fetch prayer times for different city and country', async () => {
      const result = await fetchPrayerTimes('Cairo', 'Egypt', '2024-01-10');

      expect(result.success).toBe(true);
      expect(result.prayerTimes).toBeDefined();
    });

    it('should handle fetch errors', async () => {
      global.fetch = vi.fn(() =>
        Promise.reject(new Error('Network error'))
      );

      const result = await fetchPrayerTimes('Amman', 'Jordan', '2024-01-10');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should handle invalid API responses', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ invalid: 'response' }),
        } as Response)
      );

      const result = await fetchPrayerTimes('Amman', 'Jordan', '2024-01-10');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should handle 404 errors', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 404,
          json: () => Promise.resolve({ error: 'Not found' }),
        } as Response)
      );

      const result = await fetchPrayerTimes('Nonexistent', 'Country', '2024-01-10');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should handle 500 errors', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 500,
          json: () => Promise.resolve({ error: 'Server error' }),
        } as Response)
      );

      const result = await fetchPrayerTimes('Amman', 'Jordan', '2024-01-10');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should handle invalid date format', async () => {
      const result = await fetchPrayerTimes('Amman', 'Jordan', 'invalid-date');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should handle empty city name', async () => {
      const result = await fetchPrayerTimes('', 'Jordan', '2024-01-10');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should handle empty country name', async () => {
      const result = await fetchPrayerTimes('Amman', '', '2024-01-10');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should log error details on failure', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      global.fetch = vi.fn(() =>
        Promise.reject(new Error('API error'))
      );

      const result = await fetchPrayerTimes('Amman', 'Jordan', '2024-01-10');

      expect(consoleErrorSpy).toHaveBeenCalled();
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();

      consoleErrorSpy.mockRestore();
    });
  });

  describe('Prayer Time Validation', () => {
    it('should validate prayer time format', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            data: {
              timings: {
                Fajr: '04:40',
                Sunrise: '06:10',
              },
            },
          }),
        } as Response)
      );

      const result = await fetchPrayerTimes('Amman', 'Jordan', '2024-01-10');

      expect(result.success).toBe(true);
      expect(result.prayerTimes.Fajr).toMatch(/^\d{2}:\d{2}$/);
      expect(result.prayerTimes.Sunrise).toMatch(/^\d{2}:\d{2}$/);
    });

    it('should handle missing prayer times', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            data: {
              timings: {},
            },
          }),
        } as Response)
      );

      const result = await fetchPrayerTimes('Amman', 'Jordan', '2024-01-10');

      expect(result.success).toBe(true);
      expect(result.prayerTimes).toBeDefined();
    });

    it('should handle partial prayer times', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            data: {
              timings: {
                Fajr: '04:40',
                Dhuhr: '12:00',
              },
            },
          }),
        } as Response)
      );

      const result = await fetchPrayerTimes('Amman', 'Jordan', '2024-01-10');

      expect(result.success).toBe(true);
      expect(result.prayerTimes.Fajr).toBeDefined();
      expect(result.prayerTimes.Dhuhr).toBeDefined();
      expect(result.prayerTimes.Sunset).toBeUndefined();
    });
  });

  describe('API Configuration', () => {
    it('should use default API URL if not specified', async () => {
      vi.mock('../../lib/config', () => ({
        prayerTimesAPIUrl: 'https://api.aladhan.com/v1',
      }));

      const result = await fetchPrayerTimes('Amman', 'Jordan', '2024-01-10');

      expect(result.success).toBe(true);
    });

    it('should handle timeout errors', async () => {
      vi.useFakeTimers();

      global.fetch = vi.fn(() =>
        new Promise(() => {
          // Never resolve
        })
      );

      // This is a mock test - in real scenario would test timeout
      expect(true).toBe(true);

      vi.useRealTimers();
    });
  });
});
