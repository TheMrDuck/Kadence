# Phase 4 — Freehand Journal Board

**Date:** 2026-08-12
**Status:** Revised — Ready for Implementation
**Scope:** Canvas foundation, drawing, text, images, notes, read-only Kadence cards

---

## 1. Design Principles

1. **Prisma/API is the source of truth.** Client state is optimistic cache only. Every mutation goes through authenticated API → Zod validation → Prisma.
2. **One model, typed content.** `JournalElement` stores structured JSON validated by Zod discriminated unions. No separate tables per element type.
3. **SVG path data, not raw SVG.** Drawings are `{ points, color, width, tool }[]`. No user-supplied SVG markup enters the system.
4. **Independent positioning.** Journal uses its own logical canvas coordinates. No shared positioning logic with the dashboard.
5. **Security first-class.** No raw HTML. No arbitrary SVG. No arbitrary URLs/iframes. No client-only authorization. No trusting MIME types or filenames. Strict payload limits. Ownership checks on every mutation. Sanitized and normalized data before persistence.
6. **Keep v1 small.** Text, drawing, images, notes, read-only Kadence cards. Nothing else. No Miro. No Notion.

---

## 2. Data Model

### JournalPage

```prisma
model JournalPage {
  id          String   @id @default(cuid())
  userId      String
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  title       String?
  pageDate    DateTime? @db.Date   // null = freeform page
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
  type        String   // discriminated union member
  locked      Boolean  @default(false)
  x           Float    // logical canvas coordinate
  y           Float
  width       Float
  height      Float
  rotation    Float    @default(0)
  zIndex      Int      @default(0)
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

### Migration

```
npx prisma migrate dev --name add-journal-models
```

---

## 3. Element Types — v1 Only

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
```

No Quote. No Mood. No tables. No code blocks. No embeds. No arbitrary URLs. No iframes.

### Zod Discriminated Union

```typescript
const JournalElementContentSchema = z.discriminatedUnion("type", [
  TextContentSchema,
  DrawingContentSchema,
  ImageContentSchema,
  NoteContentSchema,
  GoalContentSchema,
  HabitContentSchema,
  TodoContentSchema,
  FocusSessionSchema,
])
```

### Content Schemas

```typescript
// ── Text ──
const TextContentSchema = z.object({
  type: z.literal("text"),
  text: z.string().max(5000),
  fontSize: z.number().min(12).max(72).default(16),
  fontWeight: z.enum(["normal", "bold"]).default("normal"),
  fontStyle: z.enum(["normal", "italic"]).default("normal"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#000000"),
})

// ── Drawing ──
const DrawingContentSchema = z.object({
  type: z.literal("drawing"),
  version: z.literal(1),
  strokes: z.array(DrawingStrokeSchema).max(100),
})

const DrawingStrokeSchema = z.object({
  points: z.array(z.object({
    x: z.number().min(-10000).max(10000),
    y: z.number().min(-10000).max(10000),
  })).max(10000),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  width: z.number().min(1).max(16),
  tool: z.enum(["pen", "eraser"]),
})

// ── Image ──
const ImageContentSchema = z.object({
  type: z.literal("image"),
  assetId: z.string().max(200),        // server-generated storage key
  alt: z.string().max(200).default(""),
  originalWidth: z.number().positive(),
  originalHeight: z.number().positive(),
})

// ── Note (sticky) ──
const NoteContentSchema = z.object({
  type: z.literal("note"),
  text: z.string().max(2000),
  color: z.enum(["wheat", "cream", "blush", "sky", "sage", "orange", "lavender"]).default("wheat"),
  fontSize: z.number().min(12).max(32).default(14),
})

// ── Goal (read-only card) ──
const GoalContentSchema = z.object({
  type: z.literal("goal"),
  sourceId: z.string(),                // FK to Goal.id
  displayName: z.string().max(200),
})

// ── Habit (read-only card) ──
const HabitContentSchema = z.object({
  type: z.literal("habit"),
  sourceId: z.string(),
  displayName: z.string().max(200),
})

// ── Todo (read-only card) ──
const TodoContentSchema = z.object({
  type: z.literal("todo"),
  sourceId: z.string(),
  displayName: z.string().max(200),
})

// ── Focus Session (read-only card) ──
const FocusSessionSchema = z.object({
  type: z.literal("focus-session"),
  sourceId: z.string(),
  displayName: z.string().max(200),
  duration: z.number().positive().optional(),
})
```

