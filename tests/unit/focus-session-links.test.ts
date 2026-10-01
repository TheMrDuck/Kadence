import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * Phase 1 — Domain Spine: FocusSession -> Goal / TodoItem relationship tests.
 * Covers canonical goalId + legacy tag write-through, ownership isolation,
 * and the Goal/Todo relational consistency invariant (HTTP 400).
 */

const requireAuthMock = vi.hoisted(() => vi.fn(async () => 'user-a'))
const goalFindUnique = vi.hoisted(() => vi.fn())
const goalUpdate = vi.hoisted(() => vi.fn())
const todoFindUnique = vi.hoisted(() => vi.fn())
const sessionCreate = vi.hoisted(() => vi.fn())
const sessionFindFirst = vi.hoisted(() => vi.fn())
const sessionFindMany = vi.hoisted(() => vi.fn())
const sessionUpdateMany = vi.hoisted(() => vi.fn())
const weeklyPlanFindFirst = vi.hoisted(() => vi.fn())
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
        goal: { findUnique: goalFindUnique, update: goalUpdate },
        todoItem: { findUnique: todoFindUnique },
        focusSession: {
            create: sessionCreate,
            findFirst: sessionFindFirst,
            findMany: sessionFindMany,
            updateMany: sessionUpdateMany,
        },
        weeklyPlan: { findFirst: weeklyPlanFindFirst },
    },
}))

vi.mock('@/lib/rateLimit', () => ({
    checkRateLimit: vi.fn(async () => true),
    getClientIP: () => 'test-ip',
}))

vi.mock('@/lib/services/streaks', () => ({
    recordDailyCompletion: recordDailyCompletion,
}))

import { GET, POST } from '@/app/api/focus-sessions/route'

const ownedGoal = {
    id: 'goal-a',
    userId: 'user-a',
    name: 'Learn Japanese',
    totalMinutes: 0,
    progressType: 'COMPLETION',
    estimatedMinutes: 60,
    progressValue: 0,
    status: 'ACTIVE',
    targetValue: null,
}

const makeRequest = (body: unknown, url = 'http://localhost/api/focus-sessions') =>
    ({
        json: async () => body,
        url,
        headers: new Headers(),
    }) as never

beforeEach(() => {
    requireAuthMock.mockResolvedValue('user-a')
    goalFindUnique.mockReset()
    goalUpdate.mockReset()
    todoFindUnique.mockReset()
    sessionCreate.mockReset()
    sessionFindFirst.mockReset()
    sessionFindMany.mockReset()
    sessionUpdateMany.mockReset()
    weeklyPlanFindFirst.mockReset()
    recordDailyCompletion.mockReset()

    goalFindUnique.mockResolvedValue(ownedGoal)
    goalUpdate.mockResolvedValue(ownedGoal)
    sessionFindFirst.mockResolvedValue(null)
    sessionFindMany.mockResolvedValue([])
    sessionCreate.mockImplementation(async (args: { data: Record<string, unknown> }) => ({
        id: 'session-1',
        ...args.data,
    }))
    weeklyPlanFindFirst.mockResolvedValue(null) // no active plan -> free session path
    recordDailyCompletion.mockResolvedValue(undefined)
})

describe('POST /api/focus-sessions — relationships', () => {
    it('FocusSession can reference Goal (canonical goalId + legacy tag bridge)', async () => {
        const res = await POST(makeRequest({ duration: 25, goalId: 'goal-a' }))

        expect(res.status).toBe(200)
        expect(sessionCreate).toHaveBeenCalledWith({
            data: expect.objectContaining({
                goalId: 'goal-a',
                tag: 'goal-a', // legacy compatibility mirror of the canonical id
            }),
        })
    })

    it('FocusSession can reference Todo', async () => {
        todoFindUnique.mockResolvedValue({ id: 't1', userId: 'user-a', goalId: null })

        const res = await POST(makeRequest({ duration: 25, todoId: 't1' }))

        expect(res.status).toBe(200)
        expect(sessionCreate).toHaveBeenCalledWith({
            data: expect.objectContaining({ todoId: 't1', goalId: null }),
        })
    })

    it('FocusSession can reference both Goal and Todo', async () => {
        todoFindUnique.mockResolvedValue({ id: 't1', userId: 'user-a', goalId: 'goal-a' })

        const res = await POST(makeRequest({ duration: 25, goalId: 'goal-a', todoId: 't1' }))

        expect(res.status).toBe(200)
        expect(sessionCreate).toHaveBeenCalledWith({
            data: expect.objectContaining({ goalId: 'goal-a', todoId: 't1', tag: 'goal-a' }),
        })
    })

    it('rejects cross-user Goal', async () => {
        goalFindUnique.mockResolvedValue({ ...ownedGoal, id: 'goal-b', userId: 'user-b' })

        const res = await POST(makeRequest({ duration: 25, goalId: 'goal-b' }))

        expect(res.status).toBe(403)
        expect(sessionCreate).not.toHaveBeenCalled()
    })

    it('rejects a Goal that does not exist', async () => {
        goalFindUnique.mockResolvedValue(null)

        const res = await POST(makeRequest({ duration: 25, goalId: 'goal-ghost' }))

        expect(res.status).toBe(404)
        expect(sessionCreate).not.toHaveBeenCalled()
    })

    it('rejects cross-user Todo', async () => {
        todoFindUnique.mockResolvedValue({ id: 't1', userId: 'user-b', goalId: null })

        const res = await POST(makeRequest({ duration: 25, todoId: 't1' }))

        expect(res.status).toBe(403)
        expect(todoFindUnique).toHaveBeenCalledWith({ where: { id: 't1' } })
        expect(sessionCreate).not.toHaveBeenCalled()
    })

    it('rejects a Todo that does not exist', async () => {
        todoFindUnique.mockResolvedValue(null)

        const res = await POST(makeRequest({ duration: 25, todoId: 't-ghost' }))

        expect(res.status).toBe(404)
        expect(sessionCreate).not.toHaveBeenCalled()
    })
})

