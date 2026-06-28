import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting data migration to generic TrackableItem models...')

  // 1. Migrate Technical Courses
  const courses = await prisma.technicalCourse.findMany({
    include: {
      progressRecords: true,
      streaks: true
    }
  })

  let courseCount = 0
  for (const course of courses) {
    const trackable = await prisma.trackableItem.create({
      data: {
        userId: course.userId,
        type: 'COURSE',
        name: course.name,
        platform: course.platform,
        url: course.courseUrl,
        targetValue: course.totalModules > 0 ? course.totalModules : 100,
        unit: course.totalModules > 0 ? 'modules' : '%',
        metadata: {
            completedModules: course.completedModules
        },
        createdAt: course.createdAt,
        updatedAt: course.updatedAt,
      }
    })

    // Migrate Streak
    if (course.streaks.length > 0) {
      const streak = course.streaks[0]
      await prisma.trackableStreak.create({
        data: {
          trackableItemId: trackable.id,
          userId: course.userId,
          currentStreak: streak.currentStreak,
          longestStreak: streak.longestStreak,
          lastCompletedAt: streak.lastCompletedAt,
          updatedAt: streak.updatedAt,
        }
      })
    }

    // Migrate Progress Logs
    for (const record of course.progressRecords) {
      await prisma.trackableLog.create({
        data: {
          trackableItemId: trackable.id,
          value: record.progressSnapshot,
          createdAt: record.createdAt,
        }
      })
    }
    courseCount++
  }
  console.log(`Migrated ${courseCount} Technical Courses.`)

  // 2. Migrate Learning Paths
  const paths = await prisma.learningPath.findMany({
    include: {
      streaks: true
    }
  })

  let pathCount = 0
  for (const path of paths) {
    const trackable = await prisma.trackableItem.create({
      data: {
        userId: path.userId,
        type: 'LANGUAGE',
        name: path.name,
        platform: path.platform,
        targetValue: 100,
        unit: '%',
        metadata: {
            language: path.language
        },
        createdAt: path.createdAt,
        updatedAt: path.updatedAt,
      }
    })

    if (path.streaks.length > 0) {
      const streak = path.streaks[0]
      await prisma.trackableStreak.create({
        data: {
          trackableItemId: trackable.id,
          userId: path.userId,
          currentStreak: streak.currentStreak,
          longestStreak: streak.longestStreak,
          lastCompletedAt: streak.lastCompletedAt,
          updatedAt: streak.updatedAt,
        }
      })
    }

    // Add the current progress as a single log entry
    if (path.progress > 0) {
        await prisma.trackableLog.create({
            data: {
                trackableItemId: trackable.id,
                value: path.progress,
                note: 'Legacy progress migration'
            }
        })
    }
    pathCount++
  }
  console.log(`Migrated ${pathCount} Learning Paths.`)

  // 3. Migrate Translation Tasks
  const tasks = await prisma.translationTask.findMany()

  let taskCount = 0
  for (const task of tasks) {
    const trackable = await prisma.trackableItem.create({
      data: {
        userId: task.userId,
        type: 'DAILY_TASK',
        name: task.name,
        targetValue: task.targetCount,
        unit: 'sentences',
        createdAt: task.createdAt,
        updatedAt: task.updatedAt,
      }
    })

    await prisma.trackableStreak.create({
      data: {
        trackableItemId: trackable.id,
        userId: task.userId,
        currentStreak: task.currentStreak,
        longestStreak: task.longestStreak,
        lastCompletedAt: task.lastCompletedAt,
        updatedAt: task.updatedAt,
      }
    })

    if (task.isCompleted) {
        await prisma.trackableLog.create({
            data: {
                trackableItemId: trackable.id,
                value: task.targetCount,
                note: 'Legacy completion migration'
            }
        })
    }
    taskCount++
  }
  console.log(`Migrated ${taskCount} Translation Tasks.`)

  console.log('Data migration complete! Do NOT drop old tables until the UI is updated and tested.')
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
