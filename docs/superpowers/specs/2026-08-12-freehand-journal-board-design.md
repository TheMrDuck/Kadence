# Phase 4 — Freehand Journal Board

**Date:** 2026-08-12
**Status:** Spec Approved — Ready for Implementation
**Scope:** Canvas foundation, drawing, text, content cards, images

---

## 1. Conceptual Model

A digital physical journal whose pages happen to be interactive. Not a whiteboard with widgets. Not Notion. Not Miro. A personal digital space that can become whatever the user wants.

```
JournalPage
    └── JournalElement[]
```

- Each page is a freeform canvas
- Elements are placed freely (no grid)
- Canvas uses logical coordinates (not percentages)
- User experience: "infinite" via large bounds + pan/zoom

---

## 2. Data Model

### JournalPage

```prisma
model JournalPage {
  id          String   @id @default(cuid())
  userId      String
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  title       String?
  pageDate    DateTime? @db.Date  // null = freeform page
  type        String   @default("freeform") // "daily" | "freeform"
  elements    JournalElement[]
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([userId, pageDate])
  @@index([userId, type])
}
```

### JournalElement

```prisma
model JournalElement {
  id          String   @id @default(cuid())
  pageId      String
  page        JournalPage @relation(fields: [pageId], references: [id], onDelete: Cascade)
  type        String   // discriminated by content schema
  x           Float    // logical canvas coordinate
  y           Float
  width       Float
  height      Float
  rotation    Float    @default(0)
  zIndex      Int      @default(0)
  decoration  Json?    // optional decoration: { type: "tape" | "pin", ... }
  content     Json     // type-specific validated payload
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([pageId, zIndex])
}
```

### User model addition

```prisma
// In model User:
journalPages JournalPage[]
```

---

## 3. Element Types & Content Schemas

### Type Discriminator

```typescript
type JournalElementType =
  | "text"
  | "drawing"
  | "image"
  | "note"
  | "goal"
  | "habit"
  | "todo"
  | "focus-session"
  | "quote"
  | "mood"
```

### Zod Discriminated Union

```typescript
const JournalElementContentSchema = z.discriminatedUnion("type", [
  TextContentSchema,      // type: "text"
  DrawingContentSchema,   // type: "drawing"
  ImageContentSchema,     // type: "image"
  NoteContentSchema,      // type: "note"
  GoalContentSchema,      // type: "goal"
  HabitContentSchema,     // type: "habit"
  TodoContentSchema,      // type: "todo"
  FocusSessionSchema,     // type: "focus-session"
  QuoteContentSchema,     // type: "quote"
  MoodContentSchema,      // type: "mood"
])
```

### Content Schemas

```typescript
// ── Text ──
const TextContentSchema = z.object({
  type: z.literal("text"),
  text: z.string().max(5000),         // plain text only
  fontSize: z.number().min(12).max(72).default(16),
  fontWeight: z.enum(["normal", "bold"]).default("normal"),
  fontStyle: z.enum(["normal", "italic"]).default("normal"),
  color: z.string().default("#000000"),
})

// ── Drawing ──
const DrawingContentSchema = z.object({
  type: z.literal("drawing"),
  version: z.literal(1),
  strokes: z.array(z.object({
    points: z.array(z.object({ x: z.number(), y: z.number() })),
    color: z.string(),
    width: z.number().min(1).max(16),
    tool: z.enum(["pen", "eraser"]),
  })),
})

// ── Image ──
const ImageContentSchema = z.object({
  type: z.literal("image"),
  assetId: z.string(),                 // safe storage key, not user-controlled URL
  alt: z.string().max(200).default(""),
  originalWidth: z.number(),
  originalHeight: z.number(),
})

// ── Note (sticky) ──
const NoteContentSchema = z.object({
  type: z.literal("note"),
  text: z.string().max(2000),
  color: z.enum(["wheat", "cream", "blush", "sky", "sage", "orange", "lavender"]).default("wheat"),
  fontSize: z.number().min(12).max(32).default(14),
})

// ── Goal ──
const GoalContentSchema = z.object({
  type: z.literal("goal"),
  sourceId: z.string(),                // reference to existing Goal
  displayName: z.string(),             // denormalized display name
})

// ── Habit ──
const HabitContentSchema = z.object({
  type: z.literal("habit"),
  sourceId: z.string(),
  displayName: z.string(),
})

// ── Todo ──
const TodoContentSchema = z.object({
  type: z.literal("todo"),
  sourceId: z.string(),
  displayName: z.string(),
})

// ── Focus Session ──
const FocusSessionSchema = z.object({
  type: z.literal("focus-session"),
  sourceId: z.string(),
  displayName: z.string(),
  duration: z.number().optional(),
})

// ── Quote ──
const QuoteContentSchema = z.object({
  type: z.literal("quote"),
  text: z.string().max(2000),
  author: z.string().max(200).optional(),
})

// ── Mood ──
const MoodContentSchema = z.object({
  type: z.literal("mood"),
  rating: z.number().min(1).max(5),
  label: z.string().max(50).optional(),
})
```

