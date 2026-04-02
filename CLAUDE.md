# Daily Tracking App: Graduation Project 2026

## Project Overview

- **Goal**: A personal tracking application to manage academic and personal goals leading to graduation in July 2026, with external plan integration, multi-user collaboration, and gamification.

- **Status**: ✅ Phase 8 Complete - All core & enhancement features delivered. Production-ready.

- **Tech Stack**: Node.js (Backend), React (Frontend), Next.js 16, TypeScript, Tailwind CSS, PostgreSQL, Prisma ORM.



## Environment & Constraints

- **Hardware**: Windows PowerShell / 6GB VRAM (Local).
- **Database**: PostgreSQL (Neon cloud).
- **Deployment**: Vercel (Production).
- **Context**: All phases complete. Session history preserved in checkpoints/.



## System Architecture

- **Core Models**: User, Goal, DailyBlock, Todo, Snapshot
- **Collaboration Models**: ExternalPlan, PlanWeek, PlanProject, PlanTask, Collaboration, Submission, CollaborationDecision
- **Enhancement Models**: Notification, Friendship, Message
- **Relationships**: User → Tasks, Plans, Collaborations, Submissions, Friends, Notifications

## Coding Standards

- **Architecture**: Modular React components, service layer pattern, API routes.
- **Style**: TypeScript strict mode, ES modules, functional components with hooks.
- **Error Handling**: Centralized `lib/api-errors.ts` with 6 custom error classes.
- **Security**: JWT authentication, user ownership verification on all endpoints.



## Key Commands

- **Install**: `npm install`
- **Dev**: `npm run dev`
- **Build**: `npm run build`
- **Test**: `npm run test` (integration tests in tests/integration/)
- **Migrations**: `npx prisma migrate dev --name <name>`
- **Regenerate Client**: `npx prisma generate`



## Features Implemented

### Core (Phases 1-7)
✅ Plan Import (8-week curriculum, 280+ tasks)
✅ Plan Visualization (tree browser, task cards)
✅ Two-User Collaboration (pairings, submissions, ratings, winner selection)
✅ Multi-User Authentication (JWT, profiles, leaderboards)

### Enhancements (Phase 8)
✅ Notification System (real-time polling, 5 types)
✅ User Search & Discovery (search, top performers, activity filtering)
✅ Social Features (friends, requests, social hub)
✅ Advanced Analytics (win rates, scores, trends)
✅ Tier Achievements (Bronze/Silver/Gold/Platinum, 12+ types)

## Critical Routes

- `/api/notifications` - Notification CRUD
- `/api/search` - User search & discovery
- `/api/friendships` - Friend management
- `/api/analytics` - Performance analytics
- `/api/achievements` - Achievement tracking
- `/api/collaborations` - Collaboration lifecycle
- `/api/external-plans` - Plan management

## Documentation
- See `TESTING_STRATEGY.md` for testing guide
- See `CONTEXT.md` for detailed feature list
- Session history in `.copilot/session-state/checkpoints/`

