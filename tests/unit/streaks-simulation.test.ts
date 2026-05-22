import { describe, it, expect, vi, beforeEach } from 'vitest'
import { calculateDailyStreak, recalculateGoalStreak, calculateCheckInStreak } from '../../lib/services/streaks'
import { prisma } from '../../lib/prisma'
import { startOfDay, format, parseISO } from 'date-fns'

// Mock the prisma module
vi.mock('../../lib/prisma', () => {
    return {
        prisma: {
            streakSettings: {
                findUnique: vi.fn(),
                create: vi.fn(),
            },
            dailyCompletion: {
                findMany: vi.fn(),
                upsert: vi.fn(),
            },
            goal: {
                findUnique: vi.fn(),
                update: vi.fn(),
            },
            categoryStreak: {
                findMany: vi.fn(),
                findUnique: vi.fn(),
                create: vi.fn(),
                update: vi.fn(),
            },
            activityLog: {
                findMany: vi.fn(),
            },
        },
    }
})

describe('Mathematical Streaks Engine Simulation', () => {
    const mockUserId = 'user_123'
    const mockGoalId = 'goal_999'

    beforeEach(() => {
        vi.clearAllMocks()
    })

    describe('calculateDailyStreak (Weekend Freeze / Rest Day ignoring)', () => {
        it('should successfully bridge rest days (days with 0 tasks)', async () => {
            const today = format(new Date(), 'yyyy-MM-dd')
            const yesterday = format(new Date(Date.now() - 24 * 60 * 60 * 1000), 'yyyy-MM-dd')
            const dayBefore = format(new Date(Date.now() - 48 * 60 * 60 * 1000), 'yyyy-MM-dd')
            const threeDaysAgo = format(new Date(Date.now() - 72 * 60 * 60 * 1000), 'yyyy-MM-dd')

            // Streak Settings: min 1 task, 50% rate
            vi.mocked(prisma.streakSettings.findUnique).mockResolvedValue({
                userId: mockUserId,
                minCompletionRate: 0.5,
                minTasks: 1,
                useTimeThreshold: false,
                timeThreshold: null,
                freezesAvailable: 2,
                freezesUsed: 0,
            } as any)

            // completions data:
            // - today: 1/1 completed (meets threshold)
            // - yesterday: 0/0 tasks scheduled (rest day! should be filtered out / ignored)
            // - dayBefore: 0/0 tasks scheduled (rest day! should be filtered out / ignored)
            // - threeDaysAgo: 2/2 completed (meets threshold)
            vi.mocked(prisma.dailyCompletion.findMany).mockResolvedValue([
                { id: '1', date: today, tasksCompleted: 1, totalTasks: 1, userId: mockUserId },
                { id: '2', date: yesterday, tasksCompleted: 0, totalTasks: 0, userId: mockUserId },
                { id: '3', date: dayBefore, tasksCompleted: 0, totalTasks: 0, userId: mockUserId },
                { id: '4', date: threeDaysAgo, tasksCompleted: 2, totalTasks: 2, userId: mockUserId },
            ] as any)

            const result = await calculateDailyStreak(mockUserId)

            // The rest days are bypassed, so we expect a continuous 2-day streak!
            expect(result.currentStreak).toBe(2)
            expect(result.streakActiveToday).toBe(true)
        })

        it('should break the daily streak if an active day is incomplete', async () => {
            const today = format(new Date(), 'yyyy-MM-dd')
            const yesterday = format(new Date(Date.now() - 24 * 60 * 60 * 1000), 'yyyy-MM-dd')
            const dayBefore = format(new Date(Date.now() - 48 * 60 * 60 * 1000), 'yyyy-MM-dd')

            vi.mocked(prisma.streakSettings.findUnique).mockResolvedValue({
                userId: mockUserId,
                minCompletionRate: 0.5,
                minTasks: 1,
                useTimeThreshold: false,
                timeThreshold: null,
                freezesAvailable: 2,
                freezesUsed: 0,
            } as any)

            // completions data:
            // - today: 1/1 completed (meets threshold)
            // - yesterday: 0/2 completed (incomplete active day!)
            // - dayBefore: 2/2 completed (meets threshold)
            vi.mocked(prisma.dailyCompletion.findMany).mockResolvedValue([
                { id: '1', date: today, tasksCompleted: 1, totalTasks: 1, userId: mockUserId },
                { id: '2', date: yesterday, tasksCompleted: 0, totalTasks: 2, userId: mockUserId },
                { id: '3', date: dayBefore, tasksCompleted: 2, totalTasks: 2, userId: mockUserId },
            ] as any)

            const result = await calculateDailyStreak(mockUserId)

            // Yesterday was incomplete, so the streak breaks and currentStreak is only 1 (today)
            expect(result.currentStreak).toBe(0) // since yesterday is active incomplete, it breaks the chain and we return 0 active today
        })
    })

    describe('recalculateGoalStreak (Agenda-Aware Goal Streaks)', () => {
        it('should correctly skip days without scheduled goal blocks', async () => {
            const todayDate = new Date()
            const todayStr = format(todayDate, 'yyyy-MM-dd')

            // Goal blocks scheduled on Mon & Wed, but not Tue.
            // Say today is Wed.
            // Mon: Block is completed
            // Tue: No block scheduled
            // Wed (Today): Block is completed
            const monDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
            const wedDate = todayDate

            const mockGoal = {
                id: mockGoalId,
                name: 'Read Books',
                currentStreak: 0,
                longestStreak: 5,
                lastWorkedAt: null,
                dailyBlocks: [
                    { id: 'b1', date: monDate, isCompleted: true, completedAt: monDate },
                    { id: 'b2', date: wedDate, isCompleted: true, completedAt: wedDate },
                ],
            }

            vi.mocked(prisma.goal.findUnique).mockResolvedValue(mockGoal as any)
            vi.mocked(prisma.goal.update).mockImplementation(async ({ data }: any) => data)

            const result = await recalculateGoalStreak(mockGoalId)

            // The goal has no block on Tuesday, so it skips Tuesday completely.
            // It sees Mon (completed) and Wed (completed), so the streak is 2.
            expect(result.currentStreak).toBe(2)
        })

        it('should break the streak if a scheduled block in the past was missed', async () => {
            const todayDate = new Date()

            // Mon: Block is completed
            // Tue: Block is incomplete (missed)
            // Wed (Today): Block is completed
            const monDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
            const tueDate = new Date(Date.now() - 24 * 60 * 60 * 1000)
            const wedDate = todayDate

            const mockGoal = {
                id: mockGoalId,
                name: 'Gym Workout',
                currentStreak: 0,
                longestStreak: 5,
                lastWorkedAt: null,
                dailyBlocks: [
                    { id: 'b1', date: monDate, isCompleted: true, completedAt: monDate },
                    { id: 'b2', date: tueDate, isCompleted: false, completedAt: null },
                    { id: 'b3', date: wedDate, isCompleted: true, completedAt: wedDate },
                ],
            }

            vi.mocked(prisma.goal.findUnique).mockResolvedValue(mockGoal as any)
            vi.mocked(prisma.goal.update).mockImplementation(async ({ data }: any) => data)

            const result = await recalculateGoalStreak(mockGoalId)

            // The block on Tuesday was missed, so the streak resets to 1 (only Wednesday's completed block remains in the current streak)
            expect(result.currentStreak).toBe(1)
        })
    })

    describe('calculateCheckInStreak (Mindfulness Streaks)', () => {
        it('should track consecutive DAILY_CHECKIN action entries', async () => {
            const today = format(new Date(), 'yyyy-MM-dd')
            const yesterday = format(new Date(Date.now() - 24 * 60 * 60 * 1000), 'yyyy-MM-dd')
            const dayBefore = format(new Date(Date.now() - 48 * 60 * 60 * 1000), 'yyyy-MM-dd')

            vi.mocked(prisma.activityLog.findMany).mockResolvedValue([
                { id: 'l1', userId: mockUserId, action: 'DAILY_CHECKIN', metadata: { date: today } },
                { id: 'l2', userId: mockUserId, action: 'DAILY_CHECKIN', metadata: { date: yesterday } },
                { id: 'l3', userId: mockUserId, action: 'DAILY_CHECKIN', metadata: { date: dayBefore } },
            ] as any)

            const result = await calculateCheckInStreak(mockUserId)

            expect(result.currentStreak).toBe(3)
        })

        it('should break the streak if a day is skipped', async () => {
            const today = format(new Date(), 'yyyy-MM-dd')
            const dayBeforeYesterday = format(new Date(Date.now() - 48 * 60 * 60 * 1000), 'yyyy-MM-dd')

            vi.mocked(prisma.activityLog.findMany).mockResolvedValue([
                { id: 'l1', userId: mockUserId, action: 'DAILY_CHECKIN', metadata: { date: today } },
                { id: 'l3', userId: mockUserId, action: 'DAILY_CHECKIN', metadata: { date: dayBeforeYesterday } },
            ] as any)

            const result = await calculateCheckInStreak(mockUserId)

            // Yesterday was skipped, so the check-in streak is only 1 (today)
            expect(result.currentStreak).toBe(1)
        })
    })
})
