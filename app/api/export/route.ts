import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const userId = await requireAuth(request)
    const format = request.nextUrl.searchParams.get('format') || 'json'
    const type = request.nextUrl.searchParams.get('type') || 'all'

    const fetchGoals = type === 'all' || type === 'goals'
    const fetchSessions = type === 'all' || type === 'sessions'
    const fetchHabits = type === 'all' || type === 'habits'
    const fetchTodos = type === 'all' || type === 'todos'

    const [goals, focusSessions, habits, todos] = await Promise.all([
      fetchGoals
        ? prisma.goal.findMany({
            where: { userId },
            select: {
              name: true, type: true, status: true, category: true,
              progressValue: true, targetValue: true, totalMinutes: true,
              createdAt: true, cognitiveLoad: true, estimatedMinutes: true,
              progressType: true,
            },
          })
        : Promise.resolve(null),
      fetchSessions
        ? prisma.focusSession.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            select: {
              durationMinutes: true, completed: true, tag: true,
              note: true, createdAt: true,
            },
          })
        : Promise.resolve(null),
      fetchHabits
        ? prisma.habit.findMany({
            where: { userId },
            select: {
              title: true, category: true, completed: true,
              lastCompletedAt: true, createdAt: true,
            },
          })
        : Promise.resolve(null),
      fetchTodos
        ? prisma.todoItem.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            select: {
              title: true, description: true, isCompleted: true,
              priority: true, dueDate: true, createdAt: true,
            },
          })
        : Promise.resolve(null),
    ])

    if (format === 'csv') {
      const csvParts: string[] = []

      if (goals) {
        const headers = ['Name', 'Type', 'Status', 'Category', 'Progress', 'Target', 'Total Minutes', 'Created']
        const rows = goals.map(g => [
          g.name, g.type, g.status, g.category || '',
          g.progressValue.toString(), g.targetValue?.toString() || '',
          g.totalMinutes.toString(), g.createdAt.toISOString(),
        ])
        csvParts.push('=== GOALS ===')
        csvParts.push([headers, ...rows].map(row => row.map(c => `"${c}"`).join(',')).join('\n'))
      }

      if (focusSessions) {
        const headers = ['Duration (min)', 'Completed', 'Tag', 'Note', 'Date']
        const rows = focusSessions.map(s => [
          s.durationMinutes.toString(),
          s.completed ? 'Yes' : 'No',
          s.tag || '',
          s.note || '',
          s.createdAt.toISOString(),
        ])
        csvParts.push('\n=== FOCUS SESSIONS ===')
        csvParts.push([headers, ...rows].map(row => row.map(c => `"${c}"`).join(',')).join('\n'))
      }

      if (habits) {
        const headers = ['Title', 'Category', 'Completed', 'Last Completed', 'Created']
        const rows = habits.map(h => [
          h.title, h.category || '',
          h.completed ? 'Yes' : 'No',
          h.lastCompletedAt?.toISOString() || '',
          h.createdAt.toISOString(),
        ])
        csvParts.push('\n=== HABITS ===')
        csvParts.push([headers, ...rows].map(row => row.map(c => `"${c}"`).join(',')).join('\n'))
      }

      if (todos) {
        const headers = ['Title', 'Description', 'Completed', 'Priority', 'Due Date', 'Created']
        const rows = todos.map(t => [
          t.title, t.description || '',
          t.isCompleted ? 'Yes' : 'No',
          t.priority,
          t.dueDate?.toISOString() || '',
          t.createdAt.toISOString(),
        ])
        csvParts.push('\n=== TODOS ===')
        csvParts.push([headers, ...rows].map(row => row.map(c => `"${c}"`).join(',')).join('\n'))
      }

      const filename = `kadence-${type}-${new Date().toISOString().split('T')[0]}.csv`
      return new NextResponse(csvParts.join('\n'), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${filename}"`,
        },
      })
    }

    const data: Record<string, unknown> = {
      exportDate: new Date().toISOString(),
      version: '1.0',
    }
    if (goals) data.goals = goals
    if (focusSessions) data.focusSessions = focusSessions
    if (habits) data.habits = habits
    if (todos) data.todos = todos

    const filename = `kadence-${type}-${new Date().toISOString().split('T')[0]}.json`
    return new NextResponse(JSON.stringify(data, null, 2), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unauthorized'
    return NextResponse.json({ success: false, error: message }, { status: 401 })
  }
}