### Create Element Request

```typescript
const CreateElementSchema = z.object({
  type: JournalElementType,
  x: z.number().min(-10000).max(10000),
  y: z.number().min(-10000).max(10000),
  width: z.number().min(20).max(2000),
  height: z.number().min(20).max(2000),
  rotation: z.number().min(-180).max(180).default(0),
  zIndex: z.number().int().min(0).max(1000).default(0),
  content: JournalElementContentSchema,
})
```

### Update Element Request

```typescript
const UpdateElementSchema = z.object({
  x: z.number().min(-10000).max(10000).optional(),
  y: z.number().min(-10000).max(10000).optional(),
  width: z.number().min(20).max(2000).optional(),
  height: z.number().min(20).max(2000).optional(),
  rotation: z.number().min(-180).max(180).optional(),
  zIndex: z.number().int().min(0).max(1000).optional(),
  locked: z.boolean().optional(),
  content: JournalElementContentSchema.optional(),
})
```

---

## 4. Canvas Architecture

### Coordinate System

Logical canvas coordinates — **not percentages**:

```
Bounds: -10000 to +10000 in both axes
Viewport transform: screen = (canvas - pan) × zoom
```

This gives "infinite" feel while keeping positioning stable and debuggable.

### Why Not Percentages

The existing dashboard uses percentage-based positioning for responsive layout. The journal is a spatial composition tool — it needs absolute coordinates for:
- Drawing strokes (natural point-to-point)
- Precise element placement
- Rotation and transform math
- Pan/zoom math
- Stable persistence

### Pan/Zoom

```
screenX = (canvasX - panX) × zoom
screenY = (canvasY - panY) × zoom
```

- Mouse wheel = zoom
- Middle-click drag = pan
- Touch: two-finger = pan
- Pan/zoom state persisted in localStorage (not DB)

### Selection

- Click to select single element
- Click on empty canvas = deselect
- Selected element shows resize handles
- Locked elements: no drag, no resize, no delete (visual indicator only)

---

## 5. Persistence Strategy

### Prisma/API Is the Source of Truth

All state lives in Prisma. Client React state is an optimistic cache.

### Optimistic Updates + Debounced Persistence

```
User interaction
       ↓
React state (instant)
       ↓
UI update
       ↓
markDirty()
       ↓
debounce 800ms
       ↓
batchPendingChanges()
       ↓
PATCH /api/journal/pages/[id]/elements/batch
       ↓
Zod validation
       ↓
Prisma upsertMany()
```

- On page unload: flush pending changes immediately via `navigator.sendBeacon`
- On server error: keep local state, show retry toast
- On network failure: queue changes, retry on reconnect

### Page Load

```
GET /api/journal/pages/[id]
       ↓
Prisma (source of truth)
       ↓
React state (initial)
       ↓
All subsequent mutations via optimistic updates
```

---

## 6. API Routes

### Pages

```
GET    /api/journal/pages              → list user's pages
POST   /api/journal/pages              → create new page
GET    /api/journal/pages/[pageId]     → fetch page + elements
PATCH  /api/journal/pages/[pageId]     → update page metadata
DELETE /api/journal/pages/[pageId]     → hard delete page + cascade elements
```

### Elements

```
POST   /api/journal/pages/[pageId]/elements           → create element
PATCH  /api/journal/pages/[pageId]/elements/[elementId] → update element
DELETE /api/journal/pages/[pageId]/elements/[elementId] → delete element
PATCH  /api/journal/pages/[pageId]/elements/batch      → batch update (positions, z-indices)
```

### Images

```
POST   /api/journal/images/upload      → upload image (multipart)
```

Image serving: via `GET /api/journal/images/[assetId]` (returns processed WebP).

### Authorization at Every Boundary

```typescript
// Every route handler:
const userId = await requireAuth(request)       // JWT → userId
const page = await prisma.journalPage.findUnique({ where: { id: pageId } })
if (!page || page.userId !== userId) {
  return NextResponse.json({ error: "Not found" }, { status: 404 })
}
```

- Server derives `userId` from JWT — never trusts client-sent `userId`
- If someone sends `pageId: "someone-elses-page"` → rejected
- Element mutations verify `element.pageId === pageId`
- Locked elements: reject mutation requests (except unlock by owner)

---

## 7. Image Security

### Upload Pipeline

