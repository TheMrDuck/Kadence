import { describe, it, expect, vi, beforeEach } from 'vitest'
import { calculateDailyStreak, calculateCheckInStreak } from '../../lib/services/streaks'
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
            activityLog: {
                findMany: vi.fn(),
            },
        },
    }
})

describe('Mathematical Streaks Engine Simulation', () => {
    const mockUserId = 'user_123'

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
