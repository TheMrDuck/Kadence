# Database Rebuild Plan: Consolidating Feature Bloat

This document outlines the roadmap for migrating the database away from hardcoded, feature-specific models toward a generic, scalable tracking system, per Phase 4 of the Rebuild Plan.

## 1. Current Schema Metrics
- **Current model count:** 39 models
- **Current enum count:** 6 enums (`GoalType`, `CognitiveLoad`, `GoalStatus`, `ProgressType`, `PlanStatus`, `BlockType`)

## 2. Core Models (Keep Untouched)
These form the backbone of the OS and do not need schema-level restructuring right now:
- `User`, `UserSettings`
- `Goal`, `SubGoal`
- `WeeklyPlan`, `DailyBlock`, `WeekTemplate`
- `TodoItem`
- `FocusSession`
- `ActivityLog`
- `Notification`
- `Collaboration`, `Submission`, `CollaborationDecision`
- `Friendship`, `Message`
- `GlobalStreak`, `DailyCompletion`

## 3. Models Overlapping in Purpose (To be Merged)
The following tables solve the exact same problem: "Tracking daily progress and streaks for an external activity".
- **External Courses:** `TechnicalCourse`, `TechnicalCourseProgress`, `TechnicalCourseStreak`
- **Language Apps:** `LearningPath`, `LearningStreak`
- **Daily Fixed Tasks:** `TranslationTask`
- **Gamification Tasks:** `Quest`, `QuestCompletion`

## 4. Models That Should be Generic (Optional/Niche)
- `PrayerTime`: Highly specific to one use-case. Should be stored as a cached JSON blob in a setting or external cache rather than a normalized relational table per user.
- `ScheduleItem` / `Exam`: Useful, but could be unified under a generic `CalendarEvent` or `Milestone` model if desired later.

## 5. Proposed New Generic Model Structure
We will replace the 6 external learning models with two generic models:

```prisma
model TrackableItem {
  id          String   @id @default(cuid())
  userId      String
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  type        String   // "COURSE", "LANGUAGE", "DAILY_TASK"
  name        String   // "Python Capstone", "Busuu - Italian"
  platform    String?  // "Coursera", "Busuu"
  url         String?
  targetValue Float?   // Total modules, or 100 for percentages
  unit        String?  // "modules", "sentences", "%"
  metadata    Json?    // Any extra specific data
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  progressLogs TrackableLog[]
  streak       TrackableStreak?

  @@index([userId, type])
}

model TrackableLog {
  id              String        @id @default(cuid())
  trackableItemId String
  trackableItem   TrackableItem @relation(fields: [trackableItemId], references: [id], onDelete: Cascade)
  value           Float         // Progress value logged
  note            String?
  createdAt       DateTime      @default(now())

  @@index([trackableItemId, createdAt])
}

model TrackableStreak {
  id              String        @id @default(cuid())
  trackableItemId String        @unique
  trackableItem   TrackableItem @relation(fields: [trackableItemId], references: [id], onDelete: Cascade)
  userId          String
  user            User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  currentStreak   Int           @default(0)
  longestStreak   Int           @default(0)
  lastCompletedAt DateTime?
  updatedAt       DateTime      @updatedAt

  @@index([userId])
}
```

## 6. Migration Steps
1. **Schema Update:** Add the three new `Trackable` models to `schema.prisma`. **Do not delete the old models yet.**
2. **Prisma Generation:** Run `npx prisma db push` (or `migrate dev`) to create the new tables.
3. **Data Script:** Write an adapter script (e.g., `scripts/migrate-learning-data.ts`) to read all existing rows from `TechnicalCourse`, `LearningPath`, and `TranslationTask`, transforming and inserting them into the new `TrackableItem` table.
4. **App Refactor:** Update the frontend components (`LanguageLearningSection.tsx`, `TechnicalCoursesSection.tsx`) and API routes to read/write from `TrackableItem` instead of the old tables.
5. **Final Cleanup:** Once the app runs flawlessly on the new models, write a final migration to `DROP` the old 6 models from the database and remove their Prisma definitions.

## 7. Data Backup Plan
- Export a snapshot of the PostgreSQL database using `pg_dump` before running the data migration script.
- Ensure the Neon platform has point-in-time recovery (PITR) enabled.

## 8. Rollback Plan
- Because we are writing to *new* tables first, a rollback simply involves pointing the components back to the old Prisma models (which are untouched) and running `prisma db push` on the previous commit.

## 9. Risk Level
- **Phase 1 (Adding tables):** Low Risk. Non-destructive.
- **Phase 2 (Data Migration Script):** Medium Risk. Requires careful type mapping.
- **Phase 3 (App Refactor):** High Risk. Touches multiple UI components and API routes. Needs thorough testing.
- **Phase 4 (Deleting old tables):** High Risk. Destructive, permanent action.

## 10. Conclusion
This consolidation will reduce the database schema from 39 models to 36 models, removing highly rigid, use-case-specific tables in favor of a tracking engine that allows the user to track *anything* (a new course, reading a book, daily pushups) without requiring a new database migration.
