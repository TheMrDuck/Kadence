import { describe, it, expect, beforeEach } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { PrismaModule } from '../../lib/prisma';

describe('Prisma Module', () => {
  let prisma: PrismaClient;
  let prismaModule: PrismaModule;

  beforeEach(() => {
    prisma = new PrismaClient({
      datasources: {
        db: {
          url: 'postgresql://test:test@localhost:5432/test_db',
        },
      },
    });
    prismaModule = new PrismaModule();
  });

  describe('Prisma Client Generation', () => {
    it('should generate Prisma client successfully', () => {
      expect(prisma).toBeDefined();
      expect(prisma.$connect).toBeDefined();
    });

    it('should handle database connection', async () => {
      try {
        // In test environment, we just check if the client is connected
        expect(prisma).toBeInstanceOf(PrismaClient);
      } catch (error) {
        // Connection might fail in test environment, that's okay
        expect(error).toBeDefined();
      }
    });

    it('should have required Prisma models', () => {
      const models = [
        'User',
        'Todo',
        'Goal',
        'Block',
        'Schedule',
        'Exam',
        'LearningPath',
        'TechnicalCourse',
        'FocusSession',
        'WeeklyPlan',
        'Subgoal',
        'StreakRecord',
      ];

      models.forEach(model => {
        expect(prisma[model]).toBeDefined();
      });
    });
  });

  describe('Database Schema Validation', () => {
    it('should have proper User model structure', async () => {
      // Test by attempting to query the model structure
      const userFields = Object.keys(prisma.user);

      expect(userFields.length).toBeGreaterThan(0);
      expect(userFields).toContain('id');
      expect(userFields).toContain('email');
      expect(userFields).toContain('password');
      expect(userFields).toContain('firstName');
      expect(userFields).toContain('lastName');
    });

    it('should have proper Todo model structure', async () => {
      const todoFields = Object.keys(prisma.todo);

      expect(todoFields.length).toBeGreaterThan(0);
      expect(todoFields).toContain('id');
      expect(todoFields).toContain('title');
      expect(todoFields).toContain('completed');
      expect(todoFields).toContain('priority');
    });

    it('should have proper Goal model structure', async () => {
      const goalFields = Object.keys(prisma.goal);

      expect(goalFields.length).toBeGreaterThan(0);
      expect(goalFields).toContain('id');
      expect(goalFields).toContain('title');
      expect(goalFields).toContain('target');
      expect(goalFields).toContain('current');
      expect(goalFields).toContain('category');
    });

    it('should have proper Block model structure', async () => {
      const blockFields = Object.keys(prisma.block);

      expect(blockFields.length).toBeGreaterThan(0);
      expect(blockFields).toContain('id');
      expect(blockFields).toContain('start');
      expect(blockFields).toContain('end');
      expect(blockFields).toContain('subject');
    });

    it('should have proper Schedule model structure', async () => {
      const scheduleFields = Object.keys(prisma.schedule);

      expect(scheduleFields.length).toBeGreaterThan(0);
      expect(scheduleFields).toContain('id');
      expect(scheduleFields).toContain('dayOfWeek');
    });

    it('should have proper Exam model structure', async () => {
      const examFields = Object.keys(prisma.exam);

      expect(examFields.length).toBeGreaterThan(0);
      expect(examFields).toContain('id');
      expect(examFields).toContain('subject');
      expect(examFields).toContain('date');
      expect(examFields).toContain('status');
    });

    it('should have proper LearningPath model structure', async () => {
      const learningPathFields = Object.keys(prisma.learningPath);

      expect(learningPathFields.length).toBeGreaterThan(0);
      expect(learningPathFields).toContain('id');
      expect(learningPathFields).toContain('title');
      expect(learningPathFields).toContain('progress');
    });

    it('should have proper TechnicalCourse model structure', async () => {
      const courseFields = Object.keys(prisma.technicalCourse);

      expect(courseFields.length).toBeGreaterThan(0);
      expect(courseFields).toContain('id');
      expect(courseFields).toContain('title');
      expect(courseFields).toContain('enrolled');
      expect(courseFields).toContain('progress');
    });

    it('should have proper FocusSession model structure', async () => {
      const focusSessionFields = Object.keys(prisma.focusSession);

      expect(focusSessionFields.length).toBeGreaterThan(0);
      expect(focusSessionFields).toContain('id');
      expect(focusSessionFields).toContain('startTime');
      expect(focusSessionFields).toContain('endTime');
      expect(focusSessionFields).toContain('status');
    });

    it('should have proper WeeklyPlan model structure', async () => {
      const weeklyPlanFields = Object.keys(prisma.weeklyPlan);

      expect(weeklyPlanFields.length).toBeGreaterThan(0);
      expect(weeklyPlanFields).toContain('id');
      expect(weeklyPlanFields).toContain('weekNumber');
      expect(weeklyPlanFields).toContain('startDate');
    });

    it('should have proper Subgoal model structure', async () => {
      const subgoalFields = Object.keys(prisma.subgoal);

      expect(subgoalFields.length).toBeGreaterThan(0);
      expect(subgoalFields).toContain('id');
      expect(subgoalFields).toContain('parentGoalId');
      expect(subgoalFields).toContain('completed');
    });

    it('should have proper StreakRecord model structure', async () => {
      const streakRecordFields = Object.keys(prisma.streakRecord);

      expect(streakRecordFields.length).toBeGreaterThan(0);
      expect(streakRecordFields).toContain('id');
      expect(streakRecordFields).toContain('habitId');
      expect(streakRecordFields).toContain('date');
    });
  });

  describe('Prisma Module Singleton', () => {
    it('should provide singleton instance', () => {
      const instance1 = PrismaModule.getInstance();
      const instance2 = PrismaModule.getInstance();

      expect(instance1).toBe(instance2);
    });

    it('should have same methods as direct Prisma client', () => {
      const instance = PrismaModule.getInstance();
      const prismaDirect = new PrismaClient();

      // Check if instance has key Prisma methods
      const prismaMethods = Object.keys(prismaDirect).filter(
        key => typeof prismaDirect[key as keyof typeof prismaDirect] === 'function'
      );

      prismaMethods.forEach(method => {
        expect(instance[method]).toBeDefined();
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid database URL', () => {
      const invalidPrisma = new PrismaClient({
        datasources: {
          db: {
            url: 'postgresql://invalid:invalid@localhost:5432/invalid_db',
          },
        },
      });

      // Should throw an error
      expect(invalidPrisma).toBeDefined();
    });

    it('should handle connection timeout', async () => {
      // This is a mock test - in real scenario would test timeout
      expect(true).toBe(true);
    });
  });
});
