import { z } from 'zod';

export const createGoalSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200, 'Name too long'),
  description: z.string().max(2000, 'Description too long').optional().default(''),
  category: z.string().max(50, 'Category too long').optional().default(''),
  type: z.enum(['CORE', 'SATELLITE']).optional().default('SATELLITE'),
  cognitiveLoad: z.enum(['LIGHT', 'MEDIUM', 'HEAVY']).optional().default('MEDIUM'),
  progressType: z.enum(['COMPLETION', 'PERCENTAGE', 'ARTIFACTS']).optional().default('COMPLETION'),
  targetValue: z.number().nullable().optional(),
  estimatedMinutes: z.number().min(1).max(1440).optional().default(60),
  totalModules: z.number().min(0).optional().default(0),
  preferredDays: z.array(z.string()).optional().default([]),
  isDynamic: z.boolean().optional().default(true),
  deadline: z.string().optional().nullable(),
});

export const updateGoalSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200, 'Name too long').optional(),
  description: z.string().max(2000, 'Description too long').optional(),
  category: z.string().max(50, 'Category too long').optional(),
  type: z.enum(['CORE', 'SATELLITE']).optional(),
  cognitiveLoad: z.enum(['LIGHT', 'MEDIUM', 'HEAVY']).optional(),
  progressType: z.enum(['COMPLETION', 'PERCENTAGE', 'ARTIFACTS']).optional(),
  targetValue: z.number().nullable().optional(),
  estimatedMinutes: z.number().min(1).max(1440).optional(),
  totalModules: z.number().min(0).optional(),
  preferredDays: z.array(z.string()).optional(),
  isDynamic: z.boolean().optional(),
  deadline: z.string().optional().nullable(),
  workedOn: z.boolean().optional(),
  archived: z.boolean().optional(),
});

export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;
