# Phase 4 — Freehand Journal Board — Implementation Plan

**Spec:** `docs/superpowers/specs/2026-08-12-freehand-journal-board-design.md`
**Date:** 2026-08-12
**Estimated total:** 12-16 hours

---

## Phase 1 — Canvas Foundation (3-4 hours)

### Prisma Schema

**File:** `prisma/schema.prisma`

Add `JournalPage` and `JournalElement` models:

```prisma
model JournalPage {
  id          String   @id @default(cuid())
  userId      String
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  title       String?
  pageDate    DateTime? @db.Date
  type        String   @default("freeform")
  elements    JournalElement[]
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([userId, pageDate])
  @@index([userId, type])
}

model JournalElement {
  id          String   @id @default(cuid())
  pageId      String
  page        JournalPage @relation(fields: [pageId], references: [id], onDelete: Cascade)
  type        String
  locked      Boolean  @default(false)
  x           Float
  y           Float
  width       Float
  height      Float
  rotation    Float    @default(0)
  zIndex      Int      @default(0)
  content     Json
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([pageId, zIndex])
}
```

Add relation to `User` model:

```prisma
// In model User, add:
journalPages JournalPage[]
```

**Run migration:**

```bash
npx prisma migrate dev --name add-journal-models
npx prisma generate
```

### Validation Schemas

**New file:** `lib/validations/journal.ts`

```typescript
import { z } from 'zod'

// ── Drawing ──
const DrawingStrokeSchema = z.object({
  points: z.array(z.object({
    x: z.number().min(-10000).max(10000),
    y: z.number().min(-10000).max(10000),
  })).max(10000),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  width: z.number().min(1).max(16),
  tool: z.enum(["pen", "eraser"]),
})

// ── Content Schemas ──
const TextContentSchema = z.object({
  type: z.literal("text"),
  text: z.string().max(5000),
  fontSize: z.number().min(12).max(72).default(16),
  fontWeight: z.enum(["normal", "bold"]).default("normal"),
  fontStyle: z.enum(["normal", "italic"]).default("normal"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#000000"),
})

const DrawingContentSchema = z.object({
  type: z.literal("drawing"),
  version: z.literal(1),
  strokes: z.array(DrawingStrokeSchema).max(100),
})

const ImageContentSchema = z.object({
  type: z.literal("image"),
  assetId: z.string().max(200),
  alt: z.string().max(200).default(""),
  originalWidth: z.number().positive(),
  originalHeight: z.number().positive(),
})

const NoteContentSchema = z.object({
  type: z.literal("note"),
  text: z.string().max(2000),
  color: z.enum(["wheat", "cream", "blush", "sky", "sage", "orange", "lavender"]).default("wheat"),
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
  width: z.number().min(20).max(2000),
  height: z.number().min(20).max(2000),
  rotation: z.number().min(-180).max(180).default(0),
  zIndex: z.number().int().min(0).max(1000).default(0),
  content: JournalElementContentSchema,
})

export const UpdateElementSchema = z.object({
  x: z.number().min(-10000).max(10000).optional(),
  y: z.number().min(-10000).max(10000).optional(),
  width: z.number().min(20).max(2000).optional(),
  height: z.number().min(20).max(2000).optional(),
  rotation: z.number().min(-180).max(180).optional(),
  zIndex: z.number().int().min(0).max(1000).optional(),
  locked: z.boolean().optional(),
  content: JournalElementContentSchema.optional(),
})

export const BatchUpdateSchema = z.object({
  elements: z.array(z.object({
    id: z.string(),
    x: z.number().min(-10000).max(10000).optional(),
    y: z.number().min(-10000).max(10000).optional(),
    zIndex: z.number().int().min(0).max(1000).optional(),
  })).max(50),
})

export const CreatePageSchema = z.object({
  title: z.string().max(200).optional(),
  pageDate: z.string().optional(), // ISO date string
  type: z.enum(["daily", "freeform"]).default("freeform"),
})

export const UpdatePageSchema = z.object({
  title: z.string().max(200).optional(),
})
```

