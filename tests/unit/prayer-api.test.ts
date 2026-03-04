import { describe, it, expect, beforeEach, vi } from 'vitest';
import axios from 'axios';
import { fetchPrayerTimes } from '../../lib/prayer-api';

// Mock axios
vi.mock('axios');
const mockedAxios = vi.mocked(axios);

describe('Prayer API Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('fetchPrayerTimes', () => {
    it('should fetch prayer times successfully', async () => {
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          data: {
            timings: {
              Fajr: '04:40',
              Sunrise: '06:10',
              Dhuhr: '12:00',
              Asr: '14:45',
              Maghrib: '17:35',
              Isha: '18:45',
            },
          },
        },
      });

      const result = await fetchPrayerTimes('Amman', 'Jordan', '5', '2024-01-10');

      expect(result.success).toBe(true);
      expect(result.prayerTimes).toBeDefined();
      expect(result.prayerTimes!.Fajr).toBe('04:40');
      expect(result.prayerTimes!.Dhuhr).toBe('12:00');
      expect(result.prayerTimes!.Maghrib).toBe('17:35');
    });

    it('should handle fetch errors (network error)', async () => {
      mockedAxios.get.mockRejectedValueOnce(new Error('Network error'));

      const result = await fetchPrayerTimes('Amman', 'Jordan', '5', '2024-01-10');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should handle invalid API responses (missing data)', async () => {
      mockedAxios.get.mockResolvedValueOnce({
        data: { invalid: 'response' },
      });

      const result = await fetchPrayerTimes('Amman', 'Jordan', '5', '2024-01-10');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid API response');
    });

    it('should handle 404 errors', async () => {
      const error: any = new Error('Not found');
      error.response = { status: 404 };

      mockedAxios.get.mockRejectedValueOnce(error);

      const result = await fetchPrayerTimes('Nonexistent', 'Country', '5', '2024-01-10');

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });

    it('should handle 500 errors', async () => {
      const error: any = new Error('Server error');
      error.response = { status: 500 };

      mockedAxios.get.mockRejectedValueOnce(error);

      const result = await fetchPrayerTimes('Amman', 'Jordan', '5', '2024-01-10');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Server error');
    });

    it('should handle invalid date format', async () => {
      const result = await fetchPrayerTimes('Amman', 'Jordan', '5', 'invalid-date');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid date format');
    });

    it('should handle empty city name', async () => {
      const result = await fetchPrayerTimes('', 'Jordan', '5', '2024-01-10');

      expect(result.success).toBe(false);
      expect(result.error).toContain('City');
    });

    it('should handle empty country name', async () => {
      const result = await fetchPrayerTimes('Amman', '', '5', '2024-01-10');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Country');
    });

    it('should log error details on failure', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => { });

      mockedAxios.get.mockRejectedValueOnce(new Error('API error'));

      const result = await fetchPrayerTimes('Amman', 'Jordan', '5', '2024-01-10');

      expect(consoleErrorSpy).toHaveBeenCalled();
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();

      consoleErrorSpy.mockRestore();
    });
  });

  describe('Prayer Time Validation', () => {
    it('should validate prayer time format', async () => {
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          data: {
            timings: {
              Fajr: '04:40',
              Sunrise: '06:10',
              Dhuhr: '12:00',
              Asr: '14:45',
              Maghrib: '17:35',
              Isha: '18:45',
            },
          },
        },
      });

      const result = await fetchPrayerTimes('Amman', 'Jordan', '5', '2024-01-10');

      expect(result.success).toBe(true);
      expect(result.prayerTimes!.Fajr).toMatch(/^\d{2}:\d{2}$/);
      expect(result.prayerTimes!.Sunrise).toMatch(/^\d{2}:\d{2}$/);
    });

    it('should handle missing prayer times (empty timings)', async () => {
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          data: {
            timings: {},
          },
        },
      });

      const result = await fetchPrayerTimes('Amman', 'Jordan', '5', '2024-01-10');

      expect(result.success).toBe(true);
      expect(result.prayerTimes).toBeDefined();
    });

    it('should handle partial prayer times', async () => {
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          data: {
            timings: {
              Fajr: '04:40',
              Dhuhr: '12:00',
            },
          },
        },
      });

      const result = await fetchPrayerTimes('Amman', 'Jordan', '5', '2024-01-10');

      expect(result.success).toBe(true);
      expect(result.prayerTimes!.Fajr).toBeDefined();
      expect(result.prayerTimes!.Dhuhr).toBeDefined();
      expect(result.prayerTimes!.Sunset).toBeUndefined();
    });
  });

  describe('API Configuration', () => {
    it('should call the API with correct params', async () => {
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          data: {
            timings: {
              Fajr: '04:40',
              Sunrise: '06:10',
              Dhuhr: '12:00',
              Asr: '14:45',
              Maghrib: '17:35',
              Isha: '18:45',
            },
          },
        },
      });

      await fetchPrayerTimes('Amman', 'Jordan', '5', '2024-01-10');

      expect(mockedAxios.get).toHaveBeenCalledWith(
        expect.stringContaining('timingsByCity'),
        expect.objectContaining({
          params: expect.objectContaining({
            city: 'Amman',
            country: 'Jordan',
          }),
          timeout: 10000,
        })
      );
    });

    it('should handle timeout errors', async () => {
      const error: any = new Error('timeout of 10000ms exceeded');
      error.code = 'ECONNABORTED';

      mockedAxios.get.mockRejectedValueOnce(error);

      const result = await fetchPrayerTimes('Amman', 'Jordan', '5', '2024-01-10');

      expect(result.success).toBe(false);
      expect(result.error).toContain('timeout');
    });
  });
});
