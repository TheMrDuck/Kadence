import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * Phase 1 — Domain Spine: TodoItem -> Goal relationship tests.
 * Covers: create with/without goalId, cross-user rejection, goal exposure on GET.
 */

const requireAuthMock = vi.hoisted(() => vi.fn(async () => 'user-a'))
const goalFindUnique = vi.hoisted(() => vi.fn())
const todoFindUnique = vi.hoisted(() => vi.fn())
const todoFindMany = vi.hoisted(() => vi.fn())
const todoCreate = vi.hoisted(() => vi.fn())
const todoUpdate = vi.hoisted(() => vi.fn())
const activityLogCreate = vi.hoisted(() => vi.fn())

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
        goal: { findUnique: goalFindUnique },
        todoItem: {
            findUnique: todoFindUnique,
            findMany: todoFindMany,
            create: todoCreate,
            update: todoUpdate,
        },
        activityLog: { create: activityLogCreate },
    },
}))

vi.mock('@/lib/rateLimit', () => ({
    checkRateLimit: vi.fn(async () => true),
    getClientIP: () => 'test-ip',
}))

import { GET, POST, PATCH } from '@/app/api/todos/route'

const makeRequest = (body: unknown, search = '') =>
    ({
        json: async () => body,
        nextUrl: { searchParams: new URLSearchParams(search) },
    }) as never

beforeEach(() => {
    requireAuthMock.mockResolvedValue('user-a')
    goalFindUnique.mockReset()
    todoFindUnique.mockReset()
    todoFindMany.mockReset()
    todoCreate.mockReset()
    todoUpdate.mockReset()
    activityLogCreate.mockReset()
    todoCreate.mockImplementation(async (args: unknown) => args)
    todoUpdate.mockImplementation(async (args: unknown) => args)
    todoFindMany.mockResolvedValue([])
})

describe('POST /api/todos — optional goalId', () => {
    it('Todo can be created with goalId', async () => {
        goalFindUnique.mockResolvedValue({ id: 'goal-1', userId: 'user-a', name: 'Learn Japanese' })

        const res = await POST(makeRequest({ title: 'Review kanji', goalId: 'goal-1' }))

        expect(res.status).toBe(200)
        expect(goalFindUnique).toHaveBeenCalledWith({ where: { id: 'goal-1' } })
        expect(todoCreate).toHaveBeenCalledWith({
            data: expect.objectContaining({ goalId: 'goal-1', userId: 'user-a' }),
        })
    })

    it('Todo can exist without goalId', async () => {
        const res = await POST(makeRequest({ title: 'Buy milk' }))

        expect(res.status).toBe(200)
        expect(goalFindUnique).not.toHaveBeenCalled()
        expect(todoCreate).toHaveBeenCalledWith({
            data: expect.objectContaining({ goalId: null }),
        })
    })

    it('Todo rejects cross-user goalId', async () => {
        goalFindUnique.mockResolvedValue({ id: 'goal-b', userId: 'user-b', name: 'Other user goal' })

        const res = await POST(makeRequest({ title: 'Sneaky', goalId: 'goal-b' }))

        expect(res.status).toBe(403)
        expect(todoCreate).not.toHaveBeenCalled()
    })

    it('Todo rejects a goal that does not exist', async () => {
        goalFindUnique.mockResolvedValue(null)

        const res = await POST(makeRequest({ title: 'Ghost', goalId: 'goal-missing' }))

        expect(res.status).toBe(404)
        expect(todoCreate).not.toHaveBeenCalled()
    })

    it('rejects an empty goalId string via validation schema', async () => {
        const res = await POST(makeRequest({ title: 'Bad', goalId: '' }))

        expect(res.status).toBe(400)
        expect(goalFindUnique).not.toHaveBeenCalled()
        expect(todoCreate).not.toHaveBeenCalled()
    })
})

describe('GET /api/todos — exposes minimal Goal fields', () => {
    it('requests the goal with id/name/category only', async () => {
        todoFindMany.mockResolvedValue([
            { id: 't1', title: 'A', goal: { id: 'goal-1', name: 'Learn Japanese', category: 'Language' } },
        ])

        const res = await GET(makeRequest({}, 'filter=all'))

        expect(res.status).toBe(200)
        expect(todoFindMany).toHaveBeenCalledWith(
            expect.objectContaining({
                include: { goal: { select: { id: true, name: true, category: true } } },
            })
        )
        expect((res as { body: { data: unknown[] } }).body.data).toHaveLength(1)
    })
})

describe('PATCH /api/todos — goalId relink', () => {
    beforeEach(() => {
        todoFindUnique.mockResolvedValue({ id: 't1', userId: 'user-a', goalId: null })
    })

    it('can link a todo to an owned goal', async () => {
        goalFindUnique.mockResolvedValue({ id: 'goal-1', userId: 'user-a' })

        const res = await PATCH(makeRequest({ todoId: 't1', goalId: 'goal-1' }))

        expect(res.status).toBe(200)
        expect(todoUpdate).toHaveBeenCalledWith(
            expect.objectContaining({ data: expect.objectContaining({ goalId: 'goal-1' }) })
        )
    })

    it('can unlink a todo with goalId: null', async () => {
        const res = await PATCH(makeRequest({ todoId: 't1', goalId: null }))

        expect(res.status).toBe(200)
        expect(goalFindUnique).not.toHaveBeenCalled()
        expect(todoUpdate).toHaveBeenCalledWith(
            expect.objectContaining({ data: expect.objectContaining({ goalId: null }) })
        )
    })

    it('rejects a cross-user goalId', async () => {
        goalFindUnique.mockResolvedValue({ id: 'goal-b', userId: 'user-b' })

        const res = await PATCH(makeRequest({ todoId: 't1', goalId: 'goal-b' }))

        expect(res.status).toBe(403)
        expect(todoUpdate).not.toHaveBeenCalled()
    })

    it('does not touch goalId when it is absent from the payload', async () => {
        const res = await PATCH(makeRequest({ todoId: 't1', title: 'Renamed' }))

        expect(res.status).toBe(200)
        const data = (todoUpdate as ReturnType<typeof vi.fn>).mock.calls[0][0].data as Record<string, unknown>
        expect('goalId' in data).toBe(false)
    })

    it('rejects updating a todo owned by another user', async () => {
        todoFindUnique.mockResolvedValue({ id: 't1', userId: 'user-b' })

        const res = await PATCH(makeRequest({ todoId: 't1', goalId: null }))

        expect(res.status).toBe(403)
        expect(todoUpdate).not.toHaveBeenCalled()
    })
})