**Update:** `lib/validations/index.ts`

```typescript
export * from './auth'
export * from './goals'
export * from './todos'
export * from './journal'
```

### TypeScript Types

**New file:** `types/journal.ts`

```typescript
export type JournalElementType =
  | "text"
  | "drawing"
  | "image"
  | "note"
  | "goal"
  | "habit"
  | "todo"
  | "focus-session"

export interface JournalPage {
  id: string
  userId: string
  title: string | null
  pageDate: string | null
  type: "daily" | "freeform"
  elements: JournalElement[]
  createdAt: string
  updatedAt: string
}

export interface JournalElement {
  id: string
  pageId: string
  type: JournalElementType
  locked: boolean
  x: number
  y: number
  width: number
  height: number
  rotation: number
  zIndex: number
  content: JournalElementContent
  createdAt: string
  updatedAt: string
}

export type JournalElementContent =
  | TextContent
  | DrawingContent
  | ImageContent
  | NoteContent
  | GoalContent
  | HabitContent
  | TodoContent
  | FocusSessionContent

export interface TextContent {
  type: "text"
  text: string
  fontSize: number
  fontWeight: "normal" | "bold"
  fontStyle: "normal" | "italic"
  color: string
}

export interface DrawingContent {
  type: "drawing"
  version: 1
  strokes: Stroke[]
}

export interface Stroke {
  points: { x: number; y: number }[]
  color: string
  width: number
  tool: "pen" | "eraser"
}

export interface ImageContent {
  type: "image"
  assetId: string
  alt: string
  originalWidth: number
  originalHeight: number
}

export interface NoteContent {
  type: "note"
  text: string
  color: string
  fontSize: number
}

export interface GoalContent {
  type: "goal"
  sourceId: string
  displayName: string
}

export interface HabitContent {
  type: "habit"
  sourceId: string
  displayName: string
}

export interface TodoContent {
  type: "todo"
  sourceId: string
  displayName: string
}

export interface FocusSessionContent {
  type: "focus-session"
  sourceId: string
  displayName: string
  duration?: number
}
```

### API Routes

**New files:**

- `app/api/journal/pages/route.ts` — GET (list), POST (create)
- `app/api/journal/pages/[pageId]/route.ts` — GET, PATCH, DELETE
- `app/api/journal/pages/[pageId]/elements/route.ts` — POST (create)
- `app/api/journal/pages/[pageId]/elements/[elementId]/route.ts` — PATCH, DELETE
- `app/api/journal/pages/[pageId]/elements/batch/route.ts` — PATCH (batch update)

**Pattern:** Follow existing `app/api/settings/route.ts` and `app/api/blocks/route.ts` patterns:

```typescript
// Example: app/api/journal/pages/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { withApiHandler } from '@/lib/api-errors'
import { CreatePageSchema } from '@/lib/validations/journal'

export const GET = withApiHandler(async (req: NextRequest) => {
  const userId = await requireAuth(req)
  const pages = await prisma.journalPage.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    include: { _count: { select: { elements: true } } },
  })
  return Response.json({ success: true, data: pages })
})

export const POST = withApiHandler(async (req: NextRequest) => {
  const userId = await requireAuth(req)
  const body = await req.json()
  const data = CreatePageSchema.parse(body)

  const page = await prisma.journalPage.create({
    data: {
      userId,
      title: data.title,
      pageDate: data.pageDate ? new Date(data.pageDate) : null,
      type: data.type,
    },
  })

  return Response.json({ success: true, data: page }, { status: 201 })
})
```

**Key security pattern for element routes:**

```typescript
// Verify page ownership before any element mutation
const page = await prisma.journalPage.findUnique({ where: { id: pageId } })
if (!page || page.userId !== userId) {
  return Response.json({ error: "Not found" }, { status: 404 })
}
```

