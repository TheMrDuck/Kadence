import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { checkRateLimit, getClientIP } from '@/lib/rateLimit'
import { recordDailyCompletion } from '@/lib/services/streaks'
import { isConflictingGoalTodo } from '@/lib/validations'
import { startOfDay } from 'date-fns'

interface FocusSessionData {
    durationMinutes: number
    completed: boolean
}

// Phase 6: strict calendar-date bounds (from/to) — inclusive UTC window.
// `from` → YYYY-MM-DDT00:00:00.000Z, `to` → YYYY-MM-DDT23:59:59.999Z.
// Independently optional; empty values, malformed formats, impossible
// calendar days, and reversed ranges are rejected with HTTP 400.
const CALENDAR_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function parseCalendarDay(param: string, raw: string):
    | { ok: true; date: Date }
    | { ok: false; error: string } {
    if (!CALENDAR_DATE_RE.test(raw)) {
        return {
            ok: false,
            error: `Invalid ${param} date: expected YYYY-MM-DD`,
        }
    }
    const [year, month, day] = raw.split('-').map(Number)
    const utc = new Date(Date.UTC(year, month - 1, day))
    if (
        utc.getUTCFullYear() !== year ||
        utc.getUTCMonth() !== month - 1 ||
        utc.getUTCDate() !== day
    ) {
        return {
            ok: false,
            error: `Invalid ${param} date: not a valid calendar day`,
        }
    }
    return { ok: true, date: utc }
}

function parseDateBounds(searchParams: URLSearchParams):
    | { ok: true; fromDate?: Date; toDate?: Date }
    | { ok: false; error: string } {
    const hasFrom = searchParams.has('from')
    const hasTo = searchParams.has('to')
    const rawFrom = searchParams.get('from')
    const rawTo = searchParams.get('to')

    if (hasFrom && !rawFrom) {
        return { ok: false, error: 'Invalid from parameter: expected YYYY-MM-DD' }
    }
    if (hasTo && !rawTo) {
        return { ok: false, error: 'Invalid to parameter: expected YYYY-MM-DD' }
    }

    let fromDate: Date | undefined
    let toDate: Date | undefined

    if (hasFrom) {
        const parsed = parseCalendarDay('from', rawFrom as string)
        if (!parsed.ok) return parsed
        fromDate = parsed.date
    }
    if (hasTo) {
        const parsed = parseCalendarDay('to', rawTo as string)
        if (!parsed.ok) return parsed
        toDate = new Date(parsed.date.getTime() + 86399999) // 23:59:59.999Z
    }

    if (fromDate && toDate && fromDate.getTime() > toDate.getTime()) {
        return {
            ok: false,
            error: 'Invalid date range: from must be on or before to',
        }
    }

    return { ok: true, fromDate, toDate }
}

// GET - Retrieve focus sessions
export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const { searchParams } = new URL(request.url)

        // Phase 6: validate optional from/to bounds before any query
        const bounds = parseDateBounds(searchParams)
        if (!bounds.ok) {
            return NextResponse.json(
                { success: false, error: bounds.error },
                { status: 400 }
            )
        }
        const { fromDate, toDate } = bounds

        const rawLimit = searchParams.get('limit')
        const hasExplicitLimit = rawLimit !== null && rawLimit !== ''
        const limit = parseInt(rawLimit || '20')
        const goalId = searchParams.get('goalId')

        const where: Record<string, unknown> = { userId }
        if (goalId) {
            // goalId is the canonical relational source of truth (tag is legacy)
            where.goalId = goalId
        }
        if (fromDate || toDate) {
            // Indexed field: @@index([userId, createdAt])
            where.createdAt = {
                ...(fromDate ? { gte: fromDate } : {}),
                ...(toDate ? { lte: toDate } : {}),
            }
        }

        // Limit policy: an explicit limit is ALWAYS respected; a fully bounded
        // window without a limit returns the complete window (no default-20
        // ceiling); open-ended bounds fall back to the safe default of 20.
        const take = hasExplicitLimit
            ? limit
            : fromDate && toDate
                ? undefined
                : limit

        // Phase 5: eager-load canonical relations so consumers (Analytics,
        // AI Insights, Weekly Review) never re-derive goal/task identity
        // from the legacy `tag` field. NOTE: Goal has no `color` column in
        // the (locked) schema, so only id + name are selected here.
        const sessions = await prisma.focusSession.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            take,
            include: {
                goal: { select: { id: true, name: true } },
                todo: { select: { id: true, title: true } },
            },
        })

        // Calculate stats
        const totalMinutes = sessions.reduce((sum: number, s: FocusSessionData) => sum + s.durationMinutes, 0)
        const completedSessions = sessions.filter((s: FocusSessionData) => s.completed).length

        return NextResponse.json({
            success: true,
            data: sessions,
            stats: {
                totalSessions: sessions.length,
                totalMinutes,
                completedSessions,
                averageMinutes: sessions.length > 0 ? Math.round(totalMinutes / sessions.length) : 0,
            }
        })
    } catch (error) {
        console.error('Error fetching focus sessions:', error)
        return NextResponse.json({ success: false, error: 'Failed to fetch sessions' }, { status: 500 })
    }
}

