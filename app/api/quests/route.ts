import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { startOfDay, subDays, addDays } from 'date-fns'
import { requireAuth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// Default quest templates
const DAILY_QUEST_TEMPLATES = [
    { title: 'Morning Focus', description: 'Open the Focus page and start a 25-minute timer. Stay focused until it rings — the timer tracks your session automatically.', type: 'daily', difficulty: 'easy', xpReward: 15, category: 'focus', requirement: 'focus_25min' },
    { title: 'Deep Work Hour', description: 'Start a 60-minute focus session from the Focus page. This is your deep work block — pick one important task and commit to it.', type: 'daily', difficulty: 'hard', xpReward: 40, category: 'focus', requirement: 'focus_60min' },
    { title: 'Double Down', description: 'Complete two separate focus sessions today. Open the Focus page, finish one session, take a break, then start another.', type: 'daily', difficulty: 'medium', xpReward: 25, category: 'focus', requirement: 'focus_2sessions' },
    { title: 'Early Bird', description: 'Check in before 9 AM. Open the app and tap the check-in button before 9:00 AM to lock in your streak.', type: 'daily', difficulty: 'easy', xpReward: 10, category: 'learning', requirement: 'early_checkin' },
    { title: 'Streak Keeper', description: 'Check in today to keep your streak alive. Open the app and tap the check-in button — it only takes a second.', type: 'daily', difficulty: 'easy', xpReward: 10, category: 'learning', requirement: 'check_in' },
    { title: 'Mood Tracker', description: 'Log how you are feeling today. Go to the mood section and select or describe your current mood — the system will track patterns over time.', type: 'daily', difficulty: 'easy', xpReward: 5, category: 'health', requirement: 'log_mood' },
    { title: 'Water Break', description: 'Log your water intake today. Open the habits section and mark your water intake as done — aim for 8 glasses throughout the day.', type: 'daily', difficulty: 'easy', xpReward: 10, category: 'health', requirement: 'habit_water' },
    { title: 'Move Your Body', description: 'Log 30 minutes of exercise in the habits section. Any movement counts — walking, stretching, gym, or sports.', type: 'daily', difficulty: 'medium', xpReward: 20, category: 'health', requirement: 'exercise_30min' },
]

const MASTERY_QUEST_TEMPLATES = [
    { title: 'Week Warrior', description: 'Check in every day for 7 days in a row. The system tracks your daily streak — just open the app and check in each day.', type: 'mastery', difficulty: 'hard', xpReward: 100, category: 'learning', requirement: 'check_in_7days', targetCount: 7 },
    { title: 'Focus Master', description: 'Complete 10 focus sessions total. Start sessions from the Focus page — each completed session counts toward this mastery quest.', type: 'mastery', difficulty: 'medium', xpReward: 50, category: 'focus', requirement: 'focus_sessions_10', targetCount: 10 },
    { title: 'Marathon Learner', description: 'Accumulate 300 minutes (5 hours) of total focus time. Each focus session adds to your total — the system tracks it automatically.', type: 'mastery', difficulty: 'hard', xpReward: 80, category: 'focus', requirement: 'focus_300min', targetCount: 300 },
    { title: 'Habit Builder', description: 'Complete your daily habits for 14 days. Mark habits as done each day in the habits section — consistency is the key.', type: 'mastery', difficulty: 'hard', xpReward: 75, category: 'learning', requirement: 'habits_14days', targetCount: 14 },
    { title: 'Consistency King', description: 'Maintain a 30-day streak. Check in every single day for a month — the system will track and celebrate your consistency.', type: 'mastery', difficulty: 'hard', xpReward: 150, category: 'learning', requirement: 'streak_30days', targetCount: 30 },
]

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const searchParams = request.nextUrl.searchParams
        const type = searchParams.get('type') // "daily" or "mastery"

        const whereClause: { userId: string; isActive: boolean; type?: string } = { userId, isActive: true }
        if (type) whereClause.type = type

        const quests = await prisma.quest.findMany({
            where: whereClause,
            include: {
                completions: {
                    orderBy: { completedAt: 'desc' },
                    take: 10,
                },
            },
            orderBy: { createdAt: 'desc' },
        })

        // Calculate completion stats
        const questsWithStats = quests.map(quest => {
            const today = startOfDay(new Date())
            const todayCompletions = quest.completions.filter(
                c => startOfDay(new Date(c.completedAt)).getTime() === today.getTime()
            )
            
            return {
                ...quest,
                todayCompletions: todayCompletions.length,
                totalCompletions: quest.completions.length,
                progress: Math.min(quest.targetCount, todayCompletions.length),
                isComplete: todayCompletions.length >= quest.targetCount,
            }
        })

        // Get XP earned today
        const todayStart = startOfDay(new Date())
        const todayXP = await prisma.questCompletion.aggregate({
            where: {
                userId,
                completedAt: { gte: todayStart },
            },
            _sum: { xpEarned: true },
        })

        return NextResponse.json({
            success: true,
            data: {
                quests: questsWithStats,
                todayXP: todayXP._sum.xpEarned || 0,
            },
        })
    } catch (error) {
        console.error('Error fetching quests:', error)
        return NextResponse.json({
            success: true,
            data: { quests: [], todayXP: 0 },
        })
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { action, questId, questData } = body

        if (action === 'generate') {
            // Generate daily quests if needed
            const today = startOfDay(new Date())
            const todayEnd = addDays(today, 1)

            // Check if daily quests already exist for today
            const existingDailyQuests = await prisma.quest.findMany({
                where: {
                    userId,
                    type: 'daily',
                    isActive: true,
                    expiresAt: { gte: today },
                },
            })

            if (existingDailyQuests.length === 0) {
                // Generate 3 random daily quests
                const shuffled = [...DAILY_QUEST_TEMPLATES].sort(() => Math.random() - 0.5)
                const selectedQuests = shuffled.slice(0, 3)

                await prisma.quest.createMany({
                    data: selectedQuests.map(q => ({
                        userId,
                        title: q.title,
                        description: q.description,
                        type: 'daily',
                        difficulty: q.difficulty,
                        xpReward: q.xpReward,
                        category: q.category,
                        requirement: q.requirement,
                        expiresAt: todayEnd,
                    })),
                })
            }

            // Check if mastery quests exist
            const existingMasteryQuests = await prisma.quest.findMany({
                where: { userId, type: 'mastery', isActive: true },
            })

            if (existingMasteryQuests.length === 0) {
                // Generate mastery quests
                await prisma.quest.createMany({
                    data: MASTERY_QUEST_TEMPLATES.map(q => ({
                        userId,
                        title: q.title,
                        description: q.description,
                        type: 'mastery',
                        difficulty: q.difficulty,
                        xpReward: q.xpReward,
                        category: q.category,
                        requirement: q.requirement,
                        targetCount: q.targetCount,
                    })),
                })
            }

            return NextResponse.json({ success: true, message: 'Quests generated' })
        }

        if (action === 'complete') {
            // Complete a quest
            const quest = await prisma.quest.findUnique({
                where: { id: questId },
            })

            if (!quest) {
                return NextResponse.json(
                    { success: false, error: 'Quest not found' },
                    { status: 404 }
                )
            }

            // Ownership check - verify user owns this quest
            if (quest.userId !== userId) {
                return NextResponse.json(
                    { success: false, error: 'Unauthorized' },
                    { status: 403 }
                )
            }

            // Check if already completed today
            const today = startOfDay(new Date())
            const todayCompletions = await prisma.questCompletion.count({
                where: {
                    questId,
                    completedAt: { gte: today },
                },
            })

            if (todayCompletions >= quest.targetCount) {
                return NextResponse.json(
                    { success: false, error: 'Quest already completed for today' },
                    { status: 400 }
                )
            }

            // Create completion record
            const completion = await prisma.questCompletion.create({
                data: {
                    userId,
                    questId,
                    xpEarned: quest.xpReward,
                },
            })

            // Update quest if mastery quest is complete
            if (quest.type === 'mastery') {
                const totalCompletions = await prisma.questCompletion.count({
                    where: { questId },
                })

                const questComplete = totalCompletions >= quest.targetCount

                if (questComplete) {
                    await prisma.quest.update({
                        where: { id: questId },
                        data: { isActive: false },
                    })
                }

                return NextResponse.json({
                    success: true,
                    data: {
                        completion,
                        xpEarned: quest.xpReward,
                        questComplete,
                    },
                })
            }

            return NextResponse.json({
                success: true,
                data: {
                    completion,
                    xpEarned: quest.xpReward,
                },
            })
        }

        if (action === 'create') {
            // Create custom quest
            const quest = await prisma.quest.create({
                data: {
                    userId,
                    title: questData.title,
                    description: questData.description,
                    type: questData.type || 'daily',
                    difficulty: questData.difficulty || 'medium',
                    xpReward: questData.xpReward || 10,
                    category: questData.category,
                    requirement: questData.requirement,
                    targetCount: questData.targetCount || 1,
                    expiresAt: questData.type === 'daily' ? addDays(new Date(), 1) : null,
                },
            })

            return NextResponse.json({ success: true, data: quest })
        }

        return NextResponse.json(
            { success: false, error: 'Invalid action' },
            { status: 400 }
        )
    } catch (error) {
        console.error('Error processing quest action:', error)
        return NextResponse.json({
            success: false,
            error: 'Quest action failed',
        }, { status: 500 })
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const searchParams = request.nextUrl.searchParams
        const questId = searchParams.get('id')

        if (!questId) {
            return NextResponse.json(
                { success: false, error: 'Quest ID is required' },
                { status: 400 }
            )
        }

        const deleted = await prisma.quest.deleteMany({
            where: { id: questId, userId }
        })

        if (deleted.count === 0) {
            return NextResponse.json(
                { success: false, error: 'Quest not found or unauthorized' },
                { status: 404 }
            )
        }

        return NextResponse.json({ success: true, message: 'Quest deleted' })
    } catch (error) {
        console.error('Error deleting quest:', error)
        return NextResponse.json({
            success: false,
            error: 'Quest deletion failed',
        }, { status: 500 })
    }
}
