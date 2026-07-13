# Learning OS — UI Design Reference

A complete guide to the application's vision, theme, and design system for UI improvement work.

---

## 1. The Idea

**Learning OS** is a personal academic operating system. It manages your entire student life — goals, schedules, focus sessions, habits, exams, and social accountability — in one place.

The core metaphor is a **living journal**: not a cold productivity tool, but a warm, personal notebook that grows with you. Every screen should feel like opening your favorite journal — familiar, inviting, and alive.

### What it does

- **Goal tracking**: Set academic goals (courses, exams, projects, habits), break them into sub-goals, track progress
- **Weekly planning**: An adaptive AI planner generates your week based on energy, time, class schedule, and exam dates
- **Focus timer**: A persistent Pomodoro-style timer that follows you across pages
- **Daily streaks**: Track consistency with visual flame metaphors
- **Social accountability**: Collaborate with classmates, submit work, rate each other
- **Analytics**: AI-powered insights on your performance patterns
- **Quests**: Gamified daily and mastery challenges that auto-detect completion

### Who it's for

Students who want structure without bureaucracy. People who think in notebooks, not spreadsheets. Users who value aesthetics as much as functionality.

---

## 2. The Theme: "Living Journal"

This is the signature design language. It is NOT a generic dashboard. It is a physical journal brought to life on screen.

### Core principles

1. **Warm paper, not cold glass** — Every surface has warm amber/brown undertones. Never pure grayscale. Never blue-gray.
2. **Ink, not pixels** — Progress bars fill like ink. Checkmarks strike through like pen. Animations feel hand-drawn.
3. **Ruled pages** — The background has subtle horizontal ruled lines, like a real notebook.
4. **Torn edges** — Paper sections have deckled/torn edges at top and bottom via CSS clip-path.
5. **Margin doodles** — Hand-drawn SVG illustrations appear in the margins (pencil, coffee mug, books).
6. **Wabi-sabi imperfection** — Cards have organic, asymmetric border-radius values. Nothing is perfectly rectangular.
7. **Growth visualization** — A wildflower SVG in the corner grows as you complete tasks. Flames grow with your streaks.

### What it is NOT

- NOT a Material Design dashboard
- NOT a cold SaaS admin panel
- NOT a dark-mode-only developer tool
- NOT a flat, lifeless interface

---

## 3. Color System

### Light Theme — "Clean Warm Paper"

| Role | Hex | Description |
|------|-----|-------------|
| Background | `#f5f0e8` | Warm cream paper |
| Card surfaces | `#fdf9f0` | Slightly lighter cream |
| Primary accent | `#c45a1f` | Burnt orange (the ink color) |
| Secondary | `#ebe4db` | Warm beige |
| Muted | `#e5ded5` | Faded warm gray |
| Muted text | `#716558` | Warm brown-gray |
| Borders | `#d3ccc2` | Soft warm border |
| Primary text | `#251e18` | Deep warm charcoal |
| Destructive | `#dc2626` | Red (only for danger) |

### Dark Theme — "Warm Charcoal"

| Role | Hex | Description |
|------|-----|-------------|
| Background | `#1a1612` | Deep warm charcoal |
| Card surfaces | `#221e1a` | Slightly lighter warm dark |
| Primary accent | `#c4611f` | Slightly brighter burnt orange |
| Secondary | `#2a2521` | Warm dark brown |
| Muted | `#2a2521` | Same as secondary |
| Muted text | `#877e74` | Warm mid-gray |
| Borders | `#383330` | Warm dark border |
| Primary text | `#f0e6d4` | Warm cream text |

### Accent Colors (Theme Customizer)

9 primary options: Default (burnt orange), Ocean (blue), Forest (green), Violet (purple), Sunset (orange), Rose (pink), Teal, Crimson (red), Amber.

8 secondary palettes: Default, Slate, Warm, Cool, Rose, Mint, Lavender, Sand.

### Streak Flame Colors (Wabi-Sabi)

| Level | Outer Flame (Learning) | Inner Core (Check-in) |
|-------|------------------------|----------------------|
| 0 | `#a8a29e` (stone gray) | transparent |
| 1 | `#c38e70` (terracotta) | `#fbbf24` (soft gold) |
| 2 | `#b05b4b` (rust clay) | `#f59e0b` (amber) |
| 3 | `#993f35` (dark crimson) | `#d97706` (bronze) |
| 4 | `#802f27` (iron oxide) | `#b45309` (honey) |

---

## 4. Typography

### Font Stack

