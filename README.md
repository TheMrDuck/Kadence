# Kadence

A personal productivity operating system built to help you manage goals, schedules, and habits. Features adaptive weekly planning, focus tracking, and AI-powered insights.

**Live Demo:** [kadence-app.vercel.app](https://kadence-app.vercel.app)

## Features

- **Dashboard** — Day arc visualization, daily streaks, progress insights, and reorderable sections
- **Focus Timer** — Persistent countdown timer that syncs across tabs and pages, with ambient sounds
- **Goal Tracking** — Create and track goals with multiple progress types (Percentage, Artifacts, Completion)
- **Adaptive Weekly Planner** — AI-powered scheduling that adapts to your energy, pace, and performance
- **Daily Check-in** — Log mood and energy with streak tracking
- **Habit Tracker** — Build and maintain daily habits
- **Todo List** — Task management with priorities
- **Analytics** — Performance trends, AI insights, focus time by goal, and productivity patterns
- **Session Management** — View and revoke active sessions across devices
- **Data Export** — Download your goals, sessions, habits, and todos as JSON or CSV
- **PWA** — Works offline with service worker caching
- **Dark Mode** — Full light/dark theme with system preference detection

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16 (App Router), React 18, TypeScript |
| Styling | Tailwind CSS, Lucide icons |
| Database | PostgreSQL (Neon) |
| ORM | Prisma |
| Auth | JWT (jose), bcrypt, HttpOnly cookies |
| Validation | Zod |
| Animation | Framer Motion, canvas-confetti |
| Testing | Vitest, Testing Library |
| Deployment | Vercel |

## Installation

### Prerequisites

- Node.js 18+
- PostgreSQL database (Neon recommended)

### Setup

```bash
# Clone the repository
git clone https://github.com/TheMrDuck/Learning-OS.git
cd Learning-OS

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your database URL and JWT secret (see Environment Variables below)

# Generate Prisma client and run migrations
npx prisma generate
npx prisma migrate dev --name init

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | Secret key for signing JWT tokens |
| `NEXT_PUBLIC_APP_URL` | Yes | App URL (e.g., `http://localhost:3000`) |

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run test suite |

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import repository at [vercel.com](https://vercel.com)
3. Configure environment variables in Vercel dashboard
4. Deploy — Vercel auto-detects Next.js

After deployment, run migrations:

```bash
npx prisma migrate deploy
```

## Changelog

See [CHANGELOG.md](./CHANGELOG.md) or visit `/changelog` in the app for the full version history.

## Folder Structure

```
├── app/                    # Next.js pages and API routes
│   ├── api/                # REST API endpoints
│   ├── changelog/          # In-app changelog page
│   ├── focus/              # Focus timer page
│   ├── goals/              # Goal management page
│   ├── settings/           # Settings page
│   └── globals.css         # Global styles and CSS utilities
├── components/             # React components
│   ├── planner/            # Planner and schedule components
│   ├── goals/              # Goal management components
│   └── ui/                 # Shared UI components
├── contexts/               # React contexts
├── hooks/                  # Custom React hooks
├── lib/                    # Utilities, services, and configuration
│   ├── planner/            # Planner logic (adaptive, priority, recovery)
│   ├── services/           # Business logic services
│   └── validations/        # Zod validation schemas
├── prisma/                 # Database schema and migrations
├── tests/                  # Unit and integration tests
└── types/                  # TypeScript type definitions
```

## License

MIT

## AI Assistance

This project was designed and developed with the assistance of modern AI development tools. AI was used to help with software architecture, code generation, debugging, UI improvements, documentation, and development workflows. All generated code was reviewed, tested, and integrated into the project by the developer.
