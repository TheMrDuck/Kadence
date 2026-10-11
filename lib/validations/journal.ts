import { z } from 'zod'

// ── Drawing Stroke ──
const DrawingStrokeSchema = z.object({
  points: z.array(z.object({
    x: z.number().min(-10000).max(10000),
    y: z.number().min(-10000).max(10000),
  })).max(10000),
  color: z.string().max(50),
  width: z.number().min(0.5).max(64),
  tool: z.enum(["pen", "eraser"]),
})

// ── Content Schemas ──

const TextContentSchema = z.object({
  type: z.literal("text"),
  text: z.string().max(10000),
  fontSize: z.number().min(10).max(120).default(16),
  fontWeight: z.enum(["normal", "bold"]).default("normal"),
  fontStyle: z.enum(["normal", "italic"]).default("normal"),
  color: z.string().max(50).default("#000000"),
})

const DrawingContentSchema = z.object({
  type: z.literal("drawing"),
  version: z.number().default(1),
  strokes: z.array(DrawingStrokeSchema).max(5000),
})

const ImageContentSchema = z.object({
  type: z.literal("image"),
  assetId: z.string().max(200),
  filename: z.string().max(500),
  alt: z.string().max(200).default(""),
  originalWidth: z.number().positive(),
  originalHeight: z.number().positive(),
})

export const NoteContentSchema = z.object({
  type: z.literal("note"),
  text: z.string().max(2000),
  color: z.enum(["wheat", "cream", "blush", "rose", "sky", "sage", "orange", "lavender"]).default("wheat"),
  fontSize: z.number().min(12).max(32).default(14),
})

const GoalContentSchema = z.object({
  type: z.literal("goal"),
  sourceId: z.string(),
  displayName: z.string().max(200),
})

const HabitContentSchema = z.object({
  type: z.literal("habit"),
  sourceId: z.string(),
  displayName: z.string().max(200),
})

const TodoContentSchema = z.object({
  type: z.literal("todo"),
  sourceId: z.string(),
  displayName: z.string().max(200),
})

const FocusSessionSchema = z.object({
  type: z.literal("focus-session"),
  sourceId: z.string(),
  displayName: z.string().max(200),
  duration: z.number().positive().optional(),
})

// ── Discriminated Union ──

export const JournalElementContentSchema = z.discriminatedUnion("type", [
  TextContentSchema,
  DrawingContentSchema,
  ImageContentSchema,
  NoteContentSchema,
  GoalContentSchema,
  HabitContentSchema,
  TodoContentSchema,
  FocusSessionSchema,
])

// ── Element CRUD Schemas ──

export const CreateElementSchema = z.object({
  type: z.enum(["text", "drawing", "image", "note", "goal", "habit", "todo", "focus-session"]),
  x: z.number().min(-10000).max(10000),
  y: z.number().min(-10000).max(10000),
  width: z.number().min(20).max(5000),
  height: z.number().min(20).max(5000),
  rotation: z.number().min(-360).max(360).default(0),
  zIndex: z.number().int().min(0).max(10000).default(0),
  content: JournalElementContentSchema,
})

export const UpdateElementSchema = z.object({
  x: z.number().min(-10000).max(10000).optional(),
  y: z.number().min(-10000).max(10000).optional(),
  width: z.number().min(20).max(5000).optional(),
  height: z.number().min(20).max(5000).optional(),
  rotation: z.number().min(-360).max(360).optional(),
  zIndex: z.number().int().min(0).max(10000).optional(),
  locked: z.boolean().optional(),
  content: JournalElementContentSchema.optional(),
})

export const BatchUpdateSchema = z.object({
  elements: z.array(z.object({
    id: z.string(),
    x: z.number().min(-10000).max(10000).optional(),
    y: z.number().min(-10000).max(10000).optional(),
    width: z.number().min(20).max(5000).optional(),
    height: z.number().min(20).max(5000).optional(),
    rotation: z.number().min(-360).max(360).optional(),
    zIndex: z.number().int().min(0).max(10000).optional(),
    locked: z.boolean().optional(),
  })).max(100),
})

// ── Page Schemas ──

export const CreatePageSchema = z.object({
  title: z.string().max(200).optional(),
  pageDate: z.string().optional(),
  type: z.enum(["daily", "freeform"]).default("freeform"),
})

export const UpdatePageSchema = z.object({
  title: z.string().max(200).optional(),
  type: z.enum(["daily", "freeform"]).optional(),
  pageDate: z.string().nullable().optional(),
})
