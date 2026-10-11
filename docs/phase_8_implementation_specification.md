# Phase 8 Implementation Specification — Design System Polish, Border-Radius Harmonization & Console Hardening

**Status:** 🔒 LOCKED IMPLEMENTATION SPECIFICATION  
**Parent Baseline:** `3748280` on `main` (Frozen, verified, clean working tree)  
**Assigned Implementer:** MiMo  
**Architect, Design Director & Gatekeeper:** Gemini  
**Active Design Directives:** `impeccable`, `anti-ui-slop`, `emil-design-eng`, `high-end-visual-design`, `design-taste-frontend`  

---

## 1. Mission & Architectural Directive

Phase 8 executes an uncompromising design-system polish, UI consistency audit, and error-hardening release across Kadence.

Following the successful completion of Phases 1–7, visual review and real-device testing uncovered 10 specific UI/UX friction points, visual contrast bugs, layout anomalies, and console warnings:
1. **Broken Today Grid Layout:** Uneven card heights and rigid 7/5 column spans leaving gaping holes, awkward 2-column voids, and dangling half-screen blocks.
2. **Duplicate Calendar Icon ("AI Slop"):** Dual `<Calendar>` icons rendered within the same viewport on the Weekly Plan view.
3. **Broken Focus Dropdown Contrast:** Dropdown options rendering white/cream text on unstyled backgrounds in dark mode (0:1 contrast failure).
4. **Oversized Journal Pen Color Swatches:** 55px ballooning color circles bursting out of the journal toolbar because 44px touch targets were coupled directly to visual background swatches.
5. **Overflowing Sticky Note Color Bar:** 44px minimum sizing forced onto sticky note swatches, overflowing the sticky note container and clipping controls.
6. **Invisible Push Notification Switch:** Settings switch track and thumb blending 100% invisibly into parent card backgrounds in dark mode.
7. **Mobile "Edit Layout" Occlusion:** Floating layout button occluded and trapped directly behind the mobile bottom dock.
8. **Chaotic Border-Radius & Distorted Progress Ring:** Random collision of 14px rounded squares, circular pills, and distorted `% 0` sideways ring labels.
9. **Journal Note Color 400 Validation Error:** Sticky note `"rose"` color swatch rejected with HTTP 400 Bad Request by the backend Zod schema.
10. **Recharts Console Warnings:** Negative dimension `-1` console warnings flooding the browser console from unconstrained responsive chart containers.

Phase 8 systematically resolves all 10 defects, standardizes radii across the entire component library, decouples touch targets from visual aesthetics per Emil Kowalski's design engineering philosophy, and eliminates console noise.

---

## 2. Non-Negotiable Prohibitions (Hard Rejection on Any Breach)

1. **NO Schema Alterations:** `prisma/schema.prisma` is locked. Zero database migrations, model modifications, or schema edits.
2. **NO Modifications to Collaborations:** The `Collaborations` subsystem (`app/collaborations/**`, `app/api/collaborations/**`, `lib/services/collaborations.ts`) is completely locked and untouched.
3. **NO Query Contract Regressions:** Endpoints `/api/focus-sessions`, `/api/todos`, and `/api/weekly-reflections` established in previous phases remain untouched.
4. **NO Focus Timer Engine Modifications:** `hooks/useFocusTimer.tsx` and `lib/focus-timer/*` remain locked.
5. **NO Journal Canvas Stroke Math Modifications:** `app/journal/lib/stroke-math.ts`, `JournalCanvas.tsx`, and `useJournalDrawing.ts` remain locked.
6. **NO Breaking of Section DOM IDs:** The section IDs in `DashboardCanvas.tsx` (`todays-focus`, `todo`, `schedule`, `habits`, `mood-checkin`, `smart-suggestions`, `daily-streak`, `prayer`, `exams`) MUST remain completely unchanged. Playwright E2E tests and `ReorderProvider` rely on `data-section-id="todays-focus"`, `data-section-id="todo"`, etc.
7. **NO Auth / Middleware Modifications:** `lib/auth.ts`, `proxy.ts`, and session handling remain locked.
8. **NO Baseline Test Regressions:** All 282 existing Vitest tests and all 40 Playwright E2E tests must pass without regressions.

---

## 3. Authorized Touch Matrix

