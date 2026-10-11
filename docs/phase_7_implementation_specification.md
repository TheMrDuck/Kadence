# Phase 7 Implementation Specification — Today Unification & Design System Polish

**Status:** 🔒 LOCKED IMPLEMENTATION SPECIFICATION  
**Parent Baseline:** `9fd5ccf` on `main` (Frozen, verified, clean working tree)  
**Assigned Implementer:** MiMo  
**Architect & Reviewer:** Gemini  

---

## 1. Mission & Architectural Directive

Phase 7 resolves user-reported design friction, contrast failures, keybinding inconsistencies, and the functional disconnect on the primary **Today** view (`/` and `/today`).

While Phases 1–6 successfully unified the data and API layer (`Goal <-> Todo <-> DailyBlock <-> FocusSession <-> Habit <-> Journal`), the user interface on `/today` still reflected a fragmented dashboard of disconnected widgets with severe visual contrast issues.

Phase 7 executes two tightly coupled pillars:
1. **Design System & Contrast Hardening (7A):** Fix contrast failures in toasts and dark-mode text, align keyboard shortcut badges and labels across navigation and onboarding, replace ambiguous cycling theme icons with accessible Sun/Moon controls, resolve raw text string rendering in `EmptyState`, and eliminate server-skewed greetings.
2. **Today Command Center Unification (7B):** Disambiguate and connect Today's sections. Resolve the collision between the scheduled focus allocations and actionable todos, make empty states proactive and actionable with direct links into the Focus Desk, and establish a clear visual hierarchy for daily execution without breaking section DOM contracts or grid reordering.

---

## 2. Non-Negotiable Prohibitions (Hard Rejection on Any Breach)

1. **NO Schema Alterations:** `prisma/schema.prisma` is locked. Zero database migrations, model modifications, or schema edits.
2. **NO Modifications to Collaborations:** The `Collaborations` subsystem (`app/collaborations/**`, `app/api/collaborations/**`, `lib/services/collaborations.ts`) is completely locked and untouched.
3. **NO Query Contract Regressions:** Endpoints `/api/focus-sessions`, `/api/todos`, and `/api/weekly-reflections` established in Phases 5 and 6 remain untouched.
4. **NO Focus Timer Engine Modifications:** `hooks/useFocusTimer.tsx` and `lib/focus-timer/*` remain locked.
5. **NO Journal Canvas or Drawing Modifications:** `app/journal/lib/stroke-math.ts`, `JournalCanvas.tsx`, and `useJournalDrawing.ts` remain locked.
6. **NO Breaking of Section DOM IDs:** The section IDs in `DashboardCanvas.tsx` (`todays-focus`, `todo`, `schedule`, `habits`, `mood-checkin`, `smart-suggestions`, `daily-streak`, `prayer`, `exams`) must remain identical. E2E tests and `ReorderProvider` rely on `data-section-id="todays-focus"` and `data-section-id="todo"`.
7. **NO Auth / Middleware Modifications:** `lib/auth.ts`, `proxy.ts`, and session handling remain locked.
8. **NO Baseline Test Regressions:** All 272 existing Vitest tests and all 40 Playwright E2E tests must pass without regressions.

---

## 3. Authorized Touch Matrix

| Target File | Action | Purpose & Scope |
|---|---|---|
| `components/FirstRunToast.tsx` | **Modify** | Fix text contrast in dark mode (readable against papyrus/toast surface); align keybinding labels to match actual system bindings. |
| `app/globals.css` | **Modify** | Ensure toast container in `.dark` provides sufficient contrast; ensure `text-muted-foreground` on dark surfaces satisfies WCAG AA (≥ 4.5:1). |
| `components/SideNav.tsx` | **Modify** | Remove responsive `md:text-sm` from `Alt K` so both `Alt K` and `Shift ?` keybind badges use identical `text-[10px]` / `text-xs` typography; improve contrast of footer items in dark mode. |
| `components/ThemeToggle.tsx` | **Modify** | Redesign theme toggle with clear Sun ☀️ / Moon 🌙 iconography, clear accessible title/aria-label, and predictable interaction. |
| `components/EmptyState.tsx` | **Modify** | Support string icon keys (`calendar`, `inbox`, `clock`, `list`, `check`, etc.) by rendering proper Lucide SVG icon components instead of raw text strings. |
| `components/JournalPageHeader.tsx` | **Modify** | Calculate greeting client-side using user's local browser hour; eliminate "14:36 Good morning" server-UTC time drift. |
| `app/page.tsx` & `app/today/page.tsx` | **Modify** | Remove server-baked greeting fallback calculation that introduces timezone desynchronization. |
| `components/DashboardCanvas.tsx` | **Modify** | Disambiguate section titles: rename `todays-focus` header from `"Today's Tasks"` to `"Today's Focus"` / `"Focus Blocks"`; rename `todo` header to `"Tasks & Intentions"`. Maintain all section IDs. |
| `components/planner/TodaysFocus.tsx` | **Modify** | Modernize empty state: replace passive "Go to Week" dead-end with an actionable empty state that provides direct entry to start an unscheduled focus session or plan the week, rendering a real Lucide `Calendar` icon. |
| `components/SortableTodoItem.tsx` | **Modify** | Improve visibility and hover affordance of the Focus Timer icon button (`<Timer />`) with explicit tooltip/aria-label and clear interactive state. |
| `components/planner/RescheduleSuggestions.tsx` | **Modify** | Fix dark-mode contrast for the empty state text; ensure font size and opacity meet WCAG standards. |
| `tests/unit/today-unification-theme.test.ts` | **NEW** | Unit test suite verifying EmptyState icon resolution, theme toggle states, greeting calculation, and section contracts. |

