import { z } from 'zod';

export const createGoalSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title too long'),
  description: z.string().max(2000, 'Description too long').optional(),
  category: z.string().max(50, 'Category too long').optional(),
  priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
  deadline: z.string().datetime().optional().nullable(),
});

export const updateGoalSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title too long').optional(),
  description: z.string().max(2000, 'Description too long').optional(),
  category: z.string().max(50, 'Category too long').optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  deadline: z.string().datetime().optional().nullable(),
  workedOn: z.boolean().optional(),
  archived: z.boolean().optional(),
});

export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;
