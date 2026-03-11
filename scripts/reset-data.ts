import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('🗑️  Resetting all user data...')

    // Get all users (we'll reset data for all users)
    const users = await prisma.user.findMany()
    console.log(`Found ${users.length} user(s)`)

    for (const user of users) {
        console.log(`\n📱 Resetting data for user: ${user.email}`)

        // Delete in order respecting foreign keys
        await prisma.activityLog.deleteMany({ where: { userId: user.id } })
        console.log('  ✓ Deleted activity logs')

        await prisma.subGoal.deleteMany({
            where: { goal: { userId: user.id } }
        })
        console.log('  ✓ Deleted subgoals')

        await prisma.dailyBlock.deleteMany({
            where: { weeklyPlan: { userId: user.id } }
        })
        console.log('  ✓ Deleted daily blocks')

        await prisma.weeklyPlan.deleteMany({ where: { userId: user.id } })
        console.log('  ✓ Deleted weekly plans')

        await prisma.goal.deleteMany({ where: { userId: user.id } })
        console.log('  ✓ Deleted goals')

        await prisma.todoItem.deleteMany({ where: { userId: user.id } })
        console.log('  ✓ Deleted todos')

        await prisma.habit.deleteMany({ where: { userId: user.id } })
        console.log('  ✓ Deleted habits')

        await prisma.focusSession.deleteMany({ where: { userId: user.id } })
        console.log('  ✓ Deleted focus sessions')

        await prisma.globalStreak.deleteMany({ where: { userId: user.id } })
        console.log('  ✓ Deleted global streaks')

        await prisma.learningStreak.deleteMany({ where: { userId: user.id } })
        console.log('  ✓ Deleted learning streaks')

        await prisma.technicalCourseStreak.deleteMany({ where: { userId: user.id } })
        console.log('  ✓ Deleted technical course streaks')

        await prisma.technicalCourseProgress.deleteMany({ where: { userId: user.id } })
        console.log('  ✓ Deleted technical course progress')

        await prisma.technicalCourse.deleteMany({ where: { userId: user.id } })
        console.log('  ✓ Deleted technical courses')

        await prisma.learningPath.deleteMany({ where: { userId: user.id } })
        console.log('  ✓ Deleted learning paths')

        await prisma.exam.deleteMany({ where: { userId: user.id } })
        console.log('  ✓ Deleted exams')

        await prisma.prayerTime.deleteMany({ where: { userId: user.id } })
        console.log('  ✓ Deleted prayer times')

        await prisma.scheduleItem.deleteMany({ where: { userId: user.id } })
        console.log('  ✓ Deleted schedule items')

        await prisma.translationTask.deleteMany({ where: { userId: user.id } })
        console.log('  ✓ Deleted translation tasks')

        await prisma.userSettings.deleteMany({ where: { userId: user.id } })
        console.log('  ✓ Deleted user settings')

        // Note: We keep the User record itself, just reset all their data
    }

    // Also reset any data for 'default-user' which might be used without proper auth
    const defaultUserId = 'default-user'
    
    await prisma.activityLog.deleteMany({ where: { userId: defaultUserId } })
    await prisma.subGoal.deleteMany({ where: { goal: { userId: defaultUserId } } })
    await prisma.dailyBlock.deleteMany({
        where: { weeklyPlan: { userId: defaultUserId } }
    })
    await prisma.weeklyPlan.deleteMany({ where: { userId: defaultUserId } })
    await prisma.goal.deleteMany({ where: { userId: defaultUserId } })
    await prisma.todoItem.deleteMany({ where: { userId: defaultUserId } })
    await prisma.habit.deleteMany({ where: { userId: defaultUserId } })
    await prisma.focusSession.deleteMany({ where: { userId: defaultUserId } })
    await prisma.globalStreak.deleteMany({ where: { userId: defaultUserId } })
    await prisma.learningStreak.deleteMany({ where: { userId: defaultUserId } })
    await prisma.technicalCourseStreak.deleteMany({ where: { userId: defaultUserId } })
    await prisma.technicalCourseProgress.deleteMany({ where: { userId: defaultUserId } })
    await prisma.technicalCourse.deleteMany({ where: { userId: defaultUserId } })
    await prisma.learningPath.deleteMany({ where: { userId: defaultUserId } })
    await prisma.exam.deleteMany({ where: { userId: defaultUserId } })
    await prisma.prayerTime.deleteMany({ where: { userId: defaultUserId } })
    await prisma.scheduleItem.deleteMany({ where: { userId: defaultUserId } })
    await prisma.translationTask.deleteMany({ where: { userId: defaultUserId } })
    await prisma.userSettings.deleteMany({ where: { userId: defaultUserId } })

    console.log('\n✅ All user data has been reset!')
    console.log('   - All goals, todos, habits deleted')
    console.log('   - All streaks reset to 0')
    console.log('   - All focus sessions deleted')
    console.log('   - All progress reset')
}

main()
    .catch((e) => {
        console.error('Error resetting data:', e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
