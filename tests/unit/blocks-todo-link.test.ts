import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * Phase 1 — Domain Spine: DailyBlock -> TodoItem relationship tests.
 * Covers optional todoId linking, cross-user rejection, Goal/Todo conflicts,
 * and the guarantee that completing a block never auto-completes its Todo.
 */

const requireAuthMock = vi.hoisted(() => vi.fn(async () => 'user-a'))
const blockFindUnique = vi.hoisted(() => vi.fn())
const blockUpdate = vi.hoisted(() => vi.fn())
const blockFindMany = vi.hoisted(() => vi.fn())
const goalFindUnique = vi.hoisted(() => vi.fn())
const goalUpdate = vi.hoisted(() => vi.fn())
const todoFindUnique = vi.hoisted(() => vi.fn())
const todoUpdate = vi.hoisted(() => vi.fn())
const todoUpdateMany = vi.hoisted(() => vi.fn())
const sessionFindFirst = vi.hoisted(() => vi.fn())
const sessionCreate = vi.hoisted(() => vi.fn())
const subGoalFindMany = vi.hoisted(() => vi.fn())
const weeklyPlanUpdate = vi.hoisted(() => vi.fn())
const recordDailyCompletion = vi.hoisted(() => vi.fn())

vi.mock('next/server', () => ({
    NextResponse: {
        json: (body: unknown, init: { status?: number } = {}) => ({
            status: init.status ?? 200,
            body,
        }),
    },
    NextRequest: class NextRequest {},
}))

vi.mock('@/lib/auth', () => ({ requireAuth: requireAuthMock }))

vi.mock('@/lib/prisma', () => ({
    prisma: {
        dailyBlock: {
            findUnique: blockFindUnique,
            findMany: blockFindMany,
            update: blockUpdate,
        },
        goal: { findUnique: goalFindUnique, update: goalUpdate },
        todoItem: { findUnique: todoFindUnique, update: todoUpdate, updateMany: todoUpdateMany },
        focusSession: { findFirst: sessionFindFirst, create: sessionCreate },
        subGoal: { findMany: subGoalFindMany },
        weeklyPlan: { update: weeklyPlanUpdate },
    },
}))

vi.mock('@/lib/rateLimit', () => ({
    checkRateLimit: vi.fn(async () => true),
    getClientIP: () => 'test-ip',
}))

vi.mock('@/lib/services/streaks', () => ({
    recordDailyCompletion: recordDailyCompletion,
}))

import { PATCH } from '@/app/api/blocks/route'

const blockOnGoalB = () => ({
    id: 'block-1',
    userId: 'user-a',
    goalId: 'goal-b',
    todoId: null,
    weeklyPlanId: 'wp-1',
    plannedMinutes: 60,
    actualMinutes: null,
    isCompleted: false,
    isSkipped: false,
    goal: { id: 'goal-b', userId: 'user-a', name: 'Goal B' },
    weeklyPlan: { id: 'wp-1', userId: 'user-a', days: [] },
})

const makeRequest = (body: unknown) => ({ json: async () => body }) as never

beforeEach(() => {
    requireAuthMock.mockResolvedValue('user-a')
    blockFindUnique.mockReset()
    blockUpdate.mockReset()
    blockFindMany.mockReset()
    goalFindUnique.mockReset()
    goalUpdate.mockReset()
    todoFindUnique.mockReset()
    todoUpdate.mockReset()
    todoUpdateMany.mockReset()
    sessionFindFirst.mockReset()
    sessionCreate.mockReset()
    subGoalFindMany.mockReset()
    weeklyPlanUpdate.mockReset()
    recordDailyCompletion.mockReset()

    blockFindUnique.mockResolvedValue(blockOnGoalB())
    blockUpdate.mockImplementation(async (args: unknown) => args)
    blockFindMany.mockResolvedValue([])
    goalFindUnique.mockResolvedValue({
        id: 'goal-b',
        userId: 'user-a',
        totalMinutes: 0,
        progressType: 'COMPLETION',
        estimatedMinutes: 60,
        progressValue: 0,
        status: 'ACTIVE',
        targetValue: null,
    })
    goalUpdate.mockResolvedValue({})
    sessionFindFirst.mockResolvedValue(null)
    sessionCreate.mockResolvedValue({})
    subGoalFindMany.mockResolvedValue([])
    weeklyPlanUpdate.mockResolvedValue({})
    recordDailyCompletion.mockResolvedValue(undefined)
})