### Canvas Component

**New file:** `app/journal/components/JournalCanvas.tsx`

- Container with `overflow: hidden`
- CSS transform for pan/zoom: `transform: translate(${panX}px, ${panY}px) scale(${zoom})`
- Mouse wheel = zoom (0.1 to 5.0)
- Middle-click drag = pan
- Touch: two-finger = pan
- Renders `JournalElement` children positioned via `transform: translate(x, y) rotate(z)deg`
- Click on empty canvas = deselect
- Selected element shows resize handles

**New file:** `app/journal/hooks/useJournalCanvas.ts`

```typescript
// State: panX, panY, zoom, selectedElementId
// Functions: setPan, setZoom, selectElement, deselectAll
// Persists pan/zoom to localStorage
```

### Page Selector

**New file:** `app/journal/components/JournalPageSelector.tsx`

- Sidebar with list of user's pages
- "New Page" button
- Each page shows title, date, element count
- Click to navigate to page
- Active page highlighted

### Main Page

**New file:** `app/journal/page.tsx`

```typescript
// SSR: auth check, fetch pages, render JournalPageSelector + JournalCanvas
```

**New file:** `app/journal/[pageId]/page.tsx`

```typescript
// SSR: auth check, fetch page + elements, render canvas with elements
```

---

## Phase 2 — Drawing (2-3 hours)

### Drawing Hook

**New file:** `app/journal/hooks/useJournalDrawing.ts`

```typescript
// State: currentStroke (points being drawn), strokes (completed)
// Functions: startStroke, addPoint, endStroke, eraseAt
// Integrates with useJournalElements for persistence
```

### Drawing Element Component

**New file:** `app/journal/components/elements/JournalDrawingElement.tsx`

- Renders SVG with `<path>` elements from structured stroke data
- Each stroke: `points.map((p, i) => \`${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}\`).join(' ')`
- Pen: stroke with color and width
- Eraser: white stroke (or use `mix-blend-mode: destination-out`)

### Toolbar Integration

**Update:** `app/journal/components/JournalToolbar.tsx`

Add drawing tools:
- Pen button (configurable color, size 1-8px)
- Eraser button
- Clear drawing button

### Undo/Redo

**New file:** `app/journal/hooks/useJournalUndoRedo.ts`

```typescript
// Stack of canvas states
// Functions: pushState, undo, redo, canUndo, canRedo
// Each state: { elements: JournalElement[] }
```

---

## Phase 3 — Text + Notes (1-2 hours)

### Text Element Component

**New file:** `app/journal/components/elements/JournalTextElement.tsx`

- Renders plain text via `{element.content.text}` (never `dangerouslySetInnerHTML`)
- Double-click to enter edit mode (contentEditable)
- On blur or Enter: save text via API
- Shows resize handles when selected
- Font size, weight, fontStyle from content

### Note Element Component

**New file:** `app/journal/components/elements/JournalNoteElement.tsx`

- Sticky note styling (background color from `content.color`)
- Same text editing as TextElement
- Paper texture background

### Toolbar Integration

**Update:** `app/journal/components/JournalToolbar.tsx`

Add:
- Text tool button
- Note tool button
- Color picker (for text color, note color)

---

## Phase 4 — Images (2-3 hours)

### Image Storage Abstraction

**New file:** `app/journal/lib/journal-storage.ts`

```typescript
export interface JournalImageStorage {
  upload(key: string, buffer: Buffer, contentType: string): Promise<void>
  delete(key: string): Promise<void>
  getUrl(key: string): Promise<string>
}

export class LocalImageStorage implements JournalImageStorage { ... }
// Production: VercelBlobStorage or S3ImageStorage
```

### Upload API

**New file:** `app/api/journal/images/upload/route.ts`