// POST - Create a new focus session or track active session
export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { action, duration, goalId, goalName, completed = true, note, deviceId, todoId } = body

        // Rate limit: 20 creates per minute
        const ip = getClientIP(request.headers)
        if (!await checkRateLimit(`focus-session:${userId}:${ip}`, 20, 60 * 1000)) {
            return NextResponse.json(
                { success: false, error: 'Too many requests. Please try again later.' },
                { status: 429 }
            )
        }

        // Reflection checkpoint: attach a note to an already-saved session and
        // (optionally) complete the associated todo — explicit user choice only.
        if (action === 'reflect') {
            const { clientId: reflectClientId, completeTodo } = body
            if (!reflectClientId || typeof reflectClientId !== 'string') {
                return NextResponse.json(
                    { success: false, error: 'clientId is required' },
                    { status: 400 }
                )
            }

            const existing = await prisma.focusSession.findFirst({
                where: { userId, clientId: reflectClientId },
                orderBy: { createdAt: 'desc' },
            })
            if (!existing) {
                return NextResponse.json(
                    { success: false, error: 'Session not found' },
                    { status: 404 }
                )
            }

            const updated = await prisma.focusSession.update({
                where: { id: existing.id },
                data: { note: (typeof note === 'string' && note.trim()) ? note.trim() : null },
            })

            if (completeTodo && existing.todoId) {
                const todo = await prisma.todoItem.findUnique({ where: { id: existing.todoId } })
                if (!todo) {
                    return NextResponse.json(
                        { success: false, error: 'Todo not found' },
                        { status: 404 }
                    )
                }
                if (todo.userId !== userId) {
                    return NextResponse.json(
                        { success: false, error: 'Unauthorized' },
                        { status: 403 }
                    )
                }
                if (!todo.isCompleted) {
                    await prisma.todoItem.update({
                        where: { id: todo.id },
                        data: { isCompleted: true, completedAt: new Date() },
                    })
                    await prisma.activityLog.create({
                        data: {
                            userId,
                            action: 'completed_todo',
                            entityId: todo.id,
                            metadata: { title: todo.title },
                        },
                    })
                }
            }

            return NextResponse.json({ success: true, data: updated })
        }

        // Validate relational context server-side before any write (never trust client ownership)
        if (goalId) {
            const goal = await prisma.goal.findUnique({ where: { id: goalId } })
            if (!goal) {
                return NextResponse.json(
                    { success: false, error: 'Goal not found' },
                    { status: 404 }
                )
            }
            if (goal.userId !== userId) {
                return NextResponse.json(
                    { success: false, error: 'Unauthorized' },
                    { status: 403 }
                )
            }
        }

        let todoGoalId: string | null = null
        if (todoId) {
            const todo = await prisma.todoItem.findUnique({ where: { id: todoId } })
            if (!todo) {
                return NextResponse.json(
                    { success: false, error: 'Todo not found' },
                    { status: 404 }
                )
            }
            if (todo.userId !== userId) {
                return NextResponse.json(
                    { success: false, error: 'Unauthorized' },
                    { status: 403 }
                )
            }
            todoGoalId = todo.goalId
        }

        // Relational consistency invariant: a session may not point a todo at a different goal
        if (isConflictingGoalTodo(todoGoalId, goalId)) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Conflicting relationship: todo already belongs to a different goal',
                },
                { status: 400 }
            )
        }

        // Handle start/stop actions for active session tracking
        if (action === 'start') {
            // Mark any previous active sessions from this device as inactive
            if (deviceId) {
                await prisma.focusSession.updateMany({
                    where: { userId, deviceId, isActive: true },
                    data: { isActive: false }
                })
            }
            
            // Create a new active session record
            const session = await prisma.focusSession.create({
                data: {
                    userId,
                    startTime: new Date(),
                    durationMinutes: duration || 25,
                    completed: false,
                    deviceId,
                    clientId: body.clientId || null,
                    isActive: true,
                    goalId: goalId || null,
                    todoId: todoId || null,
                    tag: goalId || null, // legacy compatibility field (goalId is canonical)
                }
            })
            
            return NextResponse.json({ success: true, data: { sessionId: session.id, action: 'started' } })
        }

        if (action === 'stop') {
            // Mark active session from this device as stopped
            if (deviceId) {
                await prisma.focusSession.updateMany({
                    where: { userId, deviceId, isActive: true },
                    data: { isActive: false }
                })
            }
            
            return NextResponse.json({ success: true, action: 'stopped' })
        }

        // Original session creation logic
        if (!duration || duration < 1) {
            return NextResponse.json({ success: false, error: 'Invalid duration' }, { status: 400 })
        }

        if (duration > 480) {
            return NextResponse.json({ success: false, error: 'Duration cannot exceed 480 minutes (8 hours)' }, { status: 400 })
        }

        const { dailyBlockId, clientId } = body

        // Idempotency: if clientId provided, check for existing session (any time — clientId is unique per session)
        if (clientId) {
            const existingSession = await prisma.focusSession.findFirst({
                where: { userId, clientId },
                orderBy: { createdAt: 'desc' },
            })
            if (existingSession) {
                return NextResponse.json({ success: true, data: existingSession })
            }
        }

        // Invalidate other active sessions from the same device
        if (body.deviceId) {
            await prisma.focusSession.updateMany({
                where: {
                    userId,
                    deviceId: body.deviceId,
                    isActive: true,
                    NOT: { clientId: body.clientId } // Don't deactivate the current session if it's somehow active
                },
                data: { isActive: false }
            })
        }

        let session
        try {
            session = await prisma.focusSession.create({
                data: {
                    userId,
                    startTime: new Date(Date.now() - duration * 60 * 1000),
                    endTime: new Date(),
                    durationMinutes: duration,
                    completed,
                    goalId: goalId || null,
                    todoId: todoId || null,
                    tag: goalId || (goalName ? goalName : null), // legacy compatibility field
                    note: note || null,
                    isActive: false,
                    dailyBlockId: dailyBlockId || null,
                    deviceId: body.deviceId || null,
                    clientId: body.clientId || null,
                }
            })
        } catch (createError: any) {
            // Race condition: another request with same clientId won — return its session
            if (createError?.code === 'P2002' && clientId) {
                const existing = await prisma.focusSession.findFirst({
                    where: { userId, clientId },
                })
                if (existing) {
                    return NextResponse.json({ success: true, data: existing })
                }
            }
            throw createError
        }

        // If linked to a daily block, accumulate actualMinutes (don't auto-complete)
        if (dailyBlockId) {
            const block = await prisma.dailyBlock.findUnique({
                where: { id: dailyBlockId },
                include: { weeklyPlan: { select: { userId: true } } },
            })
            if (block && block.weeklyPlan?.userId === userId) {
                const newActualMinutes = (block.actualMinutes || 0) + duration
                await prisma.dailyBlock.update({
                    where: { id: dailyBlockId },
                    data: {
                        actualMinutes: newActualMinutes,
                    },
                })

                // Recalculate weekly plan actualHours
                if (block.weeklyPlan) {
                    const allBlocks = await prisma.dailyBlock.findMany({
                        where: { weeklyPlanId: block.weeklyPlanId },
                    })
                    const completedMinutes = allBlocks
                        .map(b => b.id === dailyBlockId ? newActualMinutes : (b.actualMinutes || 0))
                        .reduce((sum, m) => sum + m, 0)
                    await prisma.weeklyPlan.update({
                        where: { id: block.weeklyPlanId },
                        data: { actualHours: completedMinutes / 60 },
                    })
                }
            }
        }

        // No block linked — find/create one and record streak
        if (!dailyBlockId && goalId) {
            const today = startOfDay(new Date())
            const todayDayOfWeek = new Date().toLocaleDateString('en-US', { weekday: 'long' })
            const firstCompletionTime = new Date().toTimeString().slice(0, 5)

            // Find the user's active weekly plan
            const activePlan = await prisma.weeklyPlan.findFirst({
                where: { userId, status: 'ACTIVE' },
                orderBy: { createdAt: 'desc' },
            })

            if (activePlan) {
                // Check if there's already a block for today + this goal
                const existingBlock = await prisma.dailyBlock.findFirst({
                    where: {
                        weeklyPlanId: activePlan.id,
                        goalId,
                        date: today,
                    },
                })

                if (existingBlock) {
                    // Accumulate time on existing block (don't auto-complete)
                    await prisma.dailyBlock.update({
                        where: { id: existingBlock.id },
                        data: {
                            actualMinutes: (existingBlock.actualMinutes || 0) + duration,
                        },
                    })
                } else {
                    // Get max order for today
                    const maxOrder = await prisma.dailyBlock.findFirst({
                        where: { weeklyPlanId: activePlan.id, dayOfWeek: todayDayOfWeek },
                        orderBy: { order: 'desc' },
                        select: { order: true },
                    })

                    // Auto-create a focus session block (not completed — user decides when done)
                    await prisma.dailyBlock.create({
                        data: {
                            weeklyPlanId: activePlan.id,
                            goalId,
                            todoId: todoId || null,
                            date: today,
                            dayOfWeek: todayDayOfWeek,
                            order: (maxOrder?.order ?? -1) + 1,
                            plannedMinutes: Math.max(1, duration),
                            actualMinutes: Math.max(1, duration),
                            blockType: 'SECONDARY',
                        },
                    })
                }

                // Recalculate weekly plan actualHours
                const allBlocks = await prisma.dailyBlock.findMany({
                    where: { weeklyPlanId: activePlan.id },
                })
                const totalActualMinutes = allBlocks
                    .reduce((sum, b) => sum + (b.actualMinutes || 0), 0)
                await prisma.weeklyPlan.update({
                    where: { id: activePlan.id },
                    data: { actualHours: totalActualMinutes / 60 },
                })

                // Record daily completion for streak tracking
                const todayBlocks = allBlocks.filter(b => {
                    const blockDate = new Date(b.date)
                    return blockDate.getTime() === today.getTime()
                })
                const tasksCompleted = todayBlocks.filter(b => b.isCompleted).length
                const totalTasks = todayBlocks.length
                const categoriesAttempted = [...new Set(todayBlocks.map(b => b.blockType).filter(Boolean))] as string[]
                const totalMinutesWorked = todayBlocks.reduce((sum, b) => sum + (b.actualMinutes || 0), 0)

                await recordDailyCompletion(
                    userId,
                    tasksCompleted,
                    totalTasks,
                    categoriesAttempted,
                    firstCompletionTime,
                    totalMinutesWorked
                )
            } else {
                // No active plan — still record streak for free focus sessions
                await recordDailyCompletion(
                    userId,
                    1,
                    1,
                    [],
                    firstCompletionTime,
                    duration
                )
            }
        } else if (!dailyBlockId && !goalId) {
            // Free focus session with no goal — still count for streak
            const firstCompletionTime = new Date().toTimeString().slice(0, 5)
            await recordDailyCompletion(
                userId,
                1,
                1,
                [],
                firstCompletionTime,
                duration
            )
        }

        // If linked to a goal, update totalMinutes and session count
        if (goalId) {
            const goal = await prisma.goal.findUnique({ where: { id: goalId } })
            if (goal && goal.userId === userId) {
                const currentTotalMinutes = goal.totalMinutes || 0
                const newTotalMinutes = currentTotalMinutes + duration

                // Calculate progress from totalMinutes
                let progressValue = goal.progressValue
                if (goal.progressType === 'ARTIFACTS' && goal.targetValue && goal.targetValue > 0) {
                    // ARTIFACTS goals: progress is updated via markGoalWorked, not time-based
                } else if (goal.estimatedMinutes && goal.estimatedMinutes > 0) {
                    const newProgress = Math.min((newTotalMinutes / goal.estimatedMinutes) * 100, 100)
                    progressValue = newProgress
                }

                const updateData: Record<string, unknown> = {
                    totalSessionsCompleted: { increment: 1 },
                    totalMinutes: newTotalMinutes,
                    progressValue,
                }

                // Detect underestimated goal: user studied more than estimated
                if (goal.estimatedMinutes > 0 && newTotalMinutes > goal.estimatedMinutes * 1.2 && goal.status === 'ACTIVE') {
                    updateData.isUnderestimated = true
                }

                await prisma.goal.update({
                    where: { id: goalId },
                    data: updateData,
                })
            }
        }

        return NextResponse.json({ success: true, data: session })
    } catch (error) {
        console.error('Error creating focus session:', error)
        return NextResponse.json({ success: false, error: 'Failed to create session' }, { status: 500 })
    }
}
