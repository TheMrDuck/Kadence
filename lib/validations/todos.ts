import { z } from 'zod';

export const createTodoSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title too long'),
  description: z.string().max(1000, 'Description too long').optional(),
  priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
  category: z.string().max(50, 'Category too long').optional(),
  dueDate: z.string().optional().nullable(),
  goalId: z.string().min(1, 'goalId cannot be empty').optional().nullable(),
  isExamQuestion: z.boolean().optional().default(false),
  questionText: z.string().max(5000, 'Question too long').optional(),
  answerText: z.string().max(5000, 'Answer too long').optional(),
  marks: z.number().int().min(0).max(100).optional(),
  timeSpentSeconds: z.number().int().min(0).optional().default(0),
});

export const updateTodoSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title too long').optional(),
  description: z.string().max(1000, 'Description too long').optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  category: z.string().max(50, 'Category too long').optional(),
  dueDate: z.string().optional().nullable(),
  goalId: z.string().min(1, 'goalId cannot be empty').optional().nullable(),
  completed: z.boolean().optional(),
  isExamQuestion: z.boolean().optional(),
  questionText: z.string().max(5000, 'Question too long').optional(),
  answerText: z.string().max(5000, 'Answer too long').optional(),
  marks: z.number().int().min(0).max(100).optional(),
  timeSpentSeconds: z.number().int().min(0).optional(),
});

export const createBlockSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Start time must be HH:MM'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'End time must be HH:MM'),
  activityType: z.string().min(1, 'Activity type is required').max(100),
  subject: z.string().max(200, 'Subject too long').optional(),
  details: z.string().max(1000, 'Details too long').optional(),
});

export const updateBlockSchema = z.object({
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Start time must be HH:MM').optional(),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'End time must be HH:MM').optional(),
  activityType: z.string().min(1, 'Activity type is required').max(100).optional(),
  subject: z.string().max(200, 'Subject too long').optional(),
  details: z.string().max(1000, 'Details too long').optional(),
  completed: z.boolean().optional(),
});

export type CreateTodoInput = z.infer<typeof createTodoSchema>;
export type UpdateTodoInput = z.infer<typeof updateTodoSchema>;
export type CreateBlockInput = z.infer<typeof createBlockSchema>;
export type UpdateBlockInput = z.infer<typeof updateBlockSchema>;
