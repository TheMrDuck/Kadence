# Daily Tracking Dashboard

A comprehensive personal daily tracking web application built with Next.js, TypeScript, Tailwind CSS, Prisma, and Neon PostgreSQL. Track your university schedule, prayer times, exam countdowns, language learning progress, technical courses, and maintain streaks across all activities.

## Features

### 📅 University Schedule
- Displays schedule only on university days (Saturday, Sunday, Monday, Tuesday)
- Transportation block (7:30 AM - 9:45 AM)
- University lectures with specific times

### 🕌 Prayer Times
- Fetches prayer times from AlAdhan API
- Auto-refreshes once per day
- Displays Fajr, Dhuhr, Asr, Maghrib, and Isha
- Cached in database for offline access

### 📝 Mid-Term Exam Countdown
- Tracks 5 mid-term exams
- Countdown timer for each exam
- Mark exams as completed
- Auto-hides entire section after December 13th

### 🌍 Language Learning Tracking
Four language learning paths:
- Busuu - Chinese
- Busuu - Italian
- Renshuu - Japanese
- Shinobi - Japanese Reading

Each path includes:
- Daily completion tracking
- Streak counter
- Progress bar
- Completion history

### 💻 Technical Course Tracking
Two technical courses:
- Python Capstone (Coursera)
- IBM Full-Stack Cloud Developer

Each course includes:
- Daily completion tracking
- Streak counter
- Progress percentage
- Completion history

### 📋 Daily Tasks
- **Renshuu – Complete Master Schedule**: Simple daily task with binary completion
- **NO SRS logic** - just a daily task that resets each day
- Streak tracking
- Completion history

### 🔤 Translation Task
- Translate 10 UI sentences per day
- Daily completion tracking
- Streak counter
- Auto-reset every day

### 🔥 Global Streak System
- Unified streak across all activities
- Tracks minimum streak among all activities
- Visual indicators and badges
- Weekly summary
- 30-day milestone celebration

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React 18, TypeScript
- **Styling**: Tailwind CSS with custom animations
- **Database**: Neon PostgreSQL
- **ORM**: Prisma
- **Deployment**: Vercel Serverless Functions
- **API Integration**: AlAdhan API for prayer times

## Getting Started

### Prerequisites

- Node.js 18+ installed
- Neon PostgreSQL database
- npm or yarn package manager

### Installation

1. **Clone or extract the project**

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**

Create a `.env` file in the root directory:

```env
DATABASE_URL="postgresql://username:password@your-neon-host.neon.tech/dbname?sslmode=require"

ALADHAN_API_URL="https://api.aladhan.com/v1"
PRAYER_TIMES_CITY="Cairo"
PRAYER_TIMES_COUNTRY="Egypt"
PRAYER_TIMES_METHOD="5"

NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

4. **Set up the database**

Generate Prisma client:
```bash
npx prisma generate
```

Run migrations:
```bash
npx prisma migrate dev --name init
```

Seed the database:
```bash
npx prisma db seed
```

5. **Run the development server**
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deployment to Vercel

### 1. Push to GitHub

Create a new repository and push your code:
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-repo-url>
git push -u origin main
```

### 2. Deploy to Vercel

1. Go to [vercel.com](https://vercel.com)
2. Click "New Project"
3. Import your GitHub repository
4. Configure environment variables:
   - `DATABASE_URL`: Your Neon PostgreSQL connection string
   - `ALADHAN_API_URL`: `https://api.aladhan.com/v1`
   - `PRAYER_TIMES_CITY`: Your city (e.g., "Cairo")
   - `PRAYER_TIMES_COUNTRY`: Your country (e.g., "Egypt")
   - `PRAYER_TIMES_METHOD`: Prayer calculation method (e.g., "5")
5. Click "Deploy"

### 3. Run Database Migrations on Production

After deployment, run migrations:
```bash
npx prisma migrate deploy
```

Then seed the database:
```bash
npx prisma db seed
```

## Project Structure

```
├── app/
│   ├── api/                    # API routes (serverless functions)
│   │   ├── schedule/
│   │   ├── prayer-times/
│   │   ├── exams/
│   │   ├── learning-paths/
│   │   ├── technical-courses/
│   │   ├── daily-tasks/
│   │   ├── translation-task/
│   │   └── global-streak/
│   ├── globals.css             # Global styles
│   ├── layout.tsx              # Root layout
│   └── page.tsx                # Main dashboard page
├── components/                 # React components
│   ├── ScheduleSection.tsx
│   ├── PrayerTimesSection.tsx
│   ├── ExamCountdownSection.tsx
│   ├── LanguageLearningSection.tsx
│   ├── TechnicalCoursesSection.tsx
│   ├── DailyTasksSection.tsx
│   ├── TranslationTaskSection.tsx
│   └── GlobalStreakSection.tsx
├── lib/                        # Utility libraries
│   ├── prisma.ts               # Prisma client singleton
│   ├── streak-calculator.ts    # Centralized streak logic
│   └── prayer-api.ts           # AlAdhan API integration
├── prisma/
│   ├── schema.prisma           # Database schema
│   └── seed.ts                 # Database seed script
├── types/
│   └── index.ts                # TypeScript type definitions
└── package.json
```

## API Endpoints

All API endpoints accept a `userId` query parameter (defaults to `default-user`).

### Schedule
- `GET /api/schedule?userId=<id>` - Get today's schedule
- `POST /api/schedule` - Create schedule item

### Prayer Times
- `GET /api/prayer-times?userId=<id>` - Get today's prayer times
- `POST /api/prayer-times?userId=<id>` - Force refresh prayer times

### Exams
- `GET /api/exams?userId=<id>` - Get all exams with countdown
- `PATCH /api/exams` - Mark exam as completed
- `POST /api/exams` - Create new exam

### Learning Paths
- `GET /api/learning-paths?userId=<id>` - Get all language learning paths
- `POST /api/learning-paths` - Mark daily completion

### Technical Courses
- `GET /api/technical-courses?userId=<id>` - Get all technical courses
- `POST /api/technical-courses` - Mark daily completion

### Daily Tasks
- `GET /api/daily-tasks?userId=<id>` - Get Renshuu daily task
- `POST /api/daily-tasks` - Mark task as complete

### Translation Task
- `GET /api/translation-task?userId=<id>` - Get translation task status
- `POST /api/translation-task` - Mark task as complete

### Global Streak
- `GET /api/global-streak?userId=<id>` - Get global streak data

## Database Schema

The application uses the following main models:

- **User**: User account
- **ScheduleItem**: University schedule entries
- **PrayerTime**: Cached prayer times
- **Exam**: Mid-term exam tracking
- **LearningPath**: Language learning paths
- **LearningStreak**: Streak tracking for learning paths
- **TechnicalCourse**: Technical course tracking
- **TechnicalCourseStreak**: Streak tracking for courses
- **DailyTask**: Renshuu daily task
- **TaskHistory**: Task completion history
- **TranslationTask**: Daily translation task
- **GlobalStreak**: Unified streak tracking

## Customization

### Prayer Times Location

Edit `.env` to change your location:
```env
PRAYER_TIMES_CITY="YourCity"
PRAYER_TIMES_COUNTRY="YourCountry"
PRAYER_TIMES_METHOD="5"
```

### Exam Dates

Update exam dates in the seed script (`prisma/seed.ts`) or via the API.

### Schedule

Modify schedule items in the seed script or create new ones via the API.

## License

MIT

## Support

For issues or questions, please open an issue in the repository.
