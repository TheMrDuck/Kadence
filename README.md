# Kadence: The Living Journal

> **A personal productivity operating system crafted as an evolving, analog-inspired living notebook.**  
> Plan, focus, reflect, and grow—one page at a time.

[![Version](https://img.shields.io/badge/version-1.22.0-C99B4C.svg)](https://github.com/TheMrDuck/Learning-OS/releases/tag/v1.22.0)
[![Next.js](https://img.shields.io/badge/Next.js-16.1.6-black.svg)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue.svg)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.22.0-2D3748.svg)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v3-38B2AC.svg)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

**Live Application:** [kadence-app.vercel.app](https://kadence-app.vercel.app)

---

## Table of Contents

- [Overview & Philosophy](#overview--philosophy)
- [Brand Identity: The Cadence Arc](#brand-identity-the-cadence-arc)
- [Key Features](#key-features)
  - [1. Today & Journal Canvas](#1-today--journal-canvas)
  - [2. Universal Focus Timer & Living Loop](#2-universal-focus-timer--living-loop)
  - [3. Adaptive Weekly Planner & Spread](#3-adaptive-weekly-planner--spread)
  - [4. Chapters & Goal Management](#4-chapters--goal-management)
  - [5. Habits & Cognitive Load](#5-habits--cognitive-load)
  - [6. Freehand Daily Journal](#6-freehand-daily-journal)
  - [7. Relational Analytics & Mood Trajectory](#7-relational-analytics--mood-trajectory)
  - [8. Academic Tracking & Curricula](#8-academic-tracking--curricula)
  - [9. Prayer Times Integration](#9-prayer-times-integration)
  - [10. Command Palette & Shortcuts](#10-command-palette--shortcuts)
  - [11. Offline-First PWA Architecture](#11-offline-first-pwa-architecture)
- [Design System & Visual Language](#design-system--visual-language)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Database Setup](#database-setup)
  - [Environment Variables](#environment-variables)
- [Testing & Quality Assurance](#testing--quality-assurance)
- [Deployment](#deployment)
- [License & Attributions](#license--attributions)

---

## Overview & Philosophy

Most productivity tools feel like sterile administrative spreadsheets. **Kadence** is designed around the metaphor of a **Living Journal**—an archival, botanical field notebook that breathes with your daily rhythm.

- **Tactile Paper Surfaces:** Paper stacking elevations, hand-drawn margin doodles, wax seals, washi tape cues, and warm parchment textures.
- **Strict 5-Color Semantic Palette:** No arbitrary rainbow badges. Every color has a single, non-negotiable semantic responsibility.
- **The Living Loop:** Focus sessions don't vanish into a void—their reflection notes, active goals, and timestamps dynamically weave into today's journal canvas, weekly reflections, and long-term analytics.

---

## Brand Identity: The Cadence Arc

Kadence features a custom vector logo system—**The Cadence Arc**—symbolizing daily celestial rhythm and calligraphic reflection:
- **Solar Day Arc Trace:** Dynamic dashed celestial curve reflecting temporal progression.
- **Metronomic Gold Rhythm:** Calibrated sweep (`#E2B159` → `#C48B2C`) capturing momentum.
- **Architectural Quill Spine:** Stylized calligraphic `K` monogram in archival ink (`#241E19`) with a terracotta nib junction (`#D96332` → `#B84218`).
- **Solar Pearl:** Golden apex jewel anchoring time and focus.
- **Adaptive Contrast:** Automatically transitions between warm parchment paper (`#FAF6EE`) in light mode and deep leather ink (`#221B16`) in dark mode.

Brand assets and interactive design proofs live in [`public/logos/`](./public/logos/) and [`components/KadenceLogo.tsx`](./components/KadenceLogo.tsx).

---

## Key Features

### 1. Today & Journal Canvas (`/` & `/today`)
- **Solar Day Arc:** Visualizes daylight progression, scheduled events, prayer times, and focus blocks along an orbital curve.
- **Margin Rail:** Right-side tactile drawer providing instant access to quick notes, daily mood, and streak indicators.
- **Wildflower Blooms:** Organic micro-reward animations that blossom when habits and tasks are completed.
- **Reorderable Sections:** Drag and customize daily modules (Schedule, Habits, Tasks, Reflections, Curricula).

### 2. Universal Focus Timer & Living Loop (`/focus`)
- **Cross-Tab Synchronization:** Global timer powered by BroadcastChannel and Web Workers; remains synchronized across all browser tabs without drift.
- **Integrated Ambient Soundscapes:** Built-in generative audio synthesis (White Noise, Pink Noise, Brown Noise, Rain, Campfire, Waves, Forest) with independent volume controls.
- **Post-Session Reflection:** Prompts for immediate reflective takeaways upon session completion, linking notes directly to the day's Journal and Goal timeline.

### 3. Adaptive Weekly Planner & Spread (`/week`)
- **Energy-Aware Scheduling:** Assigns energy multipliers (Lectures: 1.0×, Labs: 1.3×, Seminars: 0.7×) to protect cognitive reserves.
- **Weekly Spread:** Analog 7-day card grid with drag-and-drop task migration.
- **Structured Reflections:** Three-prompt end-of-week review (*What went well*, *What to improve*, *Focus for next week*).

### 4. Chapters & Goal Management (`/goals`)
- **Hierarchical Goals:** Organize long-term pursuits into life chapters, quarterly milestones, and sub-tasks.
- **Multi-Metric Tracking:** Supports percentage-based completion, milestone checklists, and quantitative targets.
- **Public & Private Sharing:** Generate signed, privacy-safe goal summary cards for accountability partners.

### 5. Habits & Cognitive Load
- **Idempotent Check-Ins:** Atomic habit logging that guarantees zero duplicate entries even across erratic network conditions.
- **Cognitive Load Barometer:** Real-time indicator calculating daily scheduled strain (Light, Moderate, Heavy, Overload) to preempt burnout.
- **Streak Preservation:** Configurable rest days and emergency freeze tokens.

### 6. Freehand Daily Journal (`/journal`)
- **Field Notes Visual Editor:** Distraction-free writing experience with serif typography (`Cormorant Garamond` & `Lora`).
- **Margin Doodles & Sticky Notes:** Add tactile marginalia, callouts, and paper pin attachments.
- **State Snapshots:** Create point-in-time full backups of journal entries, goals, and schedules.

### 7. Relational Analytics & Mood Trajectory (`/stats`)
- **Habit-Focus Correlations:** Uncovers deep statistical links between daily habits and focus session duration.
- **Mood & Energy Stream:** Track emotional and vitality trajectories plotted against academic and work workload.
- **Data Portability:** Complete export of user data in JSON and CSV formats.

### 8. Academic Tracking & Curricula
- **8-Week Structured Curricula:** Built-in curriculum engine with syllabus breakdown, lecture checklists, and exam countdown timers.
- **Coursework Deadlines:** Highlighted countdown badges separating midterms, finals, and problem sets.

### 9. Prayer Times Integration
- **Automated Solar Ephemeris:** Integration with the Aladhan API to calculate precise prayer times (Fajr, Dhuhr, Asr, Maghrib, Isha).
- **Day Arc Synchronization:** Prayer markers appear directly on the solar time arc, allowing scheduling around spiritual practices.

### 10. Command Palette & Shortcuts
- **Instant Search (`Cmd+K` / `Ctrl+K`):** Global command bar to jump across pages, start focus sessions, log mood, or create tasks.
- **Vim-Inspired Keybindings:** `J`/`K` navigation, `N` for new note, `F` for focus mode, `?` for keyboard cheat-sheet.

### 11. Offline-First PWA Architecture
- **Service Worker Caching:** Full offline app shell availability with `public/sw.js`.
- **Client Offline Queue:** Mutations queued in `localStorage` when offline; sequentially replayed with exponential backoff upon network restoration.

---

## Design System & Visual Language

Kadence adheres to strict anti-slop visual rules defined in [`DESIGN.md`](./DESIGN.md) and [`app/globals.css`](./app/globals.css):

### The 5-Color Semantic Palette

| Token | Role | Dark Mode (Default) | Light Mode (`.light`) |
| :--- | :--- | :--- | :--- |
| **Ink** | Base canvas & primary type | `30 21% 7%` (`#17130F`) | `24 22% 11%` (`#221B16`) |
| **Parchment** | Elevated surfaces (nav rails, modals) | `30 20% 18%` (`#342D24`) | `43 30% 97%` (`#FAF6EE`) |
| **Gold** | Primary accent (active, current, focus) | `38 56% 54%` (`#C99B4C`) | `38 56% 44%` (`#A3752C`) |
| **Sage** | Completion & success states ONLY | `90 20% 58%` (`#7B9B62`) | `90 13% 45%` (`#5C7449`) |
| **Rose-Dust** | Mood, affect, & destructive actions | `18 30% 62%` (`#B98575`) | `18 26% 47%` (`#965848`) |

### Typography Hierarchy

- **Display Serif:** `Cormorant Garamond` (editorial titles, dates, contemplative headlines)
- **Body Serif:** `Lora` (journal body text, reflection entries, long-form reading)
- **Interface Sans:** `Plus Jakarta Sans` (labels, controls, navigation, data tables)
- **Technical Monospace:** `Fira Code` (timers, stats counters, timestamps)

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Framework** | [Next.js 16 (App Router)](https://nextjs.org/) |
| **UI Engine** | [React 18](https://react.dev/), [TypeScript](https://www.typescriptlang.org/) |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/), CSS Custom Properties |
| **Database** | [PostgreSQL (Neon Serverless)](https://neon.tech/) |
| **ORM** | [Prisma 5.22](https://www.prisma.io/) |
| **Authentication** | Stateless JWT via [`jose`](https://github.com/panva/jose), `bcrypt`, HttpOnly cookies |
| **Validation** | [Zod 4](https://zod.dev/) |
| **Motion** | [Framer Motion 12](https://www.framer.com/motion/), `canvas-confetti` |
| **Rate Limiting** | [@upstash/ratelimit](https://upstash.com/) + Redis |
| **File Storage** | [@vercel/blob](https://vercel.com/docs/storage/vercel-blob) |
| **Testing** | [Vitest](https://vitest.dev/), [@testing-library/react](https://testing-library.com/), [Playwright](https://playwright.dev/) |

---

## Project Structure

```
daily-schedule-app/
├── app/                        # Next.js App Router (Routes & API endpoints)
│   ├── (auth)/                 # Authentication flows (login, register, forgot-password)
│   ├── api/                    # JSON REST endpoints (auth, goals, habits, journal, etc.)
│   ├── focus/                  # Universal Focus Timer page
│   ├── goals/                  # Chapter & goal management page
│   ├── journal/                # Freehand journal editor & notebook
│   ├── stats/                  # Relational analytics dashboard
│   ├── today/                  # Dedicated Today journal spread
│   ├── week/                   # Adaptive weekly planner
│   ├── globals.css             # Semantic design tokens & layout rules
│   └── layout.tsx              # Root HTML shell, fonts, & global providers
├── components/                 # Reusable UI & Feature Components
│   ├── planner/                # Calendar, day arc, & schedule editors
│   ├── todo/                   # Task lists & sortable items
│   ├── ui/                     # Accessible primitives (modals, buttons, dropdowns)
│   ├── DayArc.tsx              # Solar orbital schedule visualizer
│   ├── FocusTimer.tsx          # Full-featured Pomodoro/Flow timer
│   ├── KadenceLogo.tsx         # Responsive brand vector component
│   └── SideNav.tsx             # Collapsible field-notes navigation rail
├── hooks/                      # Custom React hooks (useFocusTimer, usePWA, useOfflineQueue)
├── lib/                        # Business logic, services & shared utilities
│   ├── auth.ts                 # JWT signing, verification, and cookie utilities
│   ├── prisma.ts               # Prisma client singleton with connection caching
│   ├── rateLimit.ts            # Upstash Redis rate limiter
│   └── prayer-api.ts           # Aladhan API client
├── prisma/                     # Database schema definition & migration history
│   └── schema.prisma           # Relational schema (Users, Goals, Habits, Journal, etc.)
├── public/                     # Static assets (brand SVG suite, PWA manifest, service worker)
│   ├── logos/                  # SVG Logo Designer brand suite & preview.html
│   └── sw.js                   # Service worker cache implementation
├── tests/                      # Unit, integration, and E2E test suites
│   ├── unit/                   # Vitest unit test suites
│   └── integration/            # API & database integration tests
├── DESIGN.md                   # Formal Design System specification
└── package.json                # Project dependencies & operational scripts
```

---

## Getting Started

### Prerequisites

- **Node.js**: v18.18.0 or later
- **npm** or **pnpm**
- **PostgreSQL Database**: Neon serverless database recommended

### Installation

```bash
# 1. Clone repository
git clone https://github.com/TheMrDuck/Learning-OS.git
cd Learning-OS

# 2. Install dependencies
npm install

# 3. Copy environment configuration
cp .env.example .env
```

### Database Setup

Configure your `DATABASE_URL` in `.env` (include `connection_limit=1` for serverless pooling):

```bash
# Generate Prisma Client
npx prisma generate

# Apply migrations
npx prisma migrate dev --name init

# (Optional) Seed initial data
npx prisma db seed
```

### Environment Variables

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `DATABASE_URL` | **Yes** | — | PostgreSQL connection string (`sslmode=require`) |
| `JWT_SECRET` | **Yes** | — | Cryptographically random string (min 32 chars) |
| `NEXT_PUBLIC_APP_URL` | **Yes** | `http://localhost:3000` | Canonical application base URL |
| `SMTP_EMAIL` | Optional | — | Gmail / SMTP sender for password recovery |
| `SMTP_PASSWORD` | Optional | — | 16-character App Password |
| `UPSTASH_REDIS_REST_URL` | Optional | — | Upstash Redis endpoint for API rate limiting |
| `UPSTASH_REDIS_REST_TOKEN`| Optional | — | Upstash Redis authentication token |
| `BLOB_READ_WRITE_TOKEN` | Optional | — | Vercel Blob token for journal photo attachments |
| `PRAYER_TIMES_CITY` | Optional | `Istanbul` | City for solar prayer ephemeris |
| `PRAYER_TIMES_COUNTRY` | Optional | `Turkey` | Country for solar prayer ephemeris |
| `PRAYER_TIMES_METHOD` | Optional | `13` | Aladhan calculation method ID |

### Running Locally

```bash
# Start development server
npm run dev

# App runs at:
http://localhost:3000
```

---

## Testing & Quality Assurance

Kadence enforces high reliability through comprehensive automated suites:

```bash
# Run full Vitest unit test suite (21 test files, 289 tests)
npm test

# Run tests with code coverage report
npm run test:coverage

# Run TypeScript static type check
npx tsc --noEmit

# Run ESLint linter
npm run lint

# Run Playwright E2E browser tests
npx playwright test
```

---

## Deployment

### Vercel Deployment (Recommended)

1. Push code to your GitHub repository.
2. Link the repository in the [Vercel Dashboard](https://vercel.com).
3. Set the Environment Variables (`DATABASE_URL`, `JWT_SECRET`, `NEXT_PUBLIC_APP_URL`).
4. Build Command: `npm run build` (Next.js automatically executes `prisma generate`).
5. Run migrations against production:
   ```bash
   npx prisma migrate deploy
   ```

---

## License & Attributions

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.

Developed with deep attention to typography, analog paper aesthetics, and sustainable daily focus.
