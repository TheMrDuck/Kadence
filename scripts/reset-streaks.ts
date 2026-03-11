import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('🔄 Resetting streaks, days, and totals for goals and learning paths...')

    const userId = 'default-user'

    // Reset goals - keep the goals but reset progress fields
    await prisma.goal.updateMany({
        where: { userId },
        data: {
            currentStreak: 0,
            longestStreak: 0,
            progressValue: 0,
            totalMinutes: 0,
        }
    })
    console.log('✓ Reset streaks and totals for all goals')

    // Reset subgoals
    await prisma.subGoal.updateMany({
        where: { goal: { userId } },
        data: {
            currentStreak: 0,
            completedAt: null,
        }
    })
    console.log('✓ Reset streaks for all subgoals')

    // Reset global streak
    await prisma.globalStreak.updateMany({
        where: { userId },
        data: {
            currentStreak: 0,
            longestStreak: 0,
        }
    })
    console.log('✓ Reset global streak')

    // Get all learning paths and reset their streaks
    const learningPaths = await prisma.learningPath.findMany({
        where: { userId },
        select: { id: true }
    })
    for (const lp of learningPaths) {
        await prisma.learningStreak.updateMany({
            where: { learningPathId: lp.id },
            data: {
                currentStreak: 0,
                longestStreak: 0,
                lastCompletedAt: null,
            }
        })
    }
    console.log('✓ Reset learning streaks')

    // Get all technical courses and reset their streaks
    const techCourses = await prisma.technicalCourse.findMany({
        where: { userId },
        select: { id: true }
    })
    for (const tc of techCourses) {
        await prisma.technicalCourseStreak.updateMany({
            where: { technicalCourseId: tc.id },
            data: {
                currentStreak: 0,
                longestStreak: 0,
                lastCompletedAt: null,
            }
        })
    }
    console.log('✓ Reset technical course streaks')

    // Reset technical course progress (completed modules)
    await prisma.technicalCourse.updateMany({
        where: { userId },
        data: {
            progress: 0,
            completedModules: 0,
        }
    })
    console.log('✓ Reset technical course progress')

    // Reset learning paths progress
    await prisma.learningPath.updateMany({
        where: { userId },
        data: {
            progress: 0,
        }
    })
    console.log('✓ Reset learning paths progress')

    // Reset focus sessions (clear all session data)
    await prisma.focusSession.deleteMany({
        where: { userId }
    })
    console.log('✓ Deleted all focus sessions')

    console.log('\n✅ All streaks, days, and totals have been reset to zero!')
}

main()
    .catch((e) => {
        console.error('Error:', e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