| Token | Font | Usage |
|-------|------|-------|
| `--font-sans` | DM Sans | Body text, UI labels, descriptions |
| `--font-mono` | JetBrains Mono | Numbers, stats, timestamps, code |
| `font-family: serif` | Instrument Serif | Headings, editorial titles, section names |

### Typography Patterns

| Pattern | Example | Classes |
|---------|---------|---------|
| Hero date | "Tuesday, July 7" | `font-serif text-3xl md:text-4xl text-foreground` |
| Section title | "Today's Focus" | `font-serif text-base text-foreground/90 italic` |
| Nav link | "Dashboard" | `font-serif text-lg` |
| Large stat | "73%" | `font-serif text-5xl md:text-6xl tabular-mono` |
| Small stat | "2h 30m" | `font-mono text-sm tabular-mono` |
| Body text | Descriptions | `text-sm text-foreground` (DM Sans) |
| Muted label | Timestamps | `text-xs text-muted-foreground/50` |
| Micro label | Day abbreviations | `text-[10px] font-medium uppercase tracking-wider` |

### Key rule

Serif italic = editorial voice. Monospace = data/numbers. Sans-serif = everything else.

---

## 5. Component Patterns

### SectionWrapper (The Card)

Every dashboard section uses this pattern:

```
┌─────────────────────────────────────┐
│ ✦ Section Title (serif italic)      │  ← Header bar with drag handle
│ ─────────────────────────────────── │  ← Rule line (gradient fade)
│                                     │
│  [Content goes here]                │  ← Padding
│                                     │
└─────────────────────────────────────┘
```

- Background: `bg-card` (cream in light, dark brown in dark)
- Border: `border border-border/60`
- Shadow: `0 1px 3px rgba(0,0,0,0.06)`
- Entrance: `animate-fade-in-up` (spring physics, 500ms)
- Hover: `hover-lift` (translateY -1px + shadow increase)
- Staggered: Each section delays by `index * 80ms`

### ParchmentWrapper (The Page)

The immersive notebook page:

```
╔═══════════════════════════════════════╗
║ ▓▓▓ deckled top edge ▓▓▓▓▓▓▓▓▓▓▓▓▓ ║
║ ┃                                     ║  ← Red margin line
║ ┃  ───────────────────────────────    ║  ← Ruled lines (28px apart)
║ ┃  ───────────────────────────────    ║
║ ┃  ───────────────────────────────    ║
║ ┃     [Content]                       ║
║ ┃  ───────────────────────────────    ║
║ ┃  ───────────────────────────────    ║
║ ▓▓▓ deckled bottom edge ▓▓▓▓▓▓▓▓▓▓ ║
╚═══════════════════════════════════════╝
  + paper-grain texture (SVG noise at 3% opacity)
  + margin doodles (hand-drawn SVGs)
  + wildflower bloom (bottom-right, grows with progress)
```

### Button Patterns

| Type | Style | Use |
|------|-------|-----|
| Primary | `bg-primary text-primary-foreground rounded-lg` | Form submits, CTAs |
| Secondary | `hover:bg-secondary/50` | Inline actions |
| Ghost | No background, just hover | Navigation, toggles |
| FAB | `w-14 h-14 bg-primary rounded-full shadow-lg` | Quick Add |
| Danger | `hover:text-red-500 hover:bg-red-500/10` | Delete, stop |
| Touch target | `min-h-[44px] min-w-[44px]` | All interactive |

### Input Patterns

| Type | Style |
|------|-------|
| Standard | `bg-background/50 border border-border/50 rounded-lg focus:ring-2 focus:ring-primary/30` |
| Journal | Transparent bg, dashed bottom border, focus: solid primary + sketch-wiggle filter |

### Card Variants

| Name | Look |
|------|------|
| `section-card` | Clean: bg-card, border, subtle shadow |
| `journal-card-sketch` | Wobbly: organic border-radius (`255px 15px 225px 15px / 15px 225px 15px 255px`) |
| `glass-card` | Frosted: `bg-card/40 backdrop-blur-md` |

---

## 6. Layout System

### Responsive Grid

- **Mobile**: Single column, bottom navigation bar
- **Desktop (md+)**: Top navigation bar, two-column dashboard grid
- **Dashboard grid**: `grid-cols-1 lg:grid-cols-[1fr_320px]` — main content left, sidebar right

### Page Structure