| Target File | Action | Purpose & Scope |
|---|---|---|
| `components/SectionWrapper.tsx` | **Modify** | Standardize grid spans to balanced 12-column system: Hero cards `col-span-12` (full row), Compact cards `col-span-6` (50% row). Zero dangling gaps. |
| `components/ReorderProvider.tsx` | **Modify** | Update `DEFAULT_ORDER` so compact cards naturally pair in 6+6 complementary pairs. |
| `components/DashboardCanvas.tsx` | **Modify** | Elevate "Edit Layout" button on mobile viewports (`bottom-24 md:bottom-6`) so it is never occluded by the mobile `BottomDock`. |
| `components/JournalPageHeader.tsx` | **Modify** | Fix `ProgressRing` center percentage label: eliminate rotated flex container hacks (`rotate-90` / `-rotate-90`), rendering clean centered `{percentage}%`. |
| `components/QuickAddFloatingBar.tsx` | **Modify** | Standardize mobile FAB and speed dial action buttons to `rounded-full` circular controls matching mobile design systems. |
| `components/planner/WeeklyPlanner.tsx` | **Modify** | Remove duplicate Lucide `<Calendar>` icon from `<h2>Weekly Plan</h2>` heading, keeping the clean calendar icon inside the empty state card. |
| `components/FocusTimer.tsx` | **Modify** | Add `journal-select bg-card text-card-foreground` classes to the focus goal `<select>` dropdown. |
| `app/globals.css` | **Modify** | Style `select.journal-input option` and `.journal-select option` with explicit background and text colors; update `.fab-btn` to `rounded-full` (`border-radius: 9999px`); add dark-mode contrast borders to switch tracks. |
| `app/journal/components/JournalToolbar.tsx` | **Modify** | Decouple 44px tap target from visual color swatch. Outer button provides touch padding; inner `w-5 h-5` span renders the pristine color circle. |
| `app/journal/components/elements/JournalNoteElement.tsx` | **Modify** | Decouple touch targets from note color swatches and attachment buttons (`w-6 h-6` buttons with `w-4 h-4` dots) so the toolbar fits comfortably within sticky notes without overflowing. |
| `app/settings/page.tsx` | **Modify** | Add explicit border `border border-border/80` and visible off-track background `bg-muted-foreground/25 dark:bg-muted-foreground/30` with contrasting thumb `bg-background dark:bg-foreground` to Push Notifications switch. |
| `lib/validations/journal.ts` | **Modify** | Add `"rose"` to `NoteContentSchema` enum `["wheat", "cream", "blush", "rose", "sky", "sage", "orange", "lavender"]`. |
| `components/AnalyticsDashboard.tsx` | **Modify** | Add `minWidth={0} minHeight={250}` to all `<ResponsiveContainer>` wrappers to eliminate Recharts negative dimension console warnings. |
| `tests/unit/phase-8-design-polish.test.ts` | **NEW** | Unit test suite covering grid span contracts, journal note validation for `"rose"`, and decoupled touch target geometry. |

---

## 4. Architectural Invariants & Behavioral Contracts

### 4.1 Today Grid Layout Balance & Gap Elimination (`SectionWrapper.tsx`, `ReorderProvider.tsx`)

1. **The Grid Math Invariant:**
   - In a 12-column desktop grid (`lg:grid-cols-12`):
     - **HERO sections** (`todays-focus`, `todo`, `schedule`): Full-width command center sections.
       `col-span-1 md:col-span-2 lg:col-span-12 xl:col-span-12`
     - **COMPACT sections** (`mood-checkin`, `daily-streak`, `habits`, `smart-suggestions`, `prayer`, `exams`): Half-width balanced widgets.
       `col-span-1 md:col-span-1 lg:col-span-6 xl:col-span-6`
   - In tablet (`md:grid-cols-2`):
     - HERO sections span `md:col-span-2` (full row).
     - COMPACT sections span `md:col-span-1` (half row). Exactly two compact cards fill one row (`1 + 1 = 2`).
   - In mobile (`< md`):
     - All sections span `col-span-1` (full width).
   - **Zero Gap Guarantee:** With this 12 / 6 token geometry, it is mathematically impossible for a row to have a dangling 2-column or 5-column hole. Every row is either a full-width hero (12) or two balanced half-width cards (6 + 6 = 12).
2. **Default Order Pairing (`ReorderProvider.tsx`):**
   ```typescript
   export const DEFAULT_ORDER = [
       'todays-focus',
       'daily-streak', 'mood-checkin',
       'todo',
       'habits', 'smart-suggestions',
       'schedule',
       'prayer', 'exams',
       'quote', 'checkin', 'mood', 'progress-insights'
   ]
   ```
   - Row 1: `Today's Focus` (Hero, 12 cols)
   - Row 2: `Daily Streak` (6 cols) + `How are you feeling?` (6 cols)
   - Row 3: `Tasks & Intentions` (Hero, 12 cols)
   - Row 4: `Habits` (6 cols) + `Insights` (6 cols)
   - Row 5: `Schedule` (Hero, 12 cols)
   - Row 6: `Prayer Times` (6 cols) + `Upcoming Exams` (6 cols)