```typescript
// POST: multipart/form-data
// 1. requireAuth
// 2. Read file buffer
// 3. Validate content type via file-type (sniff actual bytes)
// 4. Reject if not JPEG/PNG/WebP
// 5. Reject if > 5MB
// 6. Process with sharp: resize to max 1920×1080, convert to WebP, strip metadata
// 7. Generate storage key: journal/{userId}/{uuid}.webp
// 8. Store via storage adapter
// 9. Return { assetId, width, height }
```

### Image Element Component

**New file:** `app/journal/components/elements/JournalImageElement.tsx`

- Renders `<img src={/api/journal/images/${assetId}}>`
- Resize handles when selected
- Alt text display

### Image Upload Handler

**New file:** `app/journal/components/JournalImageUpload.tsx`

- File input with accept="image/jpeg,image/png,image/webp"
- Drag-and-drop handler
- Validates file client-side before upload (size, type)
- Shows upload progress
- On success: creates image element on canvas

### Image Serving Route

**New file:** `app/api/journal/images/[assetId]/route.ts`

```typescript
// GET: serve processed WebP
// 1. requireAuth
// 2. Validate assetId belongs to user (parse userId from key)
// 3. Read from storage
// 4. Return with Content-Type: image/webp, Cache-Control headers
```

---

## Phase 5 — Kadence Content Cards (2-3 hours)

### Content Picker Modal

**New file:** `app/journal/components/JournalContentPicker.tsx`

- Modal with tabs: Goals, Habits, Todos, Focus Sessions
- Fetches user's existing content from respective APIs
- Click to select → creates read-only card element on canvas
- Shows preview of selected item

### Read-Only Card Components

**New files:**

- `app/journal/components/elements/JournalGoalElement.tsx`
- `app/journal/components/elements/JournalHabitElement.tsx`
- `app/journal/components/elements/JournalTodoElement.tsx`
- `app/journal/components/elements/JournalFocusElement.tsx`

Each component:
- Fetches live data from source entity via API
- Renders read-only card with relevant fields
- Shows source entity name, status, progress
- Locked by default (cannot edit linked data from journal)

### API Routes for Card Data

**New files:**

- `app/api/journal/cards/goal/[sourceId]/route.ts` — fetch goal data
- `app/api/journal/cards/habit/[sourceId]/route.ts` — fetch habit data
- `app/api/journal/cards/todo/[sourceId]/route.ts` — fetch todo data
- `app/api/journal/cards/focus/[sourceId]/route.ts` — fetch focus session data

Each route:
- `requireAuth()`
- Verify source entity belongs to user
- Return sanitized, structured data

---

## Phase 6 — Polish (2-3 hours)

### Navigation Integration

**Update:** `components/SideNav.tsx`

```typescript
import { PenTool } from 'lucide-react'
// Add to navItems:
{ name: 'Journal', href: '/journal', icon: PenTool, description: 'Freehand' },
```

**Update:** `components/NavigationBar.tsx`

```typescript
// Add to navItems:
{ name: 'Journal', href: '/journal' },
```

### Locked Element UI

- Lock icon overlay on locked elements
- Disable drag/resize/delete for locked elements
- Tooltip: "This element is locked"

### Visual Polish

- Paper texture backgrounds (reuse existing `paper-grain` CSS)
- Tape/pin decorations (reuse existing CSS classes)
- Smooth transitions for pan/zoom
- Loading states for API calls
- Error toasts for failed saves

### Responsive Behavior

- Mobile: single-column layout, toolbar at bottom
- Tablet: two-column, toolbar at top
- Desktop: full canvas with sidebar

### Testing

- Unit tests for Zod schemas
- Integration tests for API routes
- E2E tests for core flows (create page, add elements, verify persistence)

---

## File Summary

### New Files