---

## 4. Architectural Invariants & Behavioral Contracts

### Pillar 7A: Design System, Contrast & Accessibility Hardening

#### 4.1 Toast Contrast & Shortcut Alignment (`FirstRunToast.tsx` & `globals.css`)
1. **WCAG AA Contrast Invariant:**
   - In `app/globals.css`, `[data-sonner-toaster] [data-sonner-toast]` uses `--toast-bg: hsl(var(--note-wheat))` (light papyrus `#fdf6e2`).
   - In `components/FirstRunToast.tsx`, the content MUST NOT use `text-foreground` or `text-muted-foreground` if those tokens resolve to white/cream in `.dark`.
   - Instead, toast contents rendered inside papyrus notes must use explicit ink tokens:
     - Title: `text-amber-950 font-semibold dark:text-amber-950`
     - Body: `text-amber-900/80 text-xs dark:text-amber-900/80`
     - Keyboard badges: `bg-amber-200/60 text-amber-950 border-amber-300/80 font-mono text-[10px]`
   - Alternatively, `.dark [data-sonner-toaster] [data-sonner-toast]` must adopt a dark journal slate surface (`bg-[#231f1c]` with high-contrast text `#f5ede4`).
2. **Keybinding Text Consistency:**
   - `FirstRunToast.tsx` must display:
     `Press <kbd>Shift + ?</kbd> for shortcuts, or <kbd>Alt + K</kbd> to search.`
   - This strictly aligns with the sidebar hints and global keybindings.

#### 4.2 Sidebar Typography & Footer Polish (`SideNav.tsx`)
1. **Badge Size Uniformity:**
   - Both the Search badge (`Alt K`) and the Shortcuts badge (`Shift ?`) must use the exact same classes:
     `px-1.5 py-0.5 rounded border border-border/60 text-[10px] font-mono text-muted-foreground/80`
   - Remove `md:text-sm` from the Search badge.
2. **Footer Contrast:**
   - In the dark theme, ensure `Search`, `Shortcuts`, `Legal`, `Privacy`, `Terms`, and `Appearance` have at least 4.5:1 contrast against the sidebar background.
   - Text color must be `text-muted-foreground hover:text-foreground transition-colors`.

#### 4.3 Theme Toggle Redesign (`ThemeToggle.tsx`)
1. **Iconography & Clarity:**
   - Do NOT display ambiguous raw SVGs (like the circle `O` or an unlabelled monitor).
   - Use Lucide icons:
     - Light mode: `<Sun size={15} className="text-amber-500" />`
     - Dark mode: `<Moon size={15} className="text-amber-200" />`
     - System mode (if supported): `<Laptop size={15} className="text-muted-foreground" />`
   - Toggle behavior:
     - Primary mode: Toggle between `light` and `dark` directly on click.
     - Accessible tooltip/title: `Switch to dark theme` (when in light) / `Switch to light theme` (when in dark).
     - Add `aria-label` describing the active mode and the click action.

#### 4.4 `EmptyState.tsx` String Icon Resolver
1. **Never Render Raw Text as Icon:**
   - When `typeof icon === 'string'`, `EmptyState` must resolve the key to a Lucide icon component:
     - `'calendar'` -> `<Calendar size={32} className="text-primary/60" />`
     - `'inbox'` -> `<Inbox size={32} className="text-muted-foreground/50" />`
     - `'check'` -> `<CheckCircle2 size={32} className="text-emerald-500/60" />`
     - `'clock'` -> `<Clock size={32} className="text-amber-500/60" />`
     - `'target'` -> `<Target size={32} className="text-primary/60" />`
     - Fallback: `<Inbox size={32} className="text-muted-foreground/40" />`
   - It is strictly forbidden to render `{icon}` directly into a `<div className="text-5xl">` when `icon` is a string.

#### 4.5 Local Timezone-Aware Greeting (`JournalPageHeader.tsx` & `app/page.tsx`)
1. **Client-Side Hour Evaluation:**
   - `JournalPageHeader` must determine the greeting based on the client browser's local time:
     ```ts
     const localHour = new Date().getHours()
     const greeting =
         localHour < 5  ? 'Good night' :
         localHour < 12 ? 'Good morning' :
         localHour < 17 ? 'Good afternoon' :
                          'Good evening'
     ```
   - Do not allow server-baked UTC hours to override the client greeting.
   - When the user is at 14:36 local time, the greeting must be `"Good afternoon"`.