### 4.2 Anti-Slop: Elimination of Duplicate Calendar Icon (`WeeklyPlanner.tsx`)

1. In `components/planner/WeeklyPlanner.tsx`:
   - Line 581: Remove `<span className="text-3xl"><Calendar size={24} /></span>` from `h2.type-headline`.
   - Resulting heading: `<h2 className="type-headline">Weekly Plan</h2>`.
   - Empty state card (line 797): Retain single, centered Lucide `<Calendar size={48} className="text-muted-foreground/40 mb-3" />`.
   - Viewport contains exactly ONE calendar icon. Zero duplication.

### 4.3 Focus Goal Dropdown High-Contrast & Option Styles (`FocusTimer.tsx`, `globals.css`)

1. In `components/FocusTimer.tsx:624`:
   - Update `<select>` class list to include `journal-select bg-card text-foreground border border-border/60 rounded-lg px-3 py-2`.
2. In `app/globals.css`:
   - Add explicit option styling:
     ```css
     select.journal-input option,
     .journal-select option,
     .journal-input option {
       background-color: hsl(var(--card));
       color: hsl(var(--card-foreground));
       padding: 8px 12px;
     }
     ```
   - Guarantees ≥ 7:1 contrast on both Windows and macOS/Chromium native dropdown popups in both light and dark themes.

### 4.4 Journal Pen Color Swatches — Touch Target Decoupling (`JournalToolbar.tsx`)

1. Per Emil Kowalski's design engineering principle: **Never couple touch target sizing directly to the visual color dot.**
2. In `app/journal/components/JournalToolbar.tsx:216-230`:
   ```tsx
   <button
     key={ink.id}
     type="button"
     data-testid={`pen-color-${ink.id}`}
     data-color={ink.color}
     onClick={() => onPenColorChange(ink.color)}
     className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-muted/40 transition-colors cursor-pointer"
     title={ink.label}
     aria-label={`Select color ${ink.label}`}
     aria-pressed={penColor === ink.color}
   >
     <span
       className={`w-5 h-5 rounded-full transition-transform ${
         penColor === ink.color
           ? 'ring-2 ring-primary ring-offset-2 ring-offset-background scale-110 shadow-xs'
           : 'opacity-85 hover:opacity-100 hover:scale-105'
       }`}
       style={{ backgroundColor: ink.color }}
     />
   </button>
   ```
3. Swatches remain clean, elegant 20px circles. The active ring stays within the toolbar bounds. Zero clipping or ballooning.

### 4.5 Sticky Note Color & Attachment Bar Fit & Proportion (`JournalNoteElement.tsx`)

1. In `app/journal/components/elements/JournalNoteElement.tsx:250-271`:
   - Replace `min-w-[44px] min-h-[44px]` with a compact, decoupled structure:
   ```tsx
   <button
     key={colorKey}
     type="button"
     onClick={() => handleColorChange(colorKey)}
     className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors cursor-pointer"
     title={colorKey}
     aria-label={`Set color ${colorKey}`}
     aria-pressed={content.color === colorKey}
     data-no-drag
   >
     <span
       className={`w-3.5 h-3.5 rounded-full border transition-transform ${
         content.color === colorKey ? 'scale-110 border-white shadow-xs' : 'border-black/20 hover:scale-105'
       }`}
       style={{ backgroundColor: NOTE_COLOR_STYLES[colorKey].bg }}
     />
   </button>
   ```
2. Attachment buttons (`none`, `washi`, `pin`) updated to `w-6 h-6 flex items-center justify-center rounded-full text-xs`.
3. Total toolbar width drops from 270px+ to ~140px, fitting comfortably inside standard sticky note cards with zero clipping.

### 4.6 Dark-Mode Settings Push Notification Switch Visibility (`settings/page.tsx`)

1. In `app/settings/page.tsx:431`:
   ```tsx
   <button
     type="button"
     role="switch"
     aria-checked={notificationsEnabled}
     aria-label="Enable push notifications"
     onClick={() => setNotificationsEnabled(!notificationsEnabled)}
     className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border border-border/80 transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
       notificationsEnabled ? 'bg-primary border-primary' : 'bg-muted-foreground/25 dark:bg-zinc-800'
     }`}
   >
     <span
       className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background dark:bg-foreground shadow-sm ring-0 transition duration-200 ease-in-out mt-[1px] ml-[1px] ${
         notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
       }`}
     />
   </button>
   ```