```
User drops image
       ↓
validate file content (file-type library — sniff actual bytes)
       ↓
reject if not JPEG / PNG / WebP
       ↓
reject if > 5MB
       ↓
process with sharp:
  - resize to max 1920×1080 (maintain aspect ratio)
  - convert to WebP
  - strip all metadata (EXIF, ICC, XMP)
       ↓
generate storage key: journal/{userId}/{uuid}.webp
       ↓
store via abstracted storage adapter
       ↓
return { assetId, width, height }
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
- `LocalImageStorage` — dev (writes to `/public/uploads/journal/`)
- `VercelBlobStorage` — production (Vercel Blob or S3-compatible)

Database stores `assetId` (the storage key), never user-controlled URLs or paths.

### Serving

- `GET /api/journal/images/[assetId]` → serve processed WebP
- Validate `assetId` belongs to requesting user
- `Content-Type: image/webp`
- `Cache-Control: public, max-age=31536000, immutable`

---

## 8. Component Architecture

```
app/journal/
├── page.tsx                           # SSR: list pages, auth check
├── [pageId]/
│   └── page.tsx                       # SSR: fetch page + elements
│
├── components/
│   ├── JournalCanvas.tsx              # Canvas container (pan/zoom, selection)
│   ├── JournalToolbar.tsx             # Tool palette (pen, text, image, note)
│   ├── JournalPageSelector.tsx        # Page list sidebar
│   ├── JournalContentPicker.tsx       # Modal to add Kadence content cards
│   ├── JournalImageUpload.tsx         # Secure image upload handler
│   │
│   └── elements/
│       ├── JournalTextElement.tsx     # Safe text (textContent only)
│       ├── JournalDrawingElement.tsx  # SVG path rendering from structured data
│       ├── JournalImageElement.tsx    # Safe img with processed asset
│       ├── JournalNoteElement.tsx     # Sticky note
│       ├── JournalGoalElement.tsx     # Read-only goal card
│       ├── JournalHabitElement.tsx    # Read-only habit card
│       ├── JournalTodoElement.tsx     # Read-only todo card
│       └── JournalFocusElement.tsx    # Read-only focus card
│
├── hooks/
│   ├── useJournalCanvas.ts            # Pan/zoom, selection, coordinate transforms
│   ├── useJournalElements.ts          # Element CRUD, optimistic updates
│   ├── useJournalDrawing.ts           # SVG stroke capture and management
│   └── useJournalPersistence.ts       # Debounced save, batch updates
│
├── lib/
│   ├── journal-api.ts                 # API client functions
│   ├── journal-validations.ts         # Zod schemas
│   └── journal-storage.ts            # Image storage abstraction
│
└── types/
    └── journal.ts                     # TypeScript type definitions
```

---

## 9. Rendering Rules

### Text

```tsx
// CORRECT — plain text rendering
<div style={{ fontSize: element.content.fontSize }}>
  {element.content.text}
</div>

// NEVER — XSS vector
<div dangerouslySetInnerHTML={{ __html: element.content.text }} />
```

### Images

```tsx
// CORRECT — assetId comes from server-validated response
<img src={`/api/journal/images/${element.content.assetId}`}
     alt={element.content.alt} />

// NEVER — user-supplied URL
<img src={element.content.url} />
```

### Drawings

```tsx
// CORRECT — structured point data rendered as SVG paths
<svg width={element.width} height={element.height}>
  {element.content.strokes.map((stroke, i) => (
    <path key={i}
          d={stroke.points.map((p, j) =>
            `${j === 0 ? 'M' : 'L'} ${p.x} ${p.y}`
          ).join(' ')}
          stroke={stroke.color}
          strokeWidth={stroke.width}
          fill="none" />
  ))}
</svg>

// NEVER — raw SVG from user
<div dangerouslySetInnerHTML={{ __html: userSvg }} />
```

### Read-Only Cards

```tsx
// CORRECT — structured fields from live data fetch
<div className="journal-card">
  <h3>{goal.name}</h3>
  <p>{goal.progress}%</p>
</div>