Every page follows:
1. Header: Icon (in `bg-primary/10 rounded-lg`) + Title (serif italic) + Subtitle (mono)
2. Content: `max-w-5xl/6xl mx-auto space-y-6/8`
3. Wrapped in `ParchmentWrapper` (most pages) or plain background (profile, social, leaderboard)

### Navigation

- **Desktop**: Horizontal top bar with 4 links (Dashboard, Focus, Analytics, Settings)
- **Mobile**: Fixed bottom bar with 6 tabs (Home, Week, Focus, Goals, Stats, Settings)
- **In-page**: `LearningOSNav` tab bar (Today, Week, Goals) on dashboard

---

## 7. Animations

### Entrance Animations

| Name | Effect | Duration |
|------|--------|----------|
| `fade-in-up` | Opacity 0→1, translateY 12px→0 | 500ms spring |
| `slide-up` | Opacity 0→1, translateY 20px→0 | 300ms ease-out |
| `scale-in` | Scale 0.95→1 + fade | 300ms |
| `bounce-in` | Scale 0→1.05→0.9→1 | 500ms spring |

### Interactive Animations

| Name | Effect | Duration |
|------|--------|----------|
| `hover-lift` | translateY(-1px) + shadow | 200ms |
| `btn-press` | Scale 0.975 on :active | 80ms |
| `ink-fill` | Progress bar width with spring | 600ms |
| `ink-strike-line` | Strikethrough width 0→100% | 350ms |
| `sketchy-hover` | SVG filter swap (wiggle) | 200ms |

### Continuous Animations

| Name | Effect |
|------|--------|
| `pulse-glow` | Box-shadow pulsing primary glow (2s) |
| `fire-glow` | Text-shadow pulsing ember glow (1.5s) |
| `float` | Vertical hover -10px (3s infinite) |
| `wiggle` | Rotate -3deg to 3deg (1s infinite) |

### Framer Motion

- Page transitions: `y: 20→0, opacity: 0→1` on enter
- List staggering: `staggerChildren: 0.1`
- Modal entrance: `scale: 0.95→1` + fade

### Reduced Motion

All animations disable via `@media (prefers-reduced-motion: reduce)`.

---

## 8. Page-by-Page Guide

### Dashboard (`/`)

**Purpose**: The command center. Everything at a glance.

**Layout** (top to bottom):
1. **DayArc Hero** — SVG semi-circle showing time of day + task completion. Large serif percentage. The visual anchor.
2. **LearningOSNav** — 3-tab editorial nav (Today, Week, Goals)
3. **Today's Focus** — Today's planned blocks from the weekly planner
4. **Daily Streak** — Dual-flame SVG + heatmap + progress
5. **Progress Insights** — Trend data
6. **Explore Grid** — 2×4 quick-link cards to other pages
7. **Active Goals** — Goal badges with streak indicators
8. **DashboardGrid** — 2-column asymmetric grid:
   - Main: Tasks, Schedule, Habits, Prayer, Exams
   - Sidebar (320px): Quote, Check-in, Mood, Quests

**Design opportunities**:
- DayArc could be more prominent/interactive
- Explore grid feels generic — could be more journal-like
- DashboardGrid sidebar could use better visual hierarchy

### Weekly Plan (`/week`)

**Purpose**: See and manage your week. Drag to reorder. Generate with AI.

**Layout**:
1. Week navigation (prev/next)
2. Smart Rescheduler (AI tool for missed blocks)
3. Weekly Planner — 7-column grid with blocks per day
4. Weekly Review — Post-week reflection

**Design opportunities**:
- The 7-column grid is dense on mobile — could use a timeline or scroll view
- Block cards could show more context (cognitive load, reasoning)
- The "How this plan was built" explanation section is new — could be more visual

### Goals (`/goals`)

**Purpose**: Set, track, and manage learning objectives.

**Layout**: Full goal management interface (CRUD, sub-goals, progress tracking).

**Design opportunities**:
- Goal cards could show more visual progress
- The relationship between goals and weekly plans could be clearer

### Focus Timer (`/focus`)

**Purpose**: Deep work sessions. Minimal distractions.

**Layout**: Narrow (max-w-2xl), single focus timer component.

**Design opportunities**:
- Could be more immersive (full-screen mode, ambient sounds)
- Timer visualization could be more engaging than a simple countdown

### Settings (`/settings`)

**Purpose**: All app configuration in one place.

**Layout**: Long scrolling page with grouped sections (15+ sections).

**Design opportunities**:
- Very long page — could use tabs or accordion
- Visual consistency varies between sections
- Theme customizer could be more prominent