describe('PATCH /api/blocks — todoId link', () => {
    it('DailyBlock can reference an owned Todo whose goal matches the block goal', async () => {
        todoFindUnique.mockResolvedValue({ id: 't1', userId: 'user-a', goalId: 'goal-b' })

        const res = await PATCH(makeRequest({ blockId: 'block-1', todoId: 't1', isCompleted: false }))

        expect(res.status).toBe(200)
        expect(todoFindUnique).toHaveBeenCalledWith({ where: { id: 't1' } })
        expect(blockUpdate).toHaveBeenCalledWith(
            expect.objectContaining({ data: expect.objectContaining({ todoId: 't1' }) })
        )
    })

    it('rejects a cross-user Todo', async () => {
        todoFindUnique.mockResolvedValue({ id: 't1', userId: 'user-b', goalId: null })

        const res = await PATCH(makeRequest({ blockId: 'block-1', todoId: 't1' }))

        expect(res.status).toBe(403)
        expect(blockUpdate).not.toHaveBeenCalled()
    })

    it('rejects a Todo that does not exist', async () => {
        todoFindUnique.mockResolvedValue(null)

        const res = await PATCH(makeRequest({ blockId: 'block-1', todoId: 't-ghost' }))

        expect(res.status).toBe(404)
        expect(blockUpdate).not.toHaveBeenCalled()
    })

    it('Conflicting Goal/Todo relationship is rejected with 400 (block goal B, todo goal A)', async () => {
        todoFindUnique.mockResolvedValue({ id: 't1', userId: 'user-a', goalId: 'goal-a' })

        const res = await PATCH(makeRequest({ blockId: 'block-1', todoId: 't1' }))

        expect(res.status).toBe(400)
        expect((res as { body: { error: string } }).body.error).toMatch(/conflicting/i)
        expect(blockUpdate).not.toHaveBeenCalled()
    })

    it('accepts a Todo without its own goal (direct execution context)', async () => {
        todoFindUnique.mockResolvedValue({ id: 't1', userId: 'user-a', goalId: null })

        const res = await PATCH(makeRequest({ blockId: 'block-1', todoId: 't1' }))

        expect(res.status).toBe(200)
        expect(blockUpdate).toHaveBeenCalledWith(
            expect.objectContaining({ data: expect.objectContaining({ todoId: 't1' }) })
        )
    })

    it('rejects a cross-user goalId supplied in the payload', async () => {
        goalFindUnique.mockResolvedValue({ id: 'goal-x', userId: 'user-b' })

        const res = await PATCH(
            makeRequest({ blockId: 'block-1', goalId: 'goal-x', todoId: 't1' })
        )

        expect(res.status).toBe(403)
        expect(blockUpdate).not.toHaveBeenCalled()
    })

    it('can unlink a block with todoId: null', async () => {
        blockFindUnique.mockResolvedValue({ ...blockOnGoalB(), todoId: 't1' })

        const res = await PATCH(makeRequest({ blockId: 'block-1', todoId: null }))

        expect(res.status).toBe(200)
        expect(todoFindUnique).not.toHaveBeenCalled()
        expect(blockUpdate).toHaveBeenCalledWith(
            expect.objectContaining({ data: expect.objectContaining({ todoId: null }) })
        )
    })

    it('rejects a block owned by another user', async () => {
        const foreignBlock = blockOnGoalB()
        foreignBlock.goal = { id: 'goal-b', userId: 'user-b', name: 'Goal B' }
        blockFindUnique.mockResolvedValue(foreignBlock)

        const res = await PATCH(makeRequest({ blockId: 'block-1', todoId: 't1' }))

        expect(res.status).toBe(403)
        expect(blockUpdate).not.toHaveBeenCalled()
    })
})

describe('PATCH /api/blocks — completion never auto-completes the Todo', () => {
    it('completing a DailyBlock does NOT automatically complete its Todo', async () => {
        todoFindUnique.mockResolvedValue({ id: 't1', userId: 'user-a', goalId: 'goal-b' })
        blockFindUnique.mockResolvedValue({ ...blockOnGoalB(), todoId: 't1' })

        const res = await PATCH(
            makeRequest({ blockId: 'block-1', todoId: 't1', isCompleted: true, actualMinutes: 50 })
        )

        expect(res.status).toBe(200)
        expect(blockUpdate).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({ isCompleted: true, todoId: 't1' }),
            })
        )
        // The Todo's own completion state must remain untouched
        expect(todoUpdate).not.toHaveBeenCalled()
        expect(todoUpdateMany).not.toHaveBeenCalled()
    })
})