describe('POST /api/focus-sessions — relational consistency invariant', () => {
    it('Todo Goal A + Focus Goal B returns 400', async () => {
        todoFindUnique.mockResolvedValue({ id: 't1', userId: 'user-a', goalId: 'goal-a' })
        goalFindUnique.mockResolvedValue({ ...ownedGoal, id: 'goal-b' })

        const res = await POST(makeRequest({ duration: 25, goalId: 'goal-b', todoId: 't1' }))

        expect(res.status).toBe(400)
        expect((res as { body: { error: string } }).body.error).toMatch(/conflicting/i)
        expect(sessionCreate).not.toHaveBeenCalled()
    })

    it('Todo Goal A + Focus Goal A is valid', async () => {
        todoFindUnique.mockResolvedValue({ id: 't1', userId: 'user-a', goalId: 'goal-a' })

        const res = await POST(makeRequest({ duration: 25, goalId: 'goal-a', todoId: 't1' }))

        expect(res.status).toBe(200)
        expect(sessionCreate).toHaveBeenCalledWith({
            data: expect.objectContaining({ goalId: 'goal-a', todoId: 't1' }),
        })
    })

    it('Todo without Goal + Focus Goal B is valid (direct execution context)', async () => {
        todoFindUnique.mockResolvedValue({ id: 't1', userId: 'user-a', goalId: null })
        goalFindUnique.mockResolvedValue({ ...ownedGoal, id: 'goal-b' })

        const res = await POST(makeRequest({ duration: 25, goalId: 'goal-b', todoId: 't1' }))

        expect(res.status).toBe(200)
        expect(sessionCreate).toHaveBeenCalledWith({
            data: expect.objectContaining({ goalId: 'goal-b', todoId: 't1' }),
        })
    })

    it('Todo Goal A + Focus without Goal is valid (inherits todo context)', async () => {
        todoFindUnique.mockResolvedValue({ id: 't1', userId: 'user-a', goalId: 'goal-a' })

        const res = await POST(makeRequest({ duration: 25, todoId: 't1' }))

        expect(res.status).toBe(200)
        expect(sessionCreate).toHaveBeenCalledWith({
            data: expect.objectContaining({ todoId: 't1', goalId: null }),
        })
    })
})

describe('POST /api/focus-sessions — action:start legacy compatibility', () => {
    it('writes canonical goalId and legacy tag together', async () => {
        const res = await POST(makeRequest({ action: 'start', duration: 25, goalId: 'goal-a' }))

        expect(res.status).toBe(200)
        expect(sessionCreate).toHaveBeenCalledWith({
            data: expect.objectContaining({ goalId: 'goal-a', tag: 'goal-a', isActive: true }),
        })
    })

    it('rejects a cross-user Goal before creating the active session', async () => {
        goalFindUnique.mockResolvedValue({ ...ownedGoal, id: 'goal-b', userId: 'user-b' })

        const res = await POST(makeRequest({ action: 'start', duration: 25, goalId: 'goal-b' }))

        expect(res.status).toBe(403)
        expect(sessionCreate).not.toHaveBeenCalled()
    })
})

describe('GET /api/focus-sessions — canonical goalId filter', () => {
    it('filters by goalId (canonical), not by legacy tag', async () => {
        const res = await GET(
            makeRequest({}, 'http://localhost/api/focus-sessions?goalId=goal-a')
        )

        expect(res.status).toBe(200)
        expect(sessionFindMany).toHaveBeenCalledWith(
            expect.objectContaining({ where: expect.objectContaining({ goalId: 'goal-a' }) })
        )
        const where = (sessionFindMany as ReturnType<typeof vi.fn>).mock.calls[0][0].where
        expect(where).not.toHaveProperty('tag')
        expect(where.userId).toBe('user-a')
    })

    it('does not filter on goalId when the parameter is absent', async () => {
        const res = await GET(makeRequest({}, 'http://localhost/api/focus-sessions?limit=5'))

        expect(res.status).toBe(200)
        const where = (sessionFindMany as ReturnType<typeof vi.fn>).mock.calls[0][0].where
        expect(where).not.toHaveProperty('goalId')
        expect(where).not.toHaveProperty('tag')
    })
})