---

## 4. Decoration System

Decoupled from layout. Reuses visual language from existing tape/pin system.

```typescript
const DecorationSchema = z.object({
  type: z.enum(["none", "tape", "pin"]),
  color: z.string().optional(),         // washi/pin color
  rotation: z.number().min(-45).max(45).default(0),
})
```

Each `JournalElement` optionally has:

```typescript
decoration: {
  type: "tape" | "pin" | "none",
  color?: "primary" | "ochre" | "rose" | "sage" | "sky" | "lavender" | "peach",
  rotation?: number,
}
```

Visual components are imported from existing design tokens — not coupled to `SectionWrapper`.

---

## 5. Canvas Architecture

### Coordinate System

Logical canvas coordinates, not percentages:

```
Bounds: -10000 to +10000 in both axes
Viewport: transforms via screen = canvasCoord × zoom + pan
```

This gives the user "infinite" feel while keeping positioning stable.

### Pan/Zoom

```
screenX = (canvasX - panX) × zoom
screenY = (canvasY - panY) × zoom
```

- Mouse wheel = zoom
- Middle-click drag or two-finger = pan
- Ctrl+scroll = zoom
- Pan/zoom state persisted in localStorage (not DB)

### Selection

- Click to select single element
- Shift+click for multi-select (future)
- Click on empty canvas = deselect
- Drag on empty canvas = selection box (future)

---

## 6. Persistence Strategy

### Optimistic Local State + Debounced Server Persistence

```
User interaction
       ↓
React state (instant)
       ↓
UI update
       ↓
debounce 500-1000ms
       ↓
PATCH /api/journal/elements
       ↓
Prisma
```

- Canvas state held in React (zustand or useRef)
- On element change: mark dirty, start debounce timer
- On debounce fire: batch all changes into single PATCH request
- On page unload: flush pending changes immediately
- On server error: keep local state, show retry option

### Page Load

```
Server (Prisma) → initial state
       ↓
React (local state)
       ↓
All subsequent changes via optimistic updates
```

---

## 7. API Routes

### Pages

```
GET    /api/journal/pages              → list user's pages
POST   /api/journal/pages              → create new page
GET    /api/journal/pages/[pageId]     → fetch page + elements
PATCH  /api/journal/pages/[pageId]     → update page metadata
DELETE /api/journal/pages/[pageId]     → soft delete page
```

### Elements

```
POST   /api/journal/pages/[pageId]/elements      → create element
PATCH  /api/journal/pages/[pageId]/elements/[id]  → update element
DELETE /api/journal/pages/[pageId]/elements/[id]  → delete element
PATCH  /api/journal/pages/[pageId]/elements/batch → batch update (positions, z-indices)
```

### Images

```
POST   /api/journal/images/upload      → upload image (multipart)
GET    /api/journal/images/[assetId]   → serve processed image
```

### Security at Every Boundary

```
requireAuth(request)
    ↓
derive userId from JWT
    ↓
verify JournalPage.userId === request.userId
    ↓
reject if mismatch
```

Never trust client-sent `userId`. Server derives from authenticated session.

---

## 8. Image Security

### Upload Pipeline

```
User drops image
       ↓
validate content type (file-type library — sniff actual bytes)
       ↓
reject if not JPEG/PNG/WebP
       ↓
reject if > 5MB
       ↓
process with sharp:
  - resize to max 1920×1080 (maintain aspect)
  - convert to WebP
  - strip metadata (EXIF, ICC)
       ↓
generate storage key: {userId}/{uuid}.webp
       ↓
store via abstracted storage adapter
       ↓
return { assetId, url, width, height }
```