### Stats (`/stats`)

**Purpose**: Performance insights and analytics.

**Layout**: AI insights + analytics dashboard.

**Design opportunities**:
- Could use more interactive charts
- Data visualization could be more journal-like (hand-drawn charts?)

### Profile (`/profile`)

**Purpose**: User profile and collaboration history.

**Layout**: Avatar, stats grid, achievement cards.

**Design opportunities**:
- Does NOT use ParchmentWrapper — feels inconsistent with rest of app
- Could show more personal journey visualization

### Social (`/social`)

**Purpose**: Find and connect with other students.

**Layout**: User discovery interface.

**Design opportunities**:
- Does NOT use ParchmentWrapper — feels inconsistent
- Could be more engaging (activity feed, friend stories)

### Leaderboard (`/leaderboard`)

**Purpose**: See top performers.

**Layout**: Top 3 spotlight + full table.

**Design opportunities**:
- Table feels cold/corporate — could be more journal-like
- Could show more context (what they accomplished)

### Plans (`/plans`)

**Purpose**: Import and manage 8-week curricula.

**Layout**: Plan cards grid + import modal.

**Design opportunities**:
- Plan cards are generic — could show curriculum visualization
- Import flow could be more guided

### Collaborations (`/collaborations`)

**Purpose**: Track peer collaboration lifecycle.

**Layout**: Stats summary + active/completed lists.

**Design opportunities**:
- Status badges are clear but could be more visual
- Collaboration cards could show submission quality

### Achievements (`/achievements`)

**Purpose**: Unlock tiers and track milestones.

**Layout**: Progress cards + tier-grouped achievement cards.

**Design opportunities**:
- Tier visualization could be more celebratory
- Unlock animations could be more satisfying

---

## 9. Design Improvement Opportunities

### High Impact

1. **Dashboard Hero (DayArc)**: The most prominent element. Could be more emotional — show the day's journey, not just a percentage. Consider a illustrated arc, not just a line.

2. **Parchment Consistency**: Some pages (Profile, Social, Leaderboard) don't use ParchmentWrapper. Either add it everywhere or create a secondary layout style that still feels journal-like.

3. **Settings Page**: 15+ sections in a long scroll. Needs tabs, accordion, or a sidebar navigation. This is the most cluttered page.

4. **Weekly Planner Mobile**: 7-column grid is unreadable on mobile. Needs a day-by-day swipe view or timeline.

### Medium Impact

5. **Goal Cards**: Could show progress more visually (mini charts, progress rings, not just text).

6. **Quest Cards**: Currently very text-heavy. Could show quest type with icons, progress visualization, auto-detection status.

7. **Achievement Unlock**: No celebration animation when unlocking. Could use confetti, sound, or a journal "stamp" effect.

8. **Empty States**: Currently simple text. Could use hand-drawn illustrations matching the margin doodle style.

### Micro Improvements

9. **Section Headers**: Could show a small icon next to the title (like the page headers do).

10. **Hover States**: `hover-lift` is subtle. Could add more feedback (color shift, scale, border glow).

11. **Loading States**: Currently skeleton pulses. Could use a journal "sketching" animation.

12. **Transitions**: Page transitions are smooth but uniform. Could vary by page type (slide left for navigation, fade for content updates).

---

## 10. Design Tokens Quick Reference

### Spacing

- Page padding: `p-3 md:p-4` (mobile/desktop)
- Section gap: `space-y-6 md:space-y-8`
- Card padding: `p-4` to `p-6`
- Container max-width: `max-w-5xl` (content) / `max-w-6xl` (dashboard)

### Border Radius

- Cards: `rounded-xl` (12px)
- Buttons: `rounded-lg` (8px)
- FAB: `rounded-full`
- Inputs: `rounded-lg`
- Organic: `255px 15px 225px 15px / 15px 225px 15px 255px` (journal-card-sketch)

### Shadows

- Card: `0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)`
- Journal paper: Triple-layer ambient shadow
- Hover lift: Elevated shadow on hover
- FAB: `shadow-lg`

### Z-Index Scale

- Content: default
- Sticky header: `z-40` (mobile), `z-50` (desktop)
- Bottom nav: `z-50`
- FAB: `z-50`
- Modal overlay: `z-50`
- Dragging: `z-50`

### Touch Targets

- Minimum: `min-h-[44px] min-w-[44px]` (WCAG 2.2 AA)
- Small (icon buttons): `touch-target-sm` (32px)

---

*This document is a living reference. Update it as the design evolves.*