// NEVER — inject arbitrary content
<div dangerouslySetInnerHTML={{ __html: cardHtml }} />
```

---

## 10. Security Model

### Attack Surface Matrix

| Vector | v1 Mitigation |
|--------|---------------|
| XSS via text | `textContent` only, no HTML parsing |
| XSS via SVG upload | SVG rejected in v1 |
| XSS via image metadata | Sharp strips EXIF/ICC on processing |
| SSRF via URLs | No arbitrary URL support in v1 |
| IDOR | Server derives userId from JWT, never trusts client |
| File type spoofing | Content sniffing via `file-type` library, not MIME |
| Path traversal | Storage keys generated server-side, not from user input |
| DoS via large payloads | Element limits, content size limits, batch size limits |
| Locked element mutation | Server rejects updates to `locked: true` elements |
| Client-only auth | All routes require `requireAuth()` — JWT verified server-side |

### Payload Limits

| Resource | Limit |
|----------|-------|
| Elements per page | 500 |
| Pages per user | 200 |
| Text content | 5,000 chars |
| Note content | 2,000 chars |
| Image file size | 5 MB |
| Image dimensions | 1920 × 1080 max |
| Strokes per drawing | 100 |
| Points per stroke | 10,000 |
| Batch update size | 50 elements |
| Canvas bounds | ±10,000 |

### Locked Elements

- `locked: true` prevents: move, resize, rotate, delete, content edit
- `locked: true` allows: z-index change, decoration change
- Only page owner can lock/unlock
- Visual indicator: lock icon overlay

---

## 11. Navigation Integration

### SideNav.tsx

```typescript
{ name: 'Journal', href: '/journal', icon: PenTool, description: 'Freehand' },
```

### NavigationBar.tsx

```typescript
{ name: 'Journal', href: '/journal' },
```

---

## 12. Implementation Phases

### Phase 1 — Canvas Foundation (3-4 hours)

- Prisma models: `JournalPage`, `JournalElement` (with `locked` field)
- Migration: `npx prisma migrate dev --name add-journal-models`
- API routes: `/api/journal/pages`, `/api/journal/pages/[pageId]/elements`
- Zod validation schemas
- `JournalPage` SSR page with auth check
- `JournalCanvas` component (pan/zoom, coordinate transforms)
- `JournalPageSelector` (sidebar with page list)
- `JournalToolbar` (tool palette)
- Basic element CRUD via API
- Optimistic local state + debounced persistence
- Locked element support

### Phase 2 — Drawing (2-3 hours)

- `useJournalDrawing` hook for stroke capture
- `JournalDrawingElement` component (SVG path rendering from structured data)
- Pen tool with configurable stroke size (1-8px)
- Eraser tool
- Undo/redo stack
- Content schema: `{ version: 1, strokes: [...] }`

### Phase 3 — Text + Notes (1-2 hours)

- `JournalTextElement` component (plain text rendering)
- `JournalNoteElement` component (sticky note)
- Double-click to edit inline
- Basic formatting: bold, italic, font size
- Resize handles

### Phase 4 — Images (2-3 hours)

- `JournalImageStorage` abstraction
- Upload API with content sniffing (file-type)
- Sharp processing pipeline (resize, WebP, strip metadata)
- `JournalImageElement` component
- Image serving route with auth check

### Phase 5 — Kadence Content Cards (2-3 hours)

- `JournalContentPicker` modal (Goal, Habit, Todo, Focus Session)
- Read-only embedded cards (live data from existing models)
- `JournalGoalElement`, `JournalHabitElement`, `JournalTodoElement`, `JournalFocusElement`
- Cards link to source entity — server fetches and validates

---

## 13. Testing Strategy

### Unit Tests

- Zod schema validation for every content type
- Authorization checks (ownership verification)
- Image processing pipeline (file-type detection, size limits)
- Canvas coordinate transforms
- Locked element rejection

### Integration Tests

- API routes: create/update/delete pages and elements
- Image upload: valid files, invalid files, oversized files
- Batch element updates
- Page deletion cascading
- Locked element mutation rejection

### E2E Tests (Playwright)

- Create page, add text element, verify persistence
- Add drawing, verify strokes render
- Upload image, verify it renders in journal
- Add goal card, verify live data displays
- Pan/zoom behavior
- Tool switching
- Lock/unlock element

---

## 14. Migration Steps

1. Add `JournalPage` and `JournalElement` models to `prisma/schema.prisma`
2. Add `journalPages` relation to `User` model
3. Run `npx prisma migrate dev --name add-journal-models`
4. Create API routes under `app/api/journal/`
5. Create components under `app/journal/components/`
6. Add navigation links to `SideNav.tsx` and `NavigationBar.tsx`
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

*Revised spec. Ready for implementation plan.*