| File | Purpose |
|------|---------|
| `prisma/schema.prisma` | Updated with JournalPage, JournalElement |
| `lib/validations/journal.ts` | Zod schemas for all element types |
| `types/journal.ts` | TypeScript type definitions |
| `app/api/journal/pages/route.ts` | Pages CRUD |
| `app/api/journal/pages/[pageId]/route.ts` | Single page CRUD |
| `app/api/journal/pages/[pageId]/elements/route.ts` | Element create |
| `app/api/journal/pages/[pageId]/elements/[elementId]/route.ts` | Element update/delete |
| `app/api/journal/pages/[pageId]/elements/batch/route.ts` | Batch element update |
| `app/api/journal/images/upload/route.ts` | Image upload |
| `app/api/journal/images/[assetId]/route.ts` | Image serving |
| `app/api/journal/cards/goal/[sourceId]/route.ts` | Goal card data |
| `app/api/journal/cards/habit/[sourceId]/route.ts` | Habit card data |
| `app/api/journal/cards/todo/[sourceId]/route.ts` | Todo card data |
| `app/api/journal/cards/focus/[sourceId]/route.ts` | Focus card data |
| `app/journal/page.tsx` | Journal list page |
| `app/journal/[pageId]/page.tsx` | Single journal page |
| `app/journal/components/JournalCanvas.tsx` | Canvas container |
| `app/journal/components/JournalToolbar.tsx` | Tool palette |
| `app/journal/components/JournalPageSelector.tsx` | Page list sidebar |
| `app/journal/components/JournalContentPicker.tsx` | Content card picker |
| `app/journal/components/JournalImageUpload.tsx` | Image upload handler |
| `app/journal/components/elements/JournalTextElement.tsx` | Text element |
| `app/journal/components/elements/JournalDrawingElement.tsx` | Drawing element |
| `app/journal/components/elements/JournalImageElement.tsx` | Image element |
| `app/journal/components/elements/JournalNoteElement.tsx` | Note element |
| `app/journal/components/elements/JournalGoalElement.tsx` | Goal card |
| `app/journal/components/elements/JournalHabitElement.tsx` | Habit card |
| `app/journal/components/elements/JournalTodoElement.tsx` | Todo card |
| `app/journal/components/elements/JournalFocusElement.tsx` | Focus card |
| `app/journal/hooks/useJournalCanvas.ts` | Pan/zoom, selection |
| `app/journal/hooks/useJournalElements.ts` | Element CRUD |
| `app/journal/hooks/useJournalDrawing.ts` | Stroke management |
| `app/journal/hooks/useJournalPersistence.ts` | Debounced save |
| `app/journal/hooks/useJournalUndoRedo.ts` | Undo/redo |
| `app/journal/lib/journal-api.ts` | API client |
| `app/journal/lib/journal-storage.ts` | Image storage |
| `app/journal/types/journal.ts` | Local types |

### Modified Files

| File | Change |
|------|--------|
| `prisma/schema.prisma` | Add JournalPage, JournalElement, User.journalPages |
| `lib/validations/index.ts` | Export journal validations |
| `components/SideNav.tsx` | Add Journal nav item |
| `components/NavigationBar.tsx` | Add Journal nav item |

---

## Security Checklist

- [ ] All routes use `requireAuth()`
- [ ] Server derives userId from JWT (never trusts client)
- [ ] Page ownership verified on every element mutation
- [ ] Element mutations verify `element.pageId === pageId`
- [ ] Locked elements reject mutation requests
- [ ] Zod validation on all inputs
- [ ] Image upload: content sniffing via `file-type` (not MIME)
- [ ] Image upload: reject SVG, reject > 5MB
- [ ] Image processing: Sharp strips metadata
- [ ] Text rendering: `textContent` only (no `dangerouslySetInnerHTML`)
- [ ] Image rendering: `<img src={server-validated-url}>`
- [ ] Drawing rendering: structured SVG path data
- [ ] No arbitrary URLs in v1
- [ ] No arbitrary SVG uploads
- [ ] No iframe support
- [ ] Storage keys generated server-side
- [ ] Payload limits enforced
- [ ] Batch update limits enforced

---

*Implementation plan ready. Begin with Phase 1.*
