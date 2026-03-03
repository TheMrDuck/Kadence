import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { GoalService } from '../../services/goal-service';

describe('Goal Integration Tests', () => {
  let prisma: PrismaClient;
  let goalService: GoalService;

  beforeEach(() => {
    prisma = new PrismaClient({
      datasources: {
        db: {
          url: 'postgresql://test:test@localhost:5432/test_db',
        },
      },
    });

    goalService = new GoalService(prisma);
    vi.clearAllMocks();
  });

  describe('Create Goal', () => {
    it('should create a new goal successfully', async () => {
      const userId = 'user-1';
      const goalData = {
        title: 'Learn React',
        target: 100,
        category: 'learning',
      };

      const goal = await goalService.createGoal(userId, goalData);

      expect(goal).toBeDefined();
      expect(goal.id).toBeDefined();
      expect(goal.title).toBe(goalData.title);
      expect(goal.target).toBe(goalData.target);
      expect(goal.category).toBe(goalData.category);
      expect(goal.current).toBe(0);
      expect(goal.progress).toBe(0);
      expect(goal.userId).toBe(userId);
    });

    it('should create goal with all fields', async () => {
      const userId = 'user-1';
      const goalData = {
        title: 'Read 10 books',
        target: 10,
        current: 3,
        category: 'personal',
        deadline: '2024-12-31',
      };

      const goal = await goalService.createGoal(userId, goalData);

      expect(goal.title).toBe(goalData.title);
      expect(goal.target).toBe(goalData.target);
      expect(goal.current).toBe(goalData.current);
      expect(goal.category).toBe(goalData.category);
      expect(goal.deadline).toBe(goalData.deadline);
    });

    it('should throw error for missing title', async () => {
      const userId = 'user-1';

      await expect(goalService.createGoal(userId, {} as any)).rejects.toThrow('Title is required');
    });

    it('should throw error for negative target', async () => {
      const userId = 'user-1';

      await expect(goalService.createGoal(userId, { title: 'Test', target: -10 } as any)).rejects.toThrow('Target must be positive');
    });
  });

  describe('Read Goals', () => {
    it('should get all goals for a user', async () => {
      const userId = 'user-1';

      const goals = await goalService.getGoals(userId);

      expect(Array.isArray(goals)).toBe(true);
      expect(goals.length).toBeGreaterThan(0);
      expect(goals[0].userId).toBe(userId);
    });

    it('should get goal by ID', async () => {
      const userId = 'user-1';
      const goal = await goalService.createGoal(userId, {
        title: 'Test goal',
      });

      const foundGoal = await goalService.getGoalById(goal.id);

      expect(foundGoal).toBeDefined();
      expect(foundGoal.id).toBe(goal.id);
      expect(foundGoal.title).toBe('Test goal');
    });

    it('should return null for non-existent goal', async () => {
      const foundGoal = await goalService.getGoalById('non-existent-id');

      expect(foundGoal).toBeNull();
    });

    it('should filter goals by category', async () => {
      const userId = 'user-1';
      await goalService.createGoal(userId, { title: 'Goal 1', category: 'personal' });
      await goalService.createGoal(userId, { title: 'Goal 2', category: 'work' });

      const personalGoals = await goalService.getGoals(userId, { category: 'personal' });
      const workGoals = await goalService.getGoals(userId, { category: 'work' });

      expect(personalGoals.every((goal: any) => goal.category === 'personal')).toBe(true);
      expect(workGoals.every((goal: any) => goal.category === 'work')).toBe(true);
    });

    it('should filter goals by status', async () => {
      const userId = 'user-1';
      await goalService.createGoal(userId, { title: 'Goal 1', target: 10, current: 10 });
      await goalService.createGoal(userId, { title: 'Goal 2', target: 10, current: 5 });

      const completedGoals = await goalService.getGoals(userId, { status: 'completed' });
      const inProgressGoals = await goalService.getGoals(userId, { status: 'in_progress' });

      expect(completedGoals.every((goal: any) => goal.status === 'completed')).toBe(true);
      expect(inProgressGoals.every((goal: any) => goal.status === 'in_progress')).toBe(true);
    });

    it('should filter goals by deadline', async () => {
      const userId = 'user-1';
      await goalService.createGoal(userId, {
        title: 'Goal 1',
        deadline: '2024-12-31',
      });
      await goalService.createGoal(userId, {
        title: 'Goal 2',
        deadline: '2025-12-31',
      });

      const upcomingGoals = await goalService.getGoals(userId, { deadlineBefore: '2025-01-01' });

      expect(upcomingGoals.every((goal: any) => new Date(goal.deadline) <= new Date('2025-01-01'))).toBe(true);
    });

    it('should search goals by title', async () => {
      const userId = 'user-1';
      await goalService.createGoal(userId, { title: 'Learn React' });
      await goalService.createGoal(userId, { title: 'Learn TypeScript' });

      const searchResults = await goalService.getGoals(userId, {
        search: 'React',
      });

      expect(searchResults.length).toBeGreaterThan(0);
      expect(searchResults[0].title.toLowerCase()).toContain('react');
    });
  });

  describe('Update Goal', () => {
    it('should update goal title', async () => {
      const userId = 'user-1';
      const goal = await goalService.createGoal(userId, {
        title: 'Original title',
      });

      const updatedGoal = await goalService.updateGoal(goal.id, {
        title: 'Updated title',
      });

      expect(updatedGoal.title).toBe('Updated title');
      expect(updatedGoal.title).not.toBe('Original title');
    });

    it('should update goal current progress', async () => {
      const userId = 'user-1';
      const goal = await goalService.createGoal(userId, {
        title: 'Test goal',
        target: 100,
      });

      const updatedGoal = await goalService.updateGoal(goal.id, {
        current: 50,
      });

      expect(updatedGoal.current).toBe(50);
      expect(updatedGoal.progress).toBe(50);
    });

    it('should update goal deadline', async () => {
      const userId = 'user-1';
      const goal = await goalService.createGoal(userId, {
        title: 'Test goal',
      });

      const updatedGoal = await goalService.updateGoal(goal.id, {
        deadline: '2024-12-31',
      });

      expect(updatedGoal.deadline).toBe('2024-12-31');
    });

    it('should update goal category', async () => {
      const userId = 'user-1';
      const goal = await goalService.createGoal(userId, {
        title: 'Test goal',
      });

      const updatedGoal = await goalService.updateGoal(goal.id, {
        category: 'work',
      });

      expect(updatedGoal.category).toBe('work');
    });

    it('should handle goal completion', async () => {
      const userId = 'user-1';
      const goal = await goalService.createGoal(userId, {
        title: 'Test goal',
        target: 100,
      });

      const updatedGoal = await goalService.updateGoal(goal.id, {
        current: 100,
      });

      expect(updatedGoal.current).toBe(100);
      expect(updatedGoal.progress).toBe(100);
      expect(updatedGoal.status).toBe('completed');
    });

    it('should return null for non-existent goal', async () => {
      const updatedGoal = await goalService.updateGoal('non-existent-id', {
        title: 'Updated title',
      });

      expect(updatedGoal).toBeNull();
    });
  });

  describe('Delete Goal', () => {
    it('should delete goal successfully', async () => {
      const userId = 'user-1';
      const goal = await goalService.createGoal(userId, {
        title: 'Test goal',
      });

      const deleteResult = await goalService.deleteGoal(goal.id);

      expect(deleteResult).toBe(true);

      // Verify goal is deleted
      const foundGoal = await goalService.getGoalById(goal.id);
      expect(foundGoal).toBeNull();
    });

    it('should return false for non-existent goal', async () => {
      const deleteResult = await goalService.deleteGoal('non-existent-id');

      expect(deleteResult).toBe(false);
    });
  });

  describe('Goal Progress Tracking', () => {
    it('should automatically calculate progress', async () => {
      const userId = 'user-1';
      const goal = await goalService.createGoal(userId, {
        title: 'Test goal',
        target: 100,
        current: 30,
      });

      expect(goal.progress).toBe(30);
    });

    it('should cap progress at 100%', async () => {
      const userId = 'user-1';
      const goal = await goalService.createGoal(userId, {
        title: 'Test goal',
        target: 100,
        current: 150,
      });

      expect(goal.progress).toBe(100);
    });

    it('should handle zero target', async () => {
      const userId = 'user-1';
      const goal = await goalService.createGoal(userId, {
        title: 'Test goal',
        target: 0,
        current: 0,
      });

      expect(goal.progress).toBe(0);
    });

    it('should handle negative current', async () => {
      const userId = 'user-1';
      const goal = await goalService.createGoal(userId, {
        title: 'Test goal',
        target: 100,
        current: -10,
      });

      expect(goal.current).toBe(0);
      expect(goal.progress).toBe(0);
    });

    it('should update progress when current changes', async () => {
      const userId = 'user-1';
      const goal = await goalService.createGoal(userId, {
        title: 'Test goal',
        target: 100,
      });

      const updatedGoal = await goalService.updateGoal(goal.id, {
        current: 75,
      });

      expect(updatedGoal.current).toBe(75);
      expect(updatedGoal.progress).toBe(75);
    });
  });

  describe('Goal Categorization', () => {
    it('should create goal with custom category', async () => {
      const userId = 'user-1';
      const goal = await goalService.createGoal(userId, {
        title: 'Test goal',
        category: 'custom-category',
      });

      expect(goal.category).toBe('custom-category');
    });

    it('should create goal with default category', async () => {
      const userId = 'user-1';
      const goal = await goalService.createGoal(userId, {
        title: 'Test goal',
      });

      expect(goal.category).toBeDefined();
    });
  });

  describe('Goal Statistics', () => {
    it('should calculate goal statistics', async () => {
      const userId = 'user-1';

      await goalService.createGoals(userId, [
        { title: 'Goal 1', target: 10, current: 10 },
        { title: 'Goal 2', target: 100, current: 50 },
        { title: 'Goal 3', target: 20, current: 0 },
      ]);

      const stats = await goalService.getGoalStats(userId);

      expect(stats.total).toBe(3);
      expect(stats.completed).toBe(1);
      expect(stats.inProgress).toBe(2);
      expect(stats.progressPercent).toBeGreaterThan(0);
    });

    it('should calculate average progress', async () => {
      const userId = 'user-1';

      await goalService.createGoals(userId, [
        { title: 'Goal 1', target: 100, current: 50 },
        { title: 'Goal 2', target: 100, current: 75 },
        { title: 'Goal 3', target: 100, current: 25 },
      ]);

      const stats = await goalService.getGoalStats(userId);

      expect(stats.progressPercent).toBe(50); // Average of 50, 75, 25
    });

    it('should filter by category in statistics', async () => {
      const userId = 'user-1';

      await goalService.createGoals(userId, [
        { title: 'Goal 1', category: 'work', target: 100, current: 50 },
        { title: 'Goal 2', category: 'personal', target: 100, current: 75 },
      ]);

      const workStats = await goalService.getGoalStats(userId, { category: 'work' });

      expect(workStats.total).toBe(1);
    });
  });

  describe('Bulk Operations', () => {
    it('should create multiple goals', async () => {
      const userId = 'user-1';
      const goalsData = [
        { title: 'Goal 1', target: 10 },
        { title: 'Goal 2', target: 20 },
        { title: 'Goal 3', target: 30 },
      ];

      const createdGoals = await goalService.createGoals(userId, goalsData);

      expect(createdGoals.length).toBe(3);
      expect(createdGoals.every((goal: any) => goal.userId === userId)).toBe(true);
    });

    it('should update multiple goals', async () => {
      const userId = 'user-1';
      const goals = await goalService.createGoals(userId, [
        { title: 'Goal 1', target: 100 },
        { title: 'Goal 2', target: 100 },
      ]);

      const updatedCount = await goalService.updateGoals(
        goals.map((goal: any) => goal.id),
        { category: 'work' }
      );

      expect(updatedCount).toBe(2);
    });

    it('should delete multiple goals', async () => {
      const userId = 'user-1';
      const goals = await goalService.createGoals(userId, [
        { title: 'Goal 1' },
        { title: 'Goal 2' },
        { title: 'Goal 3' },
      ]);

      const deletedCount = await goalService.deleteGoals(goals.map((goal: any) => goal.id));

      expect(deletedCount).toBe(3);
    });
  });
});
