# Learning OS

A personal daily tracking web application built to help students manage academic goals, schedules, and habits leading to graduation. Features multi-user collaboration, gamification, focus timers, and AI-powered insights.

**Live Demo:** [dailyschedule-app.vercel.app](https://dailyschedule-app.vercel.app)

## Features

- **Dashboard** — Day arc visualization, daily streaks, progress insights, and reorderable sections
- **Focus Timer** — Persistent countdown timer that syncs across tabs and pages via localStorage
- **Goal Tracking** — Create, track, and streak goals with XP rewards and achievements
- **8-Week Plan** — Import and manage a graduation curriculum with 280+ tasks
- **Collaboration** — Pair with peers on coding challenges, submit solutions, rate and compare
- **Leaderboard** — Rank by XP, win rate, and streak length
- **Daily Check-in** — Log mood, energy, and intentions with streak tracking
- **Prayer Times** — Auto-fetched from AlAdhan API with offline caching
- **Analytics** — Performance trends, AI insights, and collaboration statistics
- **Achievements** — Tiered badge system (Bronze, Silver, Gold, Platinum)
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
| Email | Gmail SMTP (nodemailer) |
| Validation | Zod |
| State | SWR, React hooks |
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

# (Optional) Seed the database
npx prisma db seed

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
| `SMTP_EMAIL` | Yes | Gmail address for sending emails |
| `SMTP_PASSWORD` | Yes | Gmail app password (see setup below) |
| `ALADHAN_API_URL` | No | Prayer times API (`https://api.aladhan.com/v1`) |
| `PRAYER_TIMES_CITY` | No | City for prayer times |
| `PRAYER_TIMES_COUNTRY` | No | Country for prayer times |
| `PRAYER_TIMES_METHOD` | No | Prayer calculation method |

### Gmail SMTP Setup (for password reset emails)

1. Enable **2-Factor Authentication** on your Google account
2. Go to [Google App Passwords](https://myaccount.google.com/apppasswords)
3. Select **Mail** and your device, then click **Generate**
4. Copy the 16-character password (e.g., `xxxx-xxxx-xxxx-xxxx`)
5. Add to your `.env` file:
   ```
   SMTP_EMAIL=you@gmail.com
   SMTP_PASSWORD=xxxx-xxxx-xxxx-xxxx
   ```

> **Note:** Without SMTP credentials, password reset emails are mocked to the console. The feature still works — the reset token is printed in the server logs for development use.

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run test suite |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run tests with coverage report |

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

## Folder Structure

```
├── app/                    # Next.js pages and API routes
│   ├── api/                # REST API endpoints (45 routes)
│   └── globals.css         # Global styles and CSS utilities
├── components/             # React components
│   ├── collaboration/      # Collaboration features
│   ├── exam/               # Exam components
│   ├── goals/              # Goal management
│   ├── notifications/      # Notification system
│   ├── planner/            # Planner and schedule components
│   ├── todo/               # Todo components
│   └── ui/                 # Shared UI components (Skeleton)
├── contexts/               # React contexts (Timer)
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
