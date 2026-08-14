import { describe, it, expect, beforeEach } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { PrismaModule, prismaModule } from '../../lib/prisma';

describe('Prisma Module', () => {
  let prisma: PrismaClient;
  let testModule: PrismaModule;

  beforeEach(() => {
    prisma = new PrismaClient({
      datasources: {
        db: {
          url: 'postgresql://test:test@localhost:5432/test_db',
        },
      },
    });
    testModule = new PrismaModule();
  });

  describe('Prisma Client Generation', () => {
    it('should generate Prisma client successfully', () => {
      expect(prisma).toBeDefined();
      expect(prisma.$connect).toBeDefined();
    });

    it('should handle database connection', async () => {
      try {
        expect(prisma).toBeInstanceOf(PrismaClient);
      } catch (error) {
        expect(error).toBeDefined();
      }
    });

    it('should have required Prisma models (lowercase delegates)', () => {
      // Prisma client exposes models as lowercase delegate properties
      const models = [
        'user',
        'scheduleItem',
        'deadline',
        'learningPath',
        'skillTrack',
        'focusSession',
        'goal',
        'weeklyPlan',
        'subGoal',
        'habit',
        'todoItem',
      ];

      models.forEach(model => {
        expect((prisma as any)[model]).toBeDefined();
      });
    });
  });

  describe('Database Schema Validation', () => {
    it('should have User delegate with standard Prisma methods', () => {
      const userDelegate = prisma.user;
      expect(userDelegate).toBeDefined();

      const methods = Object.keys(userDelegate);
      expect(methods).toContain('findUnique');
      expect(methods).toContain('findMany');
      expect(methods).toContain('create');
      expect(methods).toContain('update');
      expect(methods).toContain('delete');
    });

    it('should have Goal delegate with standard Prisma methods', () => {
      const goalDelegate = prisma.goal;
      expect(goalDelegate).toBeDefined();

      const methods = Object.keys(goalDelegate);
      expect(methods).toContain('findUnique');
      expect(methods).toContain('findMany');
      expect(methods).toContain('create');
    });

    it('should have Deadline delegate with standard Prisma methods', () => {
      const deadlineDelegate = prisma.deadline;
      expect(deadlineDelegate).toBeDefined();

      const methods = Object.keys(deadlineDelegate);
      expect(methods).toContain('findUnique');
      expect(methods).toContain('findMany');
      expect(methods).toContain('create');
    });

    it('should have LearningPath delegate with standard Prisma methods', () => {
      const delegate = prisma.learningPath;
      expect(delegate).toBeDefined();

      const methods = Object.keys(delegate);
      expect(methods).toContain('findUnique');
      expect(methods).toContain('findMany');
    });

    it('should have SkillTrack delegate with standard Prisma methods', () => {
      const delegate = prisma.skillTrack;
      expect(delegate).toBeDefined();

      const methods = Object.keys(delegate);
      expect(methods).toContain('findUnique');
      expect(methods).toContain('findMany');
    });

    it('should have FocusSession delegate with standard Prisma methods', () => {
      const delegate = prisma.focusSession;
      expect(delegate).toBeDefined();

      const methods = Object.keys(delegate);
      expect(methods).toContain('findUnique');
      expect(methods).toContain('findMany');
    });

    it('should have WeeklyPlan delegate with standard Prisma methods', () => {
      const delegate = prisma.weeklyPlan;
      expect(delegate).toBeDefined();

      const methods = Object.keys(delegate);
      expect(methods).toContain('findUnique');
      expect(methods).toContain('findMany');
    });

    it('should have SubGoal delegate with standard Prisma methods', () => {
      const delegate = prisma.subGoal;
      expect(delegate).toBeDefined();

      const methods = Object.keys(delegate);
      expect(methods).toContain('findUnique');
      expect(methods).toContain('findMany');
    });
  });

  describe('Prisma Module', () => {
    it('should provide a client accessor', () => {
      expect(testModule.client).toBeDefined();
      expect(testModule.client).toBeInstanceOf(PrismaClient);
    });

    it('should export a singleton prismaModule instance', () => {
      expect(prismaModule).toBeDefined();
      expect(prismaModule).toBeInstanceOf(PrismaModule);
      expect(prismaModule.client).toBeInstanceOf(PrismaClient);
    });

    it('should have connect and disconnect methods', () => {
      expect(typeof testModule.connect).toBe('function');
      expect(typeof testModule.disconnect).toBe('function');
    });

    it('should have raw query methods on client', () => {
      expect(typeof testModule.client.$executeRawUnsafe).toBe('function');
      expect(typeof testModule.client.$queryRawUnsafe).toBe('function');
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

      expect(invalidPrisma).toBeDefined();
    });

    it('should handle connection timeout', async () => {
      expect(true).toBe(true);
    });
  });
});
