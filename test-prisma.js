const { PrismaClient } = require('./node_modules/@prisma/client')
const prisma = new PrismaClient()

async function test() {
  try {
    console.log('Testing MoodEntry...')
    const moodCount = await prisma.moodEntry.count()
    console.log('MoodEntry count:', moodCount)

    console.log('Testing WeeklyPlan...')
    const planCount = await prisma.weeklyPlan.count()
    console.log('WeeklyPlan count:', planCount)

    console.log('Testing FocusSession...')
    const sessionCount = await prisma.focusSession.count()
    console.log('FocusSession count:', sessionCount)

    console.log('Testing DailyBlock...')
    const blockCount = await prisma.dailyBlock.count()
    console.log('DailyBlock count:', blockCount)

    console.log('All queries passed!')
  } catch (e) {
    console.error('ERROR:', e.message)
    console.error('Code:', e.code)
    console.error('Meta:', JSON.stringify(e.meta, null, 2))
  } finally {
    await prisma.$disconnect()
  }
}

test()
