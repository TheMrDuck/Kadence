import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { StreakService } from '../../services/streak-service';
import { calculateStreak } from '../../lib/utils';

describe('Streak Integration Tests', () => {
  let prisma: PrismaClient;
  let streakService: StreakService;

  beforeEach(() => {
    prisma = new PrismaClient({
      datasources: {
        db: {
          url: 'postgresql://test:test@localhost:5432/test_db',
        },
      },
    });

    streakService = new StreakService(prisma);
    vi.clearAllMocks();
  });

  describe('Calculate Streak', () => {
    it('should calculate consecutive days', () => {
      const records = [
        { id: '1', date: '2024-01-10', completed: true },
        { id: '2', date: '2024-01-09', completed: true },
        { id: '3', date: '2024-01-08', completed: true },
      ];

      const streak = calculateStreak(records);

      expect(streak).toBe(3);
    });

    it('should handle gaps in streak', () => {
      const records = [
        { id: '1', date: '2024-01-10', completed: true },
        { id: '2', date: '2024-01-09', completed: true },
        { id: '3', date: '2024-01-07', completed: true }, // Gap on Jan 8
        { id: '4', date: '2024-01-06', completed: true },
        { id: '5', date: '2024-01-05', completed: true },
      ];

      const streak = calculateStreak(records);

      expect(streak).toBe(3); // Jan 10, 9, 7
    });

    it('should return 0 for no completed days', () => {
      const records = [
        { id: '1', date: '2024-01-10', completed: false },
        { id: '2', date: '2024-01-09', completed: false },
      ];

      const streak = calculateStreak(records);

      expect(streak).toBe(0);
    });

    it('should return 1 for single completed day', () => {
      const records = [
        { id: '1', date: '2024-01-10', completed: true },
      ];

      const streak = calculateStreak(records);

      expect(streak).toBe(1);
    });

    it('should handle empty records', () => {
      const streak = calculateStreak([]);

      expect(streak).toBe(0);
    });

    it('should handle incomplete records', () => {
      const records = [
        { id: '1', date: '2024-01-10', completed: false },
        { id: '2', date: '2024-01-09', completed: true },
        { id: '3', date: '2024-01-08', completed: false },
      ];

      const streak = calculateStreak(records);

      expect(streak).toBe(1);
    });
  });

  describe('Create Streak', () => {
    it('should create new streak record', async () => {
      const userId = 'user-1';
      const habitId = 'habit-1';
      const date = '2024-01-10';

      const streakRecord = await streakService.createStreakRecord(userId, habitId, date);

      expect(streakRecord).toBeDefined();
      expect(streakRecord.userId).toBe(userId);
      expect(streakRecord.habitId).toBe(habitId);
      expect(streakRecord.date).toBe(date);
      expect(streakRecord.completed).toBe(true);
    });

    it('should throw error for duplicate date', async () => {
      const userId = 'user-1';
      const habitId = 'habit-1';
      const date = '2024-01-10';

      await streakService.createStreakRecord(userId, habitId, date);

      await expect(streakService.createStreakRecord(userId, habitId, date)).rejects.toThrow('Date already recorded');
    });

    it('should handle multiple streak records for different habits', async () => {
      const userId = 'user-1';

      await streakService.createStreakRecord(userId, 'habit-1', '2024-01-10');
      await streakService.createStreakRecord(userId, 'habit-2', '2024-01-10');
      await streakService.createStreakRecord(userId, 'habit-3', '2024-01-10');

      const records = await streakService.getStreakRecords(userId, '2024-01-10');

      expect(records.length).toBe(3);
    });
  });

  describe('Get Streak', () => {
    it('should get streak for specific date', async () => {
      const userId = 'user-1';
      const habitId = 'habit-1';
      const date = '2024-01-10';

      await streakService.createStreakRecord(userId, habitId, date);

      const streak = await streakService.getStreak(userId, habitId, date);

      expect(streak).toBeDefined();
      expect(streak?.completed).toBe(true);
    });

    it('should return null for non-existent streak', async () => {
      const streak = await streakService.getStreak('user-1', 'habit-1', '2024-01-10');

      expect(streak).toBeNull();
    });

    it('should get streak records for date range', async () => {
      const userId = 'user-1';

      await streakService.createStreakRecord(userId, 'habit-1', '2024-01-10');
      await streakService.createStreakRecord(userId, 'habit-1', '2024-01-09');
      await streakService.createStreakRecord(userId, 'habit-1', '2024-01-08');
      await streakService.createStreakRecord(userId, 'habit-2', '2024-01-10');

      const records = await streakService.getStreakRecords(userId, '2024-01-10');

      expect(records.length).toBe(2);
    });

    it('should get streak records for date range with filter', async () => {
      const userId = 'user-1';

      await streakService.createStreakRecord(userId, 'habit-1', '2024-01-10');
      await streakService.createStreakRecord(userId, 'habit-1', '2024-01-09');
      await streakService.createStreakRecord(userId, 'habit-1', '2024-01-08');
      await streakService.createStreakRecord(userId, 'habit-1', '2024-01-07');

      const records = await streakService.getStreakRecords(
        userId,
        '2024-01-10',
        '2024-01-07'
      );

      expect(records.length).toBe(4);
    });

    it('should get streak records for date range with completion filter', async () => {
      const userId = 'user-1';

      await streakService.createStreakRecord(userId, 'habit-1', '2024-01-10');
      await streakService.createStreakRecord(userId, 'habit-1', '2024-01-09');
      await streakService.createStreakRecord(userId, 'habit-1', '2024-01-08');

      const completedRecords = await streakService.getStreakRecords(
        userId,
        '2024-01-10',
        '2024-01-08',
        { completed: true }
      );

      expect(completedRecords.length).toBe(3);
    });
  });

  describe('Update Streak', () => {
    it('should update streak completion status', async () => {
      const userId = 'user-1';
      const habitId = 'habit-1';
      const date = '2024-01-10';

      await streakService.createStreakRecord(userId, habitId, date);

      const updatedStreak = await streakService.updateStreakRecord(userId, habitId, date, {
        completed: false,
      });

      expect(updatedStreak.completed).toBe(false);
    });

    it('should return null for non-existent streak', async () => {
      const updatedStreak = await streakService.updateStreakRecord(
        'user-1',
        'habit-1',
        '2024-01-10',
        { completed: true }
      );

      expect(updatedStreak).toBeNull();
    });
  });

  describe('Delete Streak', () => {
    it('should delete streak record', async () => {
      const userId = 'user-1';
      const habitId = 'habit-1';
      const date = '2024-01-10';

      await streakService.createStreakRecord(userId, habitId, date);

      const deleteResult = await streakService.deleteStreakRecord(userId, habitId, date);

      expect(deleteResult).toBe(true);

      // Verify record is deleted
      const streak = await streakService.getStreak(userId, habitId, date);
      expect(streak).toBeNull();
    });

    it('should return false for non-existent streak', async () => {
      const deleteResult = await streakService.deleteStreakRecord('user-1', 'habit-1', '2024-01-10');

      expect(deleteResult).toBe(false);
    });
  });

  describe('Streak Statistics', () => {
    it('should get habit streak statistics', async () => {
      const userId = 'user-1';

      // Create consecutive streak
      await streakService.createStreakRecord(userId, 'habit-1', '2024-01-10');
      await streakService.createStreakRecord(userId, 'habit-1', '2024-01-09');
      await streakService.createStreakRecord(userId, 'habit-1', '2024-01-08');

      const stats = await streakService.getHabitStreaks(userId, 'habit-1');

      expect(stats.currentStreak).toBe(3);
      expect(stats.longestStreak).toBe(3);
    });

    it('should get all user streak statistics', async () => {
      const userId = 'user-1';

      // Create streak for habit-1
      await streakService.createStreakRecord(userId, 'habit-1', '2024-01-10');
      await streakService.createStreakRecord(userId, 'habit-1', '2024-01-09');
      await streakService.createStreakRecord(userId, 'habit-1', '2024-01-08');

      // Create streak for habit-2 with gap
      await streakService.createStreakRecord(userId, 'habit-2', '2024-01-10');
      await streakService.createStreakRecord(userId, 'habit-2', '2024-01-09');
      await streakService.createStreakRecord(userId, 'habit-2', '2024-01-07'); // Gap

      const allStats = await streakService.getAllHabitStreaks(userId);

      expect(allStats.length).toBe(2);
    });

    it('should calculate completion rate for date range', async () => {
      const userId = 'user-1';
      const habitId = 'habit-1';

      // 7 days with 5 completed
      await streakService.createStreakRecord(userId, habitId, '2024-01-10');
      await streakService.createStreakRecord(userId, habitId, '2024-01-09');
      await streakService.createStreakRecord(userId, habitId, '2024-01-08');
      await streakService.createStreakRecord(userId, habitId, '2024-01-07');
      await streakService.createStreakRecord(userId, habitId, '2024-01-06');

      // 2 days incomplete
      await streakService.createStreakRecord(userId, habitId, '2024-01-05');
      await streakService.createStreakRecord(userId, habitId, '2024-01-04');

      const stats = await streakService.getHabitStreakStats(userId, habitId, '2024-01-10', '2024-01-04');

      expect(stats.totalDays).toBe(7);
      expect(stats.completedDays).toBe(5);
      expect(stats.incompleteDays).toBe(2);
      expect(stats.completionRate).toBeCloseTo(71.43, 2); // 5/7
    });
  });

  describe('Streak Best Practices', () => {
    it('should handle long streaks correctly', () => {
      const records = [];
      const today = new Date();

      // Create 30 consecutive days
      for (let i = 30; i > 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        records.push({
          id: `${i}`,
          date: date.toISOString().split('T')[0],
          completed: true,
        });
      }

      const streak = calculateStreak(records);

      expect(streak).toBe(30);
    });

    it('should handle streak reset after gap', () => {
      const records = [
        { id: '1', date: '2024-01-10', completed: true },
        { id: '2', date: '2024-01-09', completed: true },
        { id: '3', date: '2024-01-07', completed: true }, // Gap on Jan 8
        { id: '4', date: '2024-01-06', completed: true },
        { id: '5', date: '2024-01-05', completed: true },
      ];

      const streak = calculateStreak(records);

      expect(streak).toBe(3); // Reset after gap
    });

    it('should handle streak crossing month boundary', () => {
      const records = [
        { id: '1', date: '2024-01-10', completed: true },
        { id: '2', date: '2024-01-09', completed: true },
        { id: '3', date: '2024-01-08', completed: true },
        { id: '4', date: '2024-01-01', completed: true }, // Month boundary
        { id: '5', date: '2024-01-01', completed: true },
      ];

      const streak = calculateStreak(records);

      expect(streak).toBe(5);
    });
  });

  describe('Bulk Operations', () => {
    it('should create multiple streak records', async () => {
      const userId = 'user-1';

      const records = await streakService.createStreakRecords(userId, [
        { habitId: 'habit-1', date: '2024-01-10' },
        { habitId: 'habit-2', date: '2024-01-10' },
        { habitId: 'habit-3', date: '2024-01-10' },
      ]);

      expect(records.length).toBe(3);
    });

    it('should update multiple streak records', async () => {
      const userId = 'user-1';

      await streakService.createStreakRecords(userId, [
        { habitId: 'habit-1', date: '2024-01-10', completed: false },
        { habitId: 'habit-2', date: '2024-01-10', completed: false },
      ]);

      const updatedCount = await streakService.updateStreakRecords(
        userId,
        [
          { habitId: 'habit-1', date: '2024-01-10' },
          { habitId: 'habit-2', date: '2024-01-10' },
        ],
        { completed: true }
      );

      expect(updatedCount).toBe(2);
    });

    it('should delete multiple streak records', async () => {
      const userId = 'user-1';

      await streakService.createStreakRecords(userId, [
        { habitId: 'habit-1', date: '2024-01-10' },
        { habitId: 'habit-2', date: '2024-01-10' },
        { habitId: 'habit-3', date: '2024-01-10' },
      ]);

      const deletedCount = await streakService.deleteStreakRecords(
        userId,
        [
          { habitId: 'habit-1', date: '2024-01-10' },
          { habitId: 'habit-2', date: '2024-01-10' },
        ]
      );

      expect(deletedCount).toBe(2);
    });
  });

  describe('Error Handling', () => {
    it('should handle duplicate date error', async () => {
      const userId = 'user-1';
      const habitId = 'habit-1';
      const date = '2024-01-10';

      await streakService.createStreakRecord(userId, habitId, date);

      await expect(streakService.createStreakRecord(userId, habitId, date)).rejects.toThrow();
    });

    it('should handle database errors gracefully', async () => {
      vi.spyOn(prisma.streakRecord, 'create').mockImplementation(() => {
        throw new Error('Database error');
      });

      const userId = 'user-1';
      const habitId = 'habit-1';

      await expect(streakService.createStreakRecord(userId, habitId, '2024-01-10')).rejects.toThrow();
    });
  });
});
