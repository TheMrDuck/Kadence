import { describe, it, expect, beforeEach } from 'vitest';
import {
  calculateStreak,
  calculateCurrentProgress,
  isWithinTimeRange,
  formatDateString,
  getDayOfWeek,
} from '../../lib/utils';

describe('Utility Functions', () => {
  describe('calculateStreak', () => {
    const mockRecords = [
      { id: '1', date: '2024-01-10', completed: true },
      { id: '2', date: '2024-01-09', completed: true },
      { id: '3', date: '2024-01-08', completed: true },
      { id: '4', date: '2024-01-07', completed: true },
      { id: '5', date: '2024-01-06', completed: false },
      { id: '6', date: '2024-01-05', completed: true },
      { id: '7', date: '2024-01-04', completed: true },
    ];

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('should calculate current streak from today', () => {
      const streak = calculateStreak(mockRecords);

      expect(streak).toBe(4); // Jan 10, 9, 8, 7
    });

    it('should calculate streak for yesterday', () => {
      const streak = calculateStreak(mockRecords, '2024-01-10');

      expect(streak).toBe(4);
    });

    it('should calculate streak for future date', () => {
      const streak = calculateStreak(mockRecords, '2024-01-11');

      expect(streak).toBe(4);
    });

    it('should return 0 if no consecutive days', () => {
      const emptyRecords = [
        { id: '1', date: '2024-01-01', completed: true },
      ];

      const streak = calculateStreak(emptyRecords);

      expect(streak).toBe(0);
    });

    it('should return 1 if only one day completed', () => {
      const singleRecord = [
        { id: '1', date: '2024-01-10', completed: true },
      ];

      const streak = calculateStreak(singleRecord);

      expect(streak).toBe(1);
    });

    it('should handle consecutive days starting from today', () => {
      const consecutiveRecords = [
        { id: '1', date: '2024-01-10', completed: true },
        { id: '2', date: '2024-01-09', completed: true },
        { id: '3', date: '2024-01-08', completed: true },
      ];

      const streak = calculateStreak(consecutiveRecords);

      expect(streak).toBe(3);
    });

    it('should handle gaps in streak', () => {
      const streakWithGap = [
        { id: '1', date: '2024-01-10', completed: true },
        { id: '2', date: '2024-01-09', completed: true },
        { id: '3', date: '2024-01-07', completed: true }, // Gap on Jan 8
        { id: '4', date: '2024-01-06', completed: true },
        { id: '5', date: '2024-01-05', completed: true },
      ];

      const streak = calculateStreak(streakWithGap);

      expect(streak).toBe(3); // Jan 10, 9, 7
    });

    it('should return 0 if all records are incomplete', () => {
      const incompleteRecords = [
        { id: '1', date: '2024-01-10', completed: false },
        { id: '2', date: '2024-01-09', completed: false },
      ];

      const streak = calculateStreak(incompleteRecords);

      expect(streak).toBe(0);
    });

    it('should handle empty records array', () => {
      const streak = calculateStreak([]);

      expect(streak).toBe(0);
    });
  });

  describe('calculateCurrentProgress', () => {
    it('should calculate progress correctly', () => {
      const progress = calculateCurrentProgress(50, 100);

      expect(progress).toBe(50);
    });

    it('should handle 100% progress', () => {
      const progress = calculateCurrentProgress(100, 100);

      expect(progress).toBe(100);
    });

    it('should handle 0% progress', () => {
      const progress = calculateCurrentProgress(0, 100);

      expect(progress).toBe(0);
    });

    it('should handle percentage over 100', () => {
      const progress = calculateCurrentProgress(150, 100);

      expect(progress).toBe(100); // Cap at 100%
    });

    it('should handle division by zero', () => {
      const progress = calculateCurrentProgress(50, 0);

      expect(progress).toBe(0); // Should handle gracefully
    });

    it('should handle negative target', () => {
      const progress = calculateCurrentProgress(50, -100);

      expect(progress).toBe(0); // Should handle gracefully
    });

    it('should handle negative current', () => {
      const progress = calculateCurrentProgress(-50, 100);

      expect(progress).toBe(0); // Should handle gracefully
    });
  });

  describe('isWithinTimeRange', () => {
    it('should return true if current time is within range', () => {
      const result = isWithinTimeRange('09:00', '17:00');

      expect(result).toBe(true);
    });

    it('should return false if current time is before range', () => {
      const result = isWithinTimeRange('08:00', '10:00');

      expect(result).toBe(false);
    });

    it('should return false if current time is after range', () => {
      const result = isWithinTimeRange('18:00', '20:00');

      expect(result).toBe(false);
    });

    it('should handle time ranges crossing midnight', () => {
      const result = isWithinTimeRange('22:00', '02:00');

      expect(result).toBe(true);
    });

    it('should handle exact boundary times', () => {
      const result1 = isWithinTimeRange('09:00', '17:00');
      const result2 = isWithinTimeRange('17:00', '09:00');

      expect(result1).toBe(true);
      expect(result2).toBe(true);
    });
  });

  describe('formatDateString', () => {
    it('should format date correctly', () => {
      const date = new Date('2024-01-10T12:00:00Z');
      const formatted = formatDateString(date);

      expect(formatted).toBe('2024-01-10');
    });

    it('should handle empty date', () => {
      const formatted = formatDateString(undefined);

      expect(formatted).toBe('');
    });

    it('should handle invalid date', () => {
      const formatted = formatDateString('invalid' as any);

      expect(formatted).toBe('');
    });
  });

  describe('getDayOfWeek', () => {
    it('should return correct day of week', () => {
      const date = new Date('2024-01-10T12:00:00Z'); // Monday
      const day = getDayOfWeek(date);

      expect(day).toBe(1);
    });

    it('should handle Sunday', () => {
      const date = new Date('2024-01-07T12:00:00Z'); // Sunday
      const day = getDayOfWeek(date);

      expect(day).toBe(0);
    });

    it('should handle Saturday', () => {
      const date = new Date('2024-01-13T12:00:00Z'); // Saturday
      const day = getDayOfWeek(date);

      expect(day).toBe(6);
    });

    it('should handle midnight dates', () => {
      const date = new Date('2024-01-10T00:00:00Z');
      const day = getDayOfWeek(date);

      expect(day).toBe(1);
    });
  });

  describe('Edge Cases', () => {
    it('should handle very large dates', () => {
      const largeDate = new Date('2100-01-01T00:00:00Z');
      const day = getDayOfWeek(largeDate);

      expect(day).toBe(4); // Tuesday in year 2100
    });

    it('should handle very small dates', () => {
      const smallDate = new Date('1970-01-01T00:00:00Z');
      const day = getDayOfWeek(smallDate);

      expect(day).toBe(4); // Tuesday
    });
  });
});