2. Switch is crisply visible and clearly discernible as an unselected toggle in dark mode (contrast ratio ≥ 4.5:1 against card surface).

### 4.7 Mobile "Edit Layout" Button Clearance Over Bottom Dock (`DashboardCanvas.tsx`)

1. In `components/DashboardCanvas.tsx:150-160`:
   ```tsx
   <button
     onClick={() => enterEditMode()}
     className="fixed bottom-24 right-4 md:bottom-6 md:right-8 z-50 flex items-center gap-1.5 px-3 py-2 text-sm bg-muted text-muted-foreground rounded-lg hover:bg-muted/80 transition-colors shadow-fab border border-border min-h-[44px] group"
     aria-label="Enter edit mode to reorder, customize, or hide dashboard sections"
     title="Edit layout: reorder sections, customize appearance, or hide them"
     data-onboarding="edit-mode"
   >
     <Move size={14} className="group-hover:text-primary transition-colors" />
     <span>Edit Layout</span>
   </button>
   ```
2. On mobile (`< md`), `bottom-24` (96px) places the button completely above the mobile `BottomDock` (`bottom: calc(var(--sp-4) + ...)` with ~56px height). 100% visible, fully clickable, zero overlap.
3. On desktop (`≥ md`), `md:bottom-6 md:right-8` preserves the established desktop placement.

### 4.8 Border-Radius Standardization & Progress Ring Polish (`globals.css`, `QuickAddFloatingBar.tsx`, `JournalPageHeader.tsx`)

1. **Systemic Radius Tokens:**
   - Cards / Containers / Section Wrappers: `rounded-xl` (12px–16px).
   - Controls / Buttons / Inputs: `rounded-lg` (8px).
   - Badges / Pills / Color Swatches / FAB / Bottom Dock: `rounded-full` (9999px).
2. **FAB Standardization:**
   - In `app/globals.css:2139`: Change `.fab-btn` from `border-radius: 14px` to `border-radius: 9999px` (`rounded-full`).
   - Change `.fab-speed-item-btn` from `border-radius: 12px` to `border-radius: 9999px` (`rounded-full`).
   - Floating action buttons become standard circular floating controls.
3. **Progress Ring Percentage Typography (`JournalPageHeader.tsx:222-235`):**
   - Eliminate `rotate-90` / `-rotate-90` hacks that caused `%` and numbers to render horizontally sideways.
   - Render clean centered percentage:
   ```tsx
   <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
     <span className="font-display text-lg font-light leading-none text-foreground tracking-tight">
       {loading ? '—' : `${percentage}%`}
     </span>
   </div>
   ```

### 4.9 Sticky Note Color Zod Validation Hardening (`validations/journal.ts`)

1. In `lib/validations/journal.ts:43`:
   ```typescript
   const NoteContentSchema = z.object({
     type: z.literal("note"),
     text: z.string().max(2000),
     color: z.enum(["wheat", "cream", "blush", "rose", "sky", "sage", "orange", "lavender"]).default("wheat"),
     fontSize: z.number().min(12).max(32).default(14),
   })
   ```
2. Both `"rose"` and legacy `"blush"` pass validation. HTTP 400 Bad Request error completely eliminated.

### 4.10 Recharts Zero-Console-Warning Container Sizing (`AnalyticsDashboard.tsx`)

1. In `components/AnalyticsDashboard.tsx`:
   - All 4 `<ResponsiveContainer>` declarations (lines 304, 328, 367, 398) must explicitly provide:
     `width="100%" height="100%" minWidth={0} minHeight={250}`
2. Eliminates Recharts `-1px` initial mount measurement warnings from browser console.

---

## 5. Verification & Quality Gates (The 6 Release Gates)

Implementation cannot be merged or released without passing all 6 gates sequentially:

1. **Gate 1: Schema Integrity**
   `npx prisma validate` — must exit 0, schema completely untouched.
2. **Gate 2: Type Safety**
   `npm run typecheck` or `npx tsc --noEmit` — 0 errors.
3. **Gate 3: Code Standards**
   `npm run lint` — 0 warnings, 0 errors.
4. **Gate 4: Unit Test Suite**
   `npm run test` — All 282 baseline tests + new Phase 8 unit tests must pass.
5. **Gate 5: E2E Playwright Suite**
   `npx playwright test` — All 40 E2E tests must pass (including all viewports in `today-layout.spec.ts`).
6. **Gate 6: Production Build**
   `npm run build` — Clean production build with all routes compiled and zero errors.
