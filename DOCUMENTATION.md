# Daily Schedule App - Full Documentation

**Project**: Learning OS - Personal tracking app for graduation  
**Last Updated**: June 2026  
**Status**: Complete (Phase 8 + Security + UI Polish)

---

## Table of Contents

1. [What This App Does](#what-this-app-does)
2. [How To Set It Up](#how-to-set-it-up)
3. [Pages And What They Do](#pages-and-what-they-do)
4. [How The App Works Inside](#how-the-app-works-inside)
5. [Database (All Tables)](#database-all-tables)
6. [API Routes (All Endpoints)](#api-routes-all-endpoints)
7. [Authentication (How Login Works)](#authentication-how-login-works)
8. [Features In Detail](#features-in-detail)
9. [Theme System](#theme-system)
10. [Error Handling](#error-handling)
11. [File Structure](#file-structure)
12. [How Each Feature Works](#how-each-feature-works)

---

## What This App Does

This is a personal tracking app (we call it "Learning OS") designed to help students manage their academic and personal goals leading to graduation in July 2026.

**What you can do with it:**

- Track daily tasks, habits, and goals
- See your progress with streaks (how many days in a row you did something)
- Set focus timers for studying
- Import an 8-week graduation plan with 280+ tasks
- Collaborate with another student on coding challenges
- See who's winning on a leaderboard
- Track your mood and energy levels
- Get AI insights about your work patterns
- Export your data as JSON or CSV
- Use it offline (PWA)
- Works on phone and computer

---

## How To Set It Up

### What You Need

- Node.js 18 or newer
- PostgreSQL database (we use Neon cloud)
- A `.env` file with your database URL

### Steps

1. **Install packages**
   ```bash
   npm install
   ```

2. **Set up your database**
   ```bash
   npx prisma db push
   npx prisma generate
   ```

3. **Create `.env` file** in the project root:
   ```
   DATABASE_URL="your-database-url-here"
   JWT_SECRET="your-secret-key-here"
   ACCESS_PIN="your-pin-here"
   NEXT_PUBLIC_APP_URL="http://localhost:3000"
   ```

4. **Start the app**
   ```bash
   npm run dev
   ```

5. **Open** http://localhost:3000 in your browser

### Other Commands

| Command | What It Does |
|---------|--------------|
| `npm run build` | Build the app for production |
| `npm run start` | Start the production version |
| `npm run test` | Run integration tests |
| `npx prisma migrate dev --name <name>` | Create a database migration |

---

## Pages And What They Do

### Dashboard (`/`)
The main page. Shows:
- Your daily check-in status
- Today's focus blocks (tasks for today)
- Daily streak (how many days in a row)
- Active goals progress
- Quick links to other pages
- Social features (friends, leaderboard)

### Week Planner (`/week`)
Shows your weekly schedule:
- 7 days with time blocks
- Drag and drop to reorder blocks
- Generate a plan for the week
- View past weeks (readonly)
- Focus timer button on each block

### Focus Timer (`/focus`)
A full-screen Pomodoro timer:
- 25-minute work sessions (configurable)
- 5-minute short breaks
- 15-minute long breaks
- Minimizes to a floating widget
- Persists across page navigation
- Works offline

### Goals (`/goals`)
Track your long-term goals:
- Create goals with deadlines
- Set priority (low, medium, high)
- Track streaks per goal
- Add subtasks to goals
- Static vs Dynamic scheduling
- Share goal progress on social media

### Analytics (`/analytics`)
See your performance data:
- Total tasks completed
- Completion rates
- Focus time breakdown
- AI insights (patterns, predictions, health scores)
- 3-tab interface: Insights, Predictions, Health

### Settings (`/settings`)
Customize the app:
- Theme (light/dark/auto)
- Accent color (9 presets + custom)
- Secondary color (8 presets)
- Timezone selection
- Notification settings
- Export/import data (JSON)
- Weekly digest

### Stats (`/stats`)
Detailed statistics:
- Mood history and trends
- Quest progress
- Achievement badges
- Streak milestones

### Achievements (`/achievements`)
Your unlocked badges:
- 4 tiers: Bronze, Silver, Gold, Platinum
- 12+ achievement types
- Progress tracking to next milestone

### Social (`/social`)
Find and connect with users:
- Search by name or email
- Send friend requests
- View friends list
- See pending requests

### Login (`/login`)
Sign in or create account:
- PIN-based authentication
- Remember me option (30-day session)
- New user registration

### Forgot Password (`/forgot-password`)
Request a password reset:
- Enter your email address
- Receive a reset link
- Link opens the reset password page

### Reset Password (`/reset-password`)
Set a new password:
- Enter new password + confirm
- Password requirements shown (length, uppercase, lowercase, number, special char)
- Token validated from URL

### Collaborations (`/collaborations`)
View your collaborations:
- List of all your collaborations (active and completed)
- Shows partner names, status, submission count
- Click to view a collaboration detail

### Collaboration Detail (`/collaborations/[collabId]`)
Work on a collaboration:
- Submit your solution
- Rate your partner's submission
- Compare solutions side-by-side
- Pick a winner

### Plans (`/plans`)
Browse imported plans:
- List of all imported 8-week curricula
- Import new plans from JSON files
- Click to view plan detail

### Plan Detail (`/plans/[planId]`)
View a specific plan:
- Tree browser with weeks, projects, tasks
- Convert tasks to goals or todos
- Track progress on each task

### Leaderboard (`/leaderboard`)
See top performers:
- Top 50 users ranked by collaboration count
- Shows wins, win rate, average scores
- Real-time data from API

### Profile (`/profile`)
Your user profile:
- Account info (name, email, join date)
- Collaboration statistics
- Activity history
- Logout button

### Widget (`/widget`)
A compact widget view:
- Shows next prayer time
- Shows top 3 incomplete todos
- Shows top 3 incomplete habits
- Minimal, focused display

---

## How The App Works Inside

### Architecture

The app has 3 main parts:

1. **Frontend (React Components)** - What you see on screen
2. **API Routes (Server)** - Handles data requests
3. **Database (Prisma + PostgreSQL)** - Stores all data

### Data Flow

```
User clicks something
  → React component sends request to /api/...
    → API route validates the request (auth check)
      → Prisma queries the database
        → Data comes back
          → Component shows the result
```

### State Management

The app uses React hooks (no Redux):
- `useState` - for local component state
- `useEffect` - for loading data when component mounts
- `useContext` - for shared state (like theme, reorder mode)
- `localStorage` - for offline timer state and preferences

### Key Patterns

1. **Service Layer**: Business logic lives in `lib/services/*.ts`
2. **API Routes**: Each route handles one feature (GET, POST, PATCH, DELETE)
3. **Components**: Each component does one thing (single responsibility)
4. **Error Handling**: Centralized in `lib/api-errors.ts`

---

## Database (All Tables)

The database has 39 tables (models). Here are the most important ones:

### User Tables
| Table | What It Stores |
|-------|---------------|
| `User` | Name, email, PIN hash, XP, level, streak settings |
| `UserSettings` | Theme, timezone, notification preferences |

### Goal & Task Tables
| Table | What It Stores |
|-------|---------------|
| `Goal` | Goal name, deadline, priority, streak, status, type (static/dynamic) |
| `SubGoal` | Subtasks within a goal |
| `TodoItem` | Quick tasks (not tied to a goal) |
| `DailyBlock` | Time blocks in your weekly plan |
| `WeekTemplate` | Default weekly structure template |

### Schedule Tables
| Table | What It Stores |
|-------|---------------|
| `WeeklyPlan` | One plan per week with date range |
| `ScheduleItem` | Recurring classes/events (e.g., "Math every Monday") |
| `Exam` | Exam name, date, type (mid/final), subject |

### Focus & Habits
| Table | What It Stores |
|-------|---------------|
| `FocusSession` | Focus timer sessions (duration, completed, deviceId) |
| `Habit` | Daily habits (name, frequency, streak) |
| `HabitTemplate` | Pre-built habit templates |

### Streak Tables
| Table | What It Stores |
|-------|---------------|
| `GlobalStreak` | Overall daily streak |
| `DailyCompletion` | Daily plan completion records |
| `StreakSettings` | Streak rules (min completion rate, freezes) |
| `CategoryStreak` | Streaks per category |

### Mood & Wellness
| Table | What It Stores |
|-------|---------------|
| `MoodEntry` | Daily mood (1-5 emoji), energy level, note |
| `PrayerTime` | Prayer schedule |

### Social & Collaboration
| Table | What It Stores |
|-------|---------------|
| `Collaboration` | Two-user pairing on a task |
| `Submission` | One user's solution to a collaboration |
| `CollaborationDecision` | Who won and why |
| `ExternalPlan` | Imported 8-week curriculum |
| `PlanWeek` | Week structure in imported plan |
| `PlanProject` | Project within a week |
| `PlanTask` | Task within a project |
| `PlanTaskTracking` | User progress on plan tasks |
| `Friendship` | Friend connection between two users |
| `Notification` | Real-time notifications |
| `Message` | Direct messages between users |

### Other
| Table | What It Stores |
|-------|---------------|
| `Snapshot` | Backup/export data |
| `Quest` | Daily/mastery challenges |
| `QuestCompletion` | Which quests you completed |
| `TranslationTask` | Language learning tasks |
| `TechnicalCourse` | Online courses |
| `TechnicalCourseProgress` | Course completion progress |
| `TechnicalCourseStreak` | Course streaks |
| `ActivityLog` | User activity history |
| `LearningPath` | Language learning paths |
| `LearningStreak` | Language learning streaks |

### Enums
| Enum | Values |
|------|--------|
| `GoalType` | CORE, SATELLITE |
| `CognitiveLoad` | LIGHT, MEDIUM, HEAVY |
| `GoalStatus` | ACTIVE, PAUSED, COMPLETED, ARCHIVED |
| `ProgressType` | COMPLETION, PERCENTAGE, ARTIFACTS |
| `PlanStatus` | DRAFT, ACTIVE, COMPLETED |
| `BlockType` | PRIMARY, SECONDARY, RECOVERY |

---

## API Routes (All Endpoints)

### Authentication
| Method | Route | What It Does |
|--------|-------|-------------|
| POST | `/api/auth/login` | Login or create user |
| POST | `/api/auth/logout` | Clear session |
| POST | `/api/auth/forgot-password` | Reset PIN via email |
| POST | `/api/auth/validate-reset-token` | Check if reset token is valid |

### Goals & Tasks
| Method | Route | What It Does |
|--------|-------|-------------|
| GET | `/api/goals` | List all goals |
| POST | `/api/goals` | Create a goal |
| PATCH | `/api/goals/[id]` | Update a goal |
| DELETE | `/api/goals/[id]` | Delete a goal |
| GET | `/api/subgoals` | List subgoals for a goal |
| POST | `/api/subgoals` | Create a subgoal |
| PATCH | `/api/subgoals/[id]` | Update a subgoal |
| DELETE | `/api/subgoals/[id]` | Delete a subgoal |
| GET | `/api/todos` | List all todos |
| POST | `/api/todos` | Create a todo |
| PATCH | `/api/todos/[id]` | Update a todo |
| DELETE | `/api/todos/[id]` | Delete a todo |

### Schedule & Blocks
| Method | Route | What It Does |
|--------|-------|-------------|
| GET | `/api/schedule` | Get schedule items |
| POST | `/api/schedule` | Create schedule item |
| PATCH | `/api/schedule/[id]` | Update schedule item |
| DELETE | `/api/schedule/[id]` | Delete schedule item |
| GET | `/api/blocks` | Get daily blocks |
| POST | `/api/blocks` | Create a block |
| PATCH | `/api/blocks/[id]` | Update a block |
| DELETE | `/api/blocks/[id]` | Delete a block |
| PUT | `/api/blocks` | Reorder blocks |
| GET | `/api/weekly-plan` | Get weekly plan |
| POST | `/api/weekly-plan` | Generate a new weekly plan |

### Focus & Habits
| Method | Route | What It Does |
|--------|-------|-------------|
| GET | `/api/focus-sessions` | List focus sessions |
| POST | `/api/focus-sessions` | Record a focus session |
| GET | `/api/habits` | List habits |
| POST | `/api/habits` | Create a habit |
| PATCH | `/api/habits/[id]` | Update a habit |
| DELETE | `/api/habits/[id]` | Delete a habit |

### Streaks & Mood
| Method | Route | What It Does |
|--------|-------|-------------|
| GET | `/api/daily-streak` | Get current streak |
| POST | `/api/daily-streak` | Record a completion |
| GET | `/api/global-streak` | Get global streak |
| GET | `/api/moods` | List mood entries |
| POST | `/api/moods` | Record a mood |
| GET | `/api/reset-streaks` | Reset streaks (admin) |

### Exams & Learning
| Method | Route | What It Does |
|--------|-------|-------------|
| GET | `/api/exams` | List exams |
| POST | `/api/exams` | Create an exam |
| PATCH | `/api/exams/[id]` | Update an exam |
| DELETE | `/api/exams/[id]` | Delete an exam |
| GET | `/api/learning-paths` | List learning paths |
| GET | `/api/technical-courses` | List technical courses |
| GET | `/api/translation-task` | List translation tasks |

### Quests & Achievements
| Method | Route | What It Does |
|--------|-------|-------------|
| GET | `/api/quests` | List quests |
| POST | `/api/quests` | Create a quest |
| PATCH | `/api/quests/[id]` | Update a quest |
| POST | `/api/quests/[id]/complete` | Complete a quest |
| GET | `/api/achievements` | Get user achievements |

### Social & Collaboration
| Method | Route | What It Does |
|--------|-------|-------------|
| GET | `/api/collaborations` | List collaborations |
| POST | `/api/collaborations` | Create collaboration |
| POST | `/api/collaborations/[id]/rate` | Rate a submission |
| POST | `/api/collaborations/[id]/decide` | Pick a winner |
| GET | `/api/friendships` | List friends/requests |
| POST | `/api/friendships` | Send friend request |
| PUT | `/api/friendships/[id]` | Accept/reject request |
| GET | `/api/search` | Search users |
| GET | `/api/search?type=top` | Top performers |
| GET | `/api/notifications` | List notifications |
| POST | `/api/notifications` | Create notification |
| PATCH | `/api/notifications/[id]` | Mark as read |

### Plans & Import
| Method | Route | What It Does |
|--------|-------|-------------|
| GET | `/api/external-plans` | List imported plans |
| POST | `/api/external-plans` | Import a plan |
| POST | `/api/plan-tasks/[id]/convert` | Convert plan task to goal |

### Stats & Analytics
| Method | Route | What It Does |
|--------|-------|-------------|
| GET | `/api/stats` | Get statistics |
| GET | `/api/analytics` | Get performance analytics |
| GET | `/api/users/profile` | Get user profile |
| GET | `/api/users/leaderboard` | Get top 50 users |
| GET | `/api/users/history` | Get user activity history |
| DELETE | `/api/users/delete` | Delete your account |

### Other
| Method | Route | What It Does |
|--------|-------|-------------|
| GET | `/api/snapshots` | List backups |
| POST | `/api/snapshots` | Create backup |
| POST | `/api/lifecycle` | Check-in sync + goal lifecycle |
| POST | `/api/settings` | Update settings |
| GET | `/api/health` | Health check |
| POST | `/api/reset-streaks` | Reset all streaks |

---

## Authentication (How Login Works)

### PIN-Based Login

1. User enters email + PIN
2. Server hashes the PIN and compares to stored hash
3. If match, creates a JWT token
4. Token stored in `auth_token` cookie
5. Every API request checks this cookie

### Token Details

- **Access Token**: Valid for 1 hour (or 30 days with "Remember Me")
- **Refresh Token**: Valid for 7 days
- **Daily Rotation**: Without "Remember Me", token expires daily for security

### Password Reset Flow

1. User clicks "Forgot Password" on login page
2. Enters email address
3. Server generates a reset token and sends email via Resend
4. User clicks link in email, goes to `/reset-password?token=...`
5. Frontend validates token via `/api/auth/validate-reset-token`
6. User enters new password + confirmation
7. Password must meet requirements: 8+ chars, uppercase, lowercase, number, special char
8. Server hashes new PIN and stores it
9. User redirected to login

### Security Features

- PINs are hashed (never stored in plain text)
- Tokens use HMAC-SHA256 signing
- CORS protection
- Rate limiting (5 login attempts per 15 minutes)
- User ownership verification on all endpoints

### How `requireAuth()` Works

Every API route calls `requireAuth(request)` which:
1. Gets the `auth_token` cookie
2. Verifies the JWT signature
3. Checks the token hasn't expired
4. Verifies the user still exists in database
5. Returns the user ID

---

## Features In Detail

### 1. Daily Streak System

**How it works:**
- Every day you complete at least 80% of your tasks, your streak goes up by 1
- If you miss a day, streak resets to 0
- You can use a "streak freeze" (shield icon) to protect your streak when you miss a day
- Streak freezes cost XP to activate
- You earn free streak freezes at certain XP milestones

**Streak calculation** (`lib/streak-calculator.ts`):
- Uses UTC dates to avoid timezone issues
- Checks if last completion was today, yesterday, or older
- If today: no change
- If yesterday: increment streak
- If older: reset to 1

### 2. Focus Timer

**How it works:**
- 25-minute work sessions (configurable)
- 5-minute short breaks between sessions
- 15-minute long breaks after 4 sessions
- Timer persists in localStorage (survives page refresh)
- Timer continues when you switch apps
- Minimizes to a floating widget in bottom-right corner
- Cross-tab sync via StorageEvent

**Timer states:**
- `idle` → Not started
- `running` → Currently counting down
- `paused` → Paused
- `break` → On a break

### 3. Weekly Planner

**How it works:**
- Generates a 7-day plan based on your goals
- Static goals: Stay on their preferred days only
- Dynamic goals: Distributed across available days
- Blocks can be dragged and dropped to reorder
- Click a block to start a focus timer
- View past weeks (read-only mode)

**Block types:**
- Goal blocks (from your goals)
- Schedule blocks (recurring events like classes)
- Custom blocks (manually added)

### 4. AI Insights

**How it works:**
The AI analysis (`lib/ai-analysis.ts`) looks at your data and finds patterns:

**Insights:**
- Peak productivity hours (when you work best)
- Best days of the week
- Session quality trends
- Mood-productivity correlation

**Predictions:**
- Goal completion probability
- Streak loss risk
- Burnout detection
- Weekly completion forecast

**Health Scores:**
- Each goal gets a score (0-100)
- Factors: streak length, completion rate, time since last work
- Recommendations for improvement

### 5. Mood Tracking

**How it works:**
- 5 mood levels: Terrible, Bad, Okay, Good, Great
- Optional energy level (1-5)
- Optional note
- Recorded once per day
- Shows mood history and trends
- AI uses mood data for better predictions

### 6. Quests

**Daily Quests:**
- Auto-generated each day
- Examples: "Complete 3 focus sessions", "Check in today", "Work on a goal"
- Rewards XP on completion

**Mastery Quests:**
- Longer-term challenges
- Examples: "7-day streak", "Complete 10 goals"
- Bigger XP rewards

### 7. Achievement System

**4 Tiers:**
- Bronze: First collaboration, first win
- Silver: 10 wins, flawless submissions, quick solvers
- Gold: 50 wins, 5 perfect scores, speed racer
- Platinum: 100 wins, 30+ day streaks, dedicated member

**12+ Achievement Types:**
- First Collaboration, First Win
- 10 Wins, 50 Wins, 100 Wins
- Perfect Score, Speed Demon
- Consistency King, Streak Master

### 8. Collaboration System

**5-Stage Workflow:**
1. **Create**: Invite another user
2. **Submit**: Both submit solutions
3. **Review**: Rate each submission (1-5 on Readability, Robustness, Simplicity)
4. **Compare**: See solutions side-by-side
5. **Decide**: Pick a winner, record learnings

### 9. Social Features

**Friend System:**
- Search users by name or email
- Send friend requests
- Accept or decline requests
- View friends list

**Leaderboard:**
- Top 50 users by collaboration count
- Shows wins, scores, improvement

### 10. Data Export/Import

**JSON Export:**
- Exports all your data (goals, habits, sessions, etc.)
- Download as `.json` file
- Can import back later

**CSV Export:**
- Goals list as CSV
- Focus sessions as CSV

**iCal Export:**
- Export weekly blocks to calendar
- Compatible with Google Calendar, Apple Calendar

### 11. PWA (Installable App)

**Features:**
- Install on phone like a native app
- Works offline (cached pages)
- Push notifications (daily reminders)
- Background sync

---

## Theme System

### Built-in Themes
- Light mode
- Dark mode
- Auto (follows system setting)

### Color Customization
- **Primary accent**: 9 presets + custom hue slider
- **Secondary color**: 8 presets (Slate, Warm, Cool Blue, Rose, Mint, Lavender, Sand)
- Saved to localStorage, persists across sessions

### How It Works
- Uses `next-themes` for light/dark switching
- Custom colors injected via `<style>` tag with CSS variables
- `ThemeInitializer` component restores saved colors on page load

---

## Error Handling

### Centralized Errors (`lib/api-errors.ts`)

All API errors use these classes:
- `ValidationError` (400) - Bad request data
- `AuthenticationError` (401) - Not logged in
- `AuthorizationError` (403) - No permission
- `NotFoundError` (404) - Resource doesn't exist
- `ConflictError` (409) - Data conflict
- `RateLimitError` (429) - Too many requests
- `ServerError` (500) - Internal server error

### Shared API Handler (`withApiHandler()`)

Routes can use `withApiHandler()` wrapper for consistent error responses:
```typescript
import { withApiHandler } from '@/lib/api-errors'
export const POST = withApiHandler(async (req) => { ... })
```

### Request Validation (`lib/validations/`)

Zod schemas validate all request bodies:
- `auth.ts` - Login, register, forgot/reset password
- `goals.ts` - Create/update goals
- `todos.ts` - Create/update todos, create/update blocks

### Frontend Error Handling
- Error boundaries catch component crashes
- `SectionWrapper` shows fallback UI if a section fails
- Toast notifications for user feedback
- Loading skeletons while data loads

---

## File Structure

```
daily-schedule-app/
├── app/                          # Next.js pages
│   ├── api/                      # API routes (30+ endpoints)
│   │   ├── auth/                 # Login, logout, password reset
│   │   ├── blocks/               # Daily blocks CRUD
│   │   ├── goals/                # Goals CRUD
│   │   ├── focus-sessions/       # Focus timer tracking
│   │   ├── habits/               # Habits CRUD
│   │   ├── exams/                # Exams CRUD
│   │   ├── quests/               # Quests + completion
│   │   ├── achievements/         # Achievement tracking
│   │   ├── collaborations/       # Collaboration lifecycle
│   │   ├── friendships/          # Friend requests
│   │   ├── users/                # User management
│   │   │   ├── profile/route.ts  # User profile
│   │   │   ├── leaderboard/route.ts # Top 50 users
│   │   │   ├── history/route.ts  # Activity history
│   │   │   └── delete/route.ts   # Account deletion
│   │   ├── notifications/        # Real-time notifications
│   │   ├── search/               # User search
│   │   ├── analytics/            # Performance data
│   │   ├── stats/                # Statistics
│   │   ├── weekly-plan/          # Plan generation
│   │   ├── external-plans/       # Plan import
│   │   ├── schedule/             # Schedule items
│   │   ├── subgoals/             # Subtasks
│   │   ├── todos/                # Quick tasks
│   │   ├── moods/                # Mood entries
│   │   ├── prayer-times/         # Prayer schedule
│   │   ├── learning-paths/       # Language learning
│   │   ├── technical-courses/    # Online courses
│   │   ├── translation-task/     # Translation tasks
│   │   ├── daily-streak/         # Streak tracking
│   │   ├── global-streak/        # Global streak
│   │   ├── reset-streaks/        # Reset streaks
│   │   ├── lifecycle/            # Check-in sync
│   │   ├── settings/             # User settings
│   │   ├── snapshots/            # Backup/restore
│   │   └── health/               # Health check
│   ├── page.tsx                  # Dashboard (home)
│   ├── focus/page.tsx            # Focus timer page
│   ├── analytics/page.tsx        # Analytics dashboard
│   ├── goals/page.tsx            # Goals list
│   ├── week/page.tsx             # Weekly planner
│   ├── settings/page.tsx         # Settings
│   ├── stats/page.tsx            # Statistics
│   ├── achievements/page.tsx     # Achievements
│   ├── social/page.tsx           # Social hub
│   ├── leaderboard/page.tsx      # Leaderboard rankings
│   ├── profile/page.tsx          # User profile
│   ├── plans/page.tsx            # Plans list
│   ├── plans/[planId]/page.tsx   # Plan detail
│   ├── collaborations/page.tsx   # Collaborations list
│   ├── collaborations/[collabId]/page.tsx # Collaboration detail
│   ├── login/page.tsx            # Login page
│   ├── forgot-password/page.tsx  # Forgot password
│   ├── reset-password/page.tsx   # Reset password
│   ├── widget/page.tsx           # Compact widget view
│   └── layout.tsx                # Root layout
├── components/                   # React components
│   ├── planner/                  # Planner components
│   │   ├── TodaysFocus.tsx       # Today's tasks
│   │   ├── WeeklyPlanner.tsx     # Weekly view
│   │   ├── WeekNavigation.tsx    # Week prev/next
│   │   ├── PlanningWizard.tsx    # Plan generator
│   │   ├── SmartRescheduler.tsx  # Reschedule missed blocks
│   │   ├── DraggableBlockList.tsx # Drag-drop blocks
│   │   ├── SwipeableBlock.tsx    # Touch gestures
│   │   ├── ProgressInsights.tsx  # Progress stats
│   │   ├── PlanBrowser.tsx       # Plan tree browser
│   │   ├── PlanTaskCard.tsx      # Plan task display
│   │   ├── FocusTimer.tsx        # Focus timer for planner
│   │   └── WeeklyReview.tsx      # Weekly review form
│   ├── notifications/            # Social components
│   │   ├── NotificationCenter.tsx # Notification dropdown
│   │   └── UserDiscovery.tsx     # User search + friends
│   ├── collaboration/            # Collaboration components
│   │   ├── SubmissionForm.tsx    # Submit solution
│   │   ├── RatingForm.tsx        # Rate submission
│   │   ├── SubmissionComparison.tsx # Compare solutions
│   │   └── DecisionForm.tsx      # Pick winner
│   ├── goals/                    # Goal components
│   │   ├── GoalForm.tsx          # Goal creation form
│   │   ├── GoalCard.tsx          # Goal display card
│   │   ├── GoalManagement.tsx    # Goal management
│   │   ├── GoalTemplates.tsx     # Goal templates
│   │   └── SubTasksSection.tsx   # Subtasks within goals
│   ├── exam/                     # Exam components
│   │   └── ExamComponents.tsx    # Exam form and display
│   ├── todo/                     # Todo components
│   │   └── TodoComponents.tsx    # Todo form and display
│   ├── ui/                       # Reusable UI components
│   │   ├── Card.tsx              # Card wrapper
│   │   ├── DataExport.tsx        # Export dropdown
│   │   ├── EmptyState.tsx        # Empty state display
│   │   ├── ProgressBar.tsx       # Progress bar
│   │   ├── Skeleton.tsx          # Loading skeleton
│   │   ├── StreakBadge.tsx       # Streak badge
│   │   ├── StreakReward.tsx      # Streak reward animation
│   │   ├── Touchable.tsx         # Touch button with haptics
│   │   └── index.tsx             # Barrel exports
│   ├── shared/                   # Shared components
│   │   └── LoadingStates.tsx     # Loading state components
│   ├── NavigationBar.tsx         # Desktop top nav
│   ├── BottomNav.tsx             # Mobile bottom nav
│   ├── UniversalFocusTimer.tsx   # Floating focus timer
│   ├── DailyCheckIn.tsx          # Daily check-in
│   ├── DailyStreakCard.tsx       # Streak display
│   ├── SectionWrapper.tsx        # Section container
│   ├── AIInsights.tsx            # AI analysis display
│   ├── GoalForm.tsx              # Goal creation form
│   ├── GoalShare.tsx             # Goal sharing
│   ├── MoodSelector.tsx          # Mood picker
│   ├── MoodHistory.tsx           # Mood trends
│   ├── QuestPanel.tsx            # Quest display
│   ├── QuestCard.tsx             # Individual quest
│   ├── HabitSection.tsx          # Habits list
│   ├── HabitTemplatesLibrary.tsx # Habit templates
│   ├── ExamCountdownSection.tsx  # Exam countdown
│   ├── TechnicalCoursesSection.tsx # Courses
│   ├── LanguageLearningSection.tsx # Language learning
│   ├── ScheduleEditor.tsx        # Schedule editor
│   ├── ScheduleSection.tsx       # Schedule display
│   ├── PrayerTimesSection.tsx    # Prayer times
│   ├── QuickAddFloatingBar.tsx   # Quick-add FAB
│   ├── QuickAddModal.tsx         # Quick-add modal
│   ├── ThemeToggle.tsx           # Theme switch
│   ├── ThemeCustomizer.tsx       # Color customizer
│   ├── ThemeInitializer.tsx      # Restores saved theme
│   ├── ThemeScheduler.tsx        # Auto theme scheduling
│   ├── StreakFreezeModal.tsx     # Streak freeze UI
│   ├── StreakMilestones.tsx      # Milestone celebrations
│   ├── DailyAchievements.tsx     # 20-badge system
│   ├── SnapshotManager.tsx       # Backup/restore
│   ├── CalendarExport.tsx        # iCal export
│   ├── EmailDigest.tsx           # Weekly digest
│   ├── OnboardingFlow.tsx        # Welcome tour
│   ├── ReorderProvider.tsx       # Drag-drop context
│   ├── DailyAchievements.tsx     # Achievement display
│   ├── AnalyticsDashboard.tsx    # Analytics charts
│   ├── DashboardGrid.tsx         # Dashboard layout
│   ├── DashboardSections.tsx     # Dashboard sections
│   ├── DayArc.tsx                # Day arc visualization
│   ├── ContributionGraph.tsx     # GitHub-style contribution graph
│   ├── TodoListSection.tsx       # Todo list section
│   ├── MotivationalQuote.tsx     # Daily motivational quote
│   ├── MilestoneToast.tsx        # Milestone celebration toast
│   ├── ProgressMilestones.tsx    # Progress milestones
│   ├── MarginDoodles.tsx         # Decorative margin doodles
│   ├── WildflowerBloom.tsx       # Wildflower bloom animation
│   ├── ParchmentWrapper.tsx      # Parchment-style wrapper
│   ├── PageTransition.tsx        # Page transition animation
│   ├── ClientOnly.tsx            # Client-only wrapper
│   ├── ErrorBoundary.tsx         # Error boundary
│   ├── EmptyState.tsx            # Empty state display
│   ├── Skeleton.tsx              # Loading skeleton
│   ├── FocusTimer.tsx            # Full-page focus timer
│   ├── FocusTimerWrapper.tsx     # Focus timer wrapper
│   ├── Portal.tsx                # React portal
│   ├── ThemeProvider.tsx         # Theme context provider
│   └── KeyboardShortcutsProvider.tsx # Keyboard shortcuts
├── hooks/                        # Custom React hooks
│   ├── useXP.tsx                 # XP system (20 levels)
│   ├── useCelebrations.tsx       # Confetti effects
│   ├── useKeyboardShortcuts.tsx  # Keyboard shortcuts
│   ├── useAccessibility.tsx      # Accessibility utils
│   ├── usePWA.tsx                # Push notifications
│   ├── useOfflineQueue.tsx       # Offline action queue
│   ├── useTimezone.tsx           # Timezone handling
│   ├── useAutoRefresh.ts         # Auto-refresh data
│   └── useHaptics.ts            # Haptic feedback
├── lib/                          # Business logic
│   ├── auth.ts                   # JWT authentication
│   ├── api-errors.ts             # Error handling classes
│   ├── prisma.ts                 # Prisma client
│   ├── ai-analysis.ts            # AI pattern analysis
│   ├── streak-calculator.ts      # Streak calculation
│   ├── rate-limit.ts             # Rate limiting
│   ├── rateLimit.ts              # Rate limiting (alt)
│   ├── email-service.ts          # Email sending
│   ├── export.ts                 # JSON/CSV export
│   ├── ical-export.ts            # Calendar export
│   ├── constants.ts              # App constants
│   ├── utils.ts                  # Utility functions
│   ├── sounds.ts                 # Sound effects
│   ├── milestones.ts             # Milestone definitions
│   ├── prayer-api.ts             # Prayer times API
│   ├── audit.ts                  # Audit logging
│   ├── data.ts                   # Re-exports services
│   └── services/                 # Business logic per feature
│       ├── achievements.ts       # Achievement system
│       ├── activity.ts           # Activity logging
│       ├── analytics.ts          # Performance analytics
│       ├── collaborations.ts     # Collaboration lifecycle
│       ├── exam.ts               # Exam management
│       ├── external-plans.ts     # Plan import
│       ├── friendships.ts        # Friend requests
│       ├── goal-lifecycle.ts     # Goal lifecycle
│       ├── goals.ts              # Goal CRUD
│       ├── habit.ts              # Habit management
│       ├── learning.ts           # Learning paths
│       ├── notifications.ts      # Notification system
│       ├── prayer.ts             # Prayer times
│       ├── schedule.ts           # Schedule items
│       ├── search.ts             # User search
│       ├── streaks.ts            # Streak service
│       ├── todo.ts               # Todo management
│       └── users.ts              # User profiles
├── lib/planner/                  # Weekly plan generator
│   ├── index.ts                  # Plan generation
│   ├── adaptive-planner.ts       # Smart planning
│   ├── priority-calculator.ts    # Task priorities
│   └── recovery-detector.ts      # Missed task detection
├── prisma/
│   └── schema.prisma             # Database schema (32 models)
├── public/                       # Static files
│   ├── manifest.json             # PWA manifest
│   ├── sw.js                     # Service worker
│   └── logo.svg                  # App logo
├── audit-output/                 # Audit results
├── .copilot/                     # Session history
├── middleware.ts                  # Next.js middleware
├── next.config.js                # Next.js config
├── tailwind.config.ts            # Tailwind config
├── tsconfig.json                 # TypeScript config
├── package.json                  # Dependencies
├── CLAUDE.md                     # Project overview
├── CONTEXT.md                    # Feature context
├── GETTING_STARTED.md            # User guide
├── TESTING_STRATEGY.md           # Testing guide
├── QUICK_REFERENCE.md            # Security quick ref
├── SECURITY_AUDIT_REPORT.md      # Security audit
└── security-remediation-guide.md # Security fixes
```

---

## How Each Feature Works

### Streak Calculation

When you complete a task:
1. Record the completion timestamp in database
2. `lib/streak-calculator.ts` checks:
   - If last completion was today → no change
   - If last completion was yesterday → streak + 1
   - If older → streak resets to 1
3. Update `longestStreak` if new streak is longer
4. Frontend listens for `blockCompleted` event and refreshes streak display

### Focus Timer Persistence

When you start a timer:
1. Timer state saved to `localStorage`:
   - `focus-timer-state`: `{ timeLeft, isRunning, isBreak, sessionCount }`
   - `focus-timer-end-time`: Calculated end time (for accuracy)
2. When you navigate away, timer keeps running in background
3. When you come back, `UniversalFocusTimer` reads from localStorage
4. If you have multiple tabs, `StorageEvent` syncs state across tabs

### Weekly Plan Generation

When you click "Generate Plan":
1. Fetch your goals with their `preferredDays` and `isDynamic` flag
2. For static goals: Place on their preferred days only
3. For dynamic goals: Distribute across available days
4. Consider cognitive load (don't overload any day)
5. Create `DailyBlock` records for each day
6. Return the 7-day plan

### Collaboration Workflow

1. **Create**: User A invites User B
   - Creates `Collaboration` record
   - Creates `Notification` for User B

2. **Submit**: Both users submit solutions
   - Creates `Submission` records
   - Updates collaboration status to `pending_review`

3. **Review**: Both rate each other's submissions
   - Creates `SubmissionRating` records
   - Calculates average scores per dimension

4. **Compare**: View solutions side-by-side
   - Shows scores and comments

5. **Decide**: Pick a winner
   - Creates `CollaborationDecision` record
   - Updates winner's XP
   - Checks for achievement unlocks
   - Creates notification

### AI Analysis

`lib/ai-analysis.ts` analyzes your data:

1. **Time Patterns**: When do you work best?
   - Looks at focus session timestamps
   - Finds peak hours (most sessions)
   - Finds best days (most completions)

2. **Session Quality**: How good are your focus sessions?
   - Average session duration
   - Completion rate per session
   - Optimal session length

3. **Goal Health**: How healthy are your goals?
   - Streak length factor
   - Completion rate factor
   - Time since last work factor
   - Deadline proximity factor

4. **Predictions**: What will happen?
   - Goal completion probability (based on current pace)
   - Streak loss risk (based on time since last work)
   - Burnout detection (based on session frequency)

### Notification System

When something happens (friend request, collaboration update, etc.):
1. API creates a `Notification` record
2. Frontend polls `/api/notifications` every 10 seconds
3. New notifications show as a badge on the bell icon
4. Click bell to see notification center
5. Mark as read or mark all as read

---

## Environment Variables

| Variable | What It Does | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `JWT_SECRET` | Secret key for signing JWT tokens | Yes |
| `ACCESS_PIN` | Default PIN for new users | Yes |
| `NEXT_PUBLIC_APP_URL` | App URL (http://localhost:3000) | Yes |
| `RESEND_API_KEY` | For sending emails (optional) | No |

---

## Testing

Run integration tests:
```bash
npm run test
```

Tests are in `tests/integration/` and cover:
- Authentication flow
- Goal CRUD operations
- Streak calculation
- Focus session tracking
- Collaboration workflow

---

## Deployment

### Vercel (Production)

1. Push to GitHub
2. Connect repo to Vercel
3. Set environment variables in Vercel dashboard
4. Deploy automatically on push

### Important Notes

- Database must be accessible from Vercel (use Neon or similar)
- Set `NEXT_PUBLIC_APP_URL` to your production URL
- Rotate `JWT_SECRET` before production
- Enable HTTPS

---

## Common Issues & Solutions

### "I can't login"
- Check if email + PIN are correct
- Make sure database is running
- Check `JWT_SECRET` is set in `.env`

### "My streak reset unexpectedly"
- Streaks use UTC dates
- If you completed after midnight UTC, it counts as next day
- Check `StreakSettings` for completion rate requirements

### "Timer disappears on refresh"
- Timer should persist in localStorage
- Check if browser allows localStorage
- Try clearing cache and re-login

### "Data doesn't sync across devices"
- All data is stored in database (not localStorage)
- Check if API calls are succeeding
- Look for network errors in browser console

### "Build fails"
- Run `npx prisma generate` to regenerate Prisma client
- Make sure all environment variables are set
- Check TypeScript errors: `npx tsc --noEmit`

---

## Security Notes

- All API routes use `requireAuth()` for authentication
- User ownership is verified on all data operations
- PINs are hashed with bcrypt
- JWT tokens expire after 1 hour (or 30 days with "Remember Me")
- Rate limiting prevents brute force attacks
- CORS is configured for production domains
- Secrets are never committed to git

---

## Credits

Built with:
- Next.js 16 (React framework)
- Prisma (database ORM)
- PostgreSQL (database)
- Tailwind CSS (styling)
- jose (JWT library)
- Recharts (charts)
- Framer Motion (animations)
- dnd-kit (drag and drop)
- Resend (email service)

---

*This documentation covers the complete codebase as of June 2026.*