---

### Pillar 7B: Today Page Unification & Relational Flow

#### 4.6 Disambiguate Dashboard Section Headers (`DashboardCanvas.tsx`)
1. **Title Disambiguation:**
   - Section `todays-focus` header must be:
     `title="Today's Focus"` (with subtitle or badge: `"Weekly Plan Allocations"`).
   - Section `todo` header must be:
     `title="Tasks & Intentions"` (with subtitle: `"Action Items"`).
   - Section `schedule` header remains:
     `title="Schedule"` (with subtitle: `"Timetable"`).
2. **ID Preservation Contract:**
   - Section IDs must remain:
     - `'todays-focus'`
     - `'todo'`
     - `'schedule'`
     - `'habits'`
     - `'mood-checkin'`
     - `'smart-suggestions'`
     - `'daily-streak'`
   - This ensures zero breakage for `useOrder()`, localStorage persisted layouts, and Playwright selectors.

#### 4.7 Actionable Today's Focus Empty State (`TodaysFocus.tsx`)
1. **No Dead-End Empty States:**
   - When `blocks.length === 0`:
     - Render `EmptyState` with `icon="calendar"`, which now resolves to a real Lucide `Calendar` icon.
     - Title: `"No Scheduled Focus Blocks Today"`
     - Description: `"Schedule blocks from your weekly plan, or start an open focus session on any task."`
     - Provide dual actionable buttons:
       1. Primary: `"Start Focus Session"` (navigates to `/focus`)
       2. Secondary / Outline: `"Open Weekly Plan"` (navigates to `/week`)

#### 4.8 Task Focus Affordance (`SortableTodoItem.tsx`)
1. **Focus Button Clarity:**
   - The timer button linking to `/focus?todoId=...` must have:
     - Clear hover highlight: `hover:bg-primary/10 hover:text-primary`
     - Title: `"Start focus session on this task"`
     - Visible label or tooltip on focus/hover so users realize tasks directly launch into the Focus Desk.

#### 4.9 Insights Contrast & Formatting (`RescheduleSuggestions.tsx`)
1. **Readable Empty State:**
   - Empty state text must use `text-xs text-muted-foreground/80 font-ui` (avoiding excessive opacity reduction like `/60` in dark mode).
   - When no suggestions exist, display:
     `"Your schedule is balanced. Ready to focus on today's priorities."` with WCAG AA compliant contrast.

---

## 5. Required Acceptance Test Matrix

### 5.1 New Vitest Unit Tests (`tests/unit/today-unification-theme.test.ts`)
Must cover:
1. `EmptyState`: string icon keys (`'calendar'`, `'inbox'`, `'clock'`) resolve to SVG elements and do not render raw string text.
2. `Greeting`: local hours correctly map:
   - 04:00 -> "Good night"
   - 09:00 -> "Good morning"
   - 14:36 -> "Good afternoon"
   - 19:00 -> "Good evening"
3. `SideNav`: keybind badges have matching font classes (`text-[10px]` or `text-xs`).
4. `DashboardCanvas`: section IDs match the canonical list (`todays-focus`, `todo`, `schedule`, `habits`, etc.).

### 5.2 Verification Gates
| Gate | Command | Passing Criteria |
|---|---|---|
| **1. Prisma** | `npx prisma validate` | Exit `0`, schema untouched |
| **2. TypeScript** | `npx tsc --noEmit` | Exit `0`, zero compiler errors |
| **3. ESLint** | `npm run lint` | Exit `0`, zero warnings or errors |
| **4. Vitest** | `npx vitest run --no-file-parallelism` | **≥ 280 passed** (272 baseline + new Phase 7 tests) |
| **5. Playwright** | `npx playwright test` | **40/40 passed** (zero regressions across all viewports) |
| **6. Production Build** | `npm run build` | Exit `0`, 93 routes compiled cleanly |

---

## 6. Execution Instructions for Implementer (MiMo)

1. Create and checkout feature branch:
   ```bash
   git checkout -b phase-7-today-unification
   ```
2. Implement Pillar 7A (Toast contrast, SideNav keybinds, ThemeToggle Lucide icons, EmptyState icon resolver, Greeting client-side calculation).
3. Implement Pillar 7B (Dashboard section title disambiguation, TodaysFocus actionable empty state, TodoItem focus affordance, RescheduleSuggestions contrast).
4. Add unit test suite `tests/unit/today-unification-theme.test.ts`.
5. Run all 6 gates locally and confirm GREEN.
6. Commit changes on `phase-7-today-unification` and present evidence report for Gemini review.
7. **STOP for Gemini architectural review.** Do NOT merge to `main`.