### Storage Abstraction

```typescript
interface JournalImageStorage {
  upload(key: string, buffer: Buffer, contentType: string): Promise<void>
  delete(key: string): Promise<void>
  getUrl(key: string): Promise<string>
}
```

Implementations:
- `LocalImageStorage` — development (writes to /public/uploads)
- `S3ImageStorage` — production (Vercel Blob or S3)

Database stores `assetId` (the storage key), never user-controlled URLs.

### Serving

- Serve images with `Content-Type: image/webp`
- Do NOT use `Content-Disposition: attachment` — images render in the journal
- Add `Cache-Control: public, max-age=31536000, immutable` for processed images

---

## 9. Component Architecture

```
app/journal/
├── page.tsx                           # SSR: list pages, auth check
├── [pageId]/
│   └── page.tsx                       # SSR: fetch page + elements
│
├── components/
│   ├── JournalCanvas.tsx              # Canvas container (pan/zoom, grid)
│   ├── JournalToolbar.tsx             # Tool palette
│   ├── JournalPageSelector.tsx        # Page list sidebar
│   ├── JournalContentPicker.tsx       # Modal to add existing Kadence content
│   ├── JournalImageUpload.tsx         # Secure image upload handler
│   │
│   └── elements/
│       ├── JournalTextElement.tsx     # Safe text (textContent only)
│       ├── JournalDrawingElement.tsx  # SVG path rendering
│       ├── JournalImageElement.tsx    # Safe img with processed asset
│       ├── JournalNoteElement.tsx     # Sticky note
│       ├── JournalGoalElement.tsx     # Read-only goal card
│       ├── JournalHabitElement.tsx    # Read-only habit card
│       ├── JournalTodoElement.tsx     # Read-only todo card
│       ├── JournalFocusElement.tsx    # Read-only focus card
│       ├── JournalQuoteElement.tsx    # Quote display
│       └── JournalMoodElement.tsx     # Mood indicator
│
├── hooks/
│   ├── useJournalCanvas.ts            # Pan/zoom, selection, transform utils
│   ├── useJournalElements.ts          # Element CRUD, optimistic updates
│   ├── useJournalDrawing.ts           # SVG stroke management
│   └── useJournalPersistence.ts       # Debounced save, batch updates
│
├── lib/
│   ├── journal-api.ts                 # Server actions for CRUD
│   ├── journal-validations.ts         # Zod schemas
│   └── journal-storage.ts            # Image storage abstraction
│
└── types/
    └── journal.ts                     # TypeScript type definitions
```

---

## 10. Security Model

### Input Validation

```typescript
// Every element creation/update goes through Zod
const CreateElementSchema = z.object({
  type: JournalElementType,
  x: z.number().min(-10000).max(10000),
  y: z.number().min(-10000).max(10000),
  width: z.number().min(20).max(2000),
  height: z.number().min(20).max(2000),
  rotation: z.number().min(-180).max(180).default(0),
  zIndex: z.number().int().min(0).max(1000).default(0),
  decoration: DecorationSchema.optional(),
  content: JournalElementContentSchema,  // discriminated by type
})
```

### Limits

| Resource | Limit |
|----------|-------|
| Elements per page | 500 |
| Text content | 5,000 chars |
| Note content | 2,000 chars |
| Image file size | 5 MB |
| Image dimensions | 1920 × 1080 max |
| Stroke points | 10,000 per element |
| Pages per user | 200 |
| Strokes per drawing | 100 |

### Rendering Rules

- **Text**: Use `textContent`, never `dangerouslySetInnerHTML`
- **Images**: Use `<img src={url}>` where `url` comes from server-validated `assetId`
- **Drawings**: Render SVG `<path>` elements from structured point data
- **Cards**: Render from structured fields, never inject raw content

### Attack Surfaces Mitigated

| Attack | Mitigation |
|--------|------------|
| XSS via text | Plain text rendering, no HTML parsing |
| XSS via SVG upload | SVG rejected in v1 |
| XSS via image metadata | Sharp strips EXIF/ICC on processing |
| SSRF via URLs | No arbitrary URL support in v1 |
| IDOR | Server derives userId from JWT, never trusts client |
| File type spoofing | Content sniffing via `file-type` library |
| Path traversal | Storage keys generated server-side, not from user input |
| DoS via large payloads | Element limits, content size limits, batch size limits |

---

## 11. Navigation Integration

Add to `SideNav.tsx`:

```typescript
{ name: 'Journal', href: '/journal', icon: PenTool, description: 'Freehand' },
```

Add to `NavigationBar.tsx`:

```typescript
{ name: 'Journal', href: '/journal' },
```

---

## 12. Implementation Phases

### Phase 1 — Canvas Foundation (3-4 hours)

- Prisma models: `JournalPage`, `JournalElement`
- API routes: `/api/journal/pages`, `/api/journal/pages/[pageId]/elements`
- Zod validation schemas
- `JournalPage` page with canvas + pan/zoom
- `JournalCanvas` component
- `JournalPageSelector` (sidebar with page list)
- Basic element CRUD via API
- Optimistic local state + debounced persistence

### Phase 2 — Drawing (2-3 hours)

- `useJournalDrawing` hook for SVG stroke management
- `JournalDrawingElement` component
- Pen tool with configurable stroke size (1-8px)
- Eraser tool
- Undo/redo stack
- Stroke persistence in `content: { version: 1, strokes: [...] }`

### Phase 3 — Text (1-2 hours)

- `JournalTextElement` component (uses `textContent`)
- Double-click to edit inline
- Basic formatting: bold, italic, font size
- Resize handles

### Phase 4 — Existing Kadence Content (2-3 hours)

- Content picker modal (Goal, Habit, Todo, Focus Session, Quote, Mood)
- Read-only embedded cards
- `JournalGoalElement`, `JournalHabitElement`, etc.

### Phase 5 — Images (2-3 hours)

- Secure upload API with content sniffing
- Sharp processing pipeline
- `JournalImageStorage` abstraction
- `JournalImageElement` component

---

## 13. Testing Strategy

### Unit Tests

- Zod schema validation for every content type
- Authorization checks (ownership verification)
- Image processing pipeline (file-type detection, size limits)
- Canvas coordinate transforms

### Integration Tests

- API routes: create/update/delete pages and elements
- Image upload: valid files, invalid files, oversized files
- Batch element updates
- Page deletion cascading

### E2E Tests (Playwright)

- Create page, add text element, verify persistence
- Add drawing, verify strokes render
- Upload image, verify it renders in journal
- Add goal card, verify live data displays
- Pan/zoom behavior
- Tool switching

---

## 14. Migration Plan

1. Add `JournalPage` and `JournalElement` models to schema
2. Add `journalPages` relation to `User` model
3. Run `npx prisma migrate dev --name add-journal-models`
4. Create API routes
5. Create components
6. Add navigation links
7. Test end-to-end

---

## Appendix A: Type Definitions

```typescript
// types/journal.ts

export type JournalElementType =
  | "text"
  | "drawing"
  | "image"
  | "note"
  | "goal"
  | "habit"
  | "todo"
  | "focus-session"
  | "quote"
  | "mood"

export interface JournalPage {
  id: string
  userId: string
  title: string | null
  pageDate: string | null   // ISO date string
  type: "daily" | "freeform"
  elements: JournalElement[]
  createdAt: string
  updatedAt: string
}

export interface JournalElement {
  id: string
  pageId: string
  type: JournalElementType
  x: number
  y: number
  width: number
  height: number
  rotation: number
  zIndex: number
  decoration: ElementDecoration | null
  content: JournalElementContent
  createdAt: string
  updatedAt: string
}

export type ElementDecoration = {
  type: "tape" | "pin"
  color?: string
  rotation?: number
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
  | QuoteContent
  | MoodContent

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

export interface QuoteContent {
  type: "quote"
  text: string
  author?: string
}

export interface MoodContent {
  type: "mood"
  rating: number
  label?: string
}
```

---

## Appendix B: API Response Format

```typescript
// Successful response
{
  success: true,
  data: JournalPage
}

// Error response
{
  success: false,
  error: string,
  details?: Record<string, any>
}

// List response
{
  success: true,
  data: JournalPage[],
  total: number
}
```

---

*Spec written and committed. Ready for implementation plan.*
