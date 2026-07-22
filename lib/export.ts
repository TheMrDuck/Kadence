interface Goal {
    name: string
    type: string
    status: string
    currentStreak: number
    longestStreak: number
    progressValue: number
    targetValue: number | null
}

interface FocusSession {
    goalName: string | null
    duration: number
    completedAt: string
}

interface Habit {
    title: string
    category: string | null
    completed: boolean
    lastCompletedAt: string | null
}

interface Todo {
    title: string
    description: string | null
    isCompleted: boolean
    priority: string
    dueDate: string | null
}

export function exportGoalsToCSV(goals: Goal[]): string {
    const headers = ['Name', 'Type', 'Status', 'Current Streak', 'Longest Streak', 'Progress', 'Target']
    const rows = goals.map(g => [
        g.name,
        g.type,
        g.status,
        g.currentStreak.toString(),
        g.longestStreak.toString(),
        g.progressValue.toString(),
        g.targetValue?.toString() || 'N/A'
    ])

    return [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n')
}

export function exportSessionsToCSV(sessions: FocusSession[]): string {
    const headers = ['Goal', 'Duration (min)', 'Completed At']
    const rows = sessions.map(s => [
        s.goalName || 'General Focus',
        s.duration.toString(),
        new Date(s.completedAt).toLocaleString()
    ])

    return [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n')
}

export function exportHabitsToCSV(habits: Habit[]): string {
    const headers = ['Title', 'Category', 'Completed', 'Last Completed']
    const rows = habits.map(h => [
        h.title,
        h.category || 'General',
        h.completed ? 'Yes' : 'No',
        h.lastCompletedAt ? new Date(h.lastCompletedAt).toLocaleString() : 'Never',
    ])

    return [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n')
}

export function exportTodosToCSV(todos: Todo[]): string {
    const headers = ['Title', 'Description', 'Completed', 'Priority', 'Due Date']
    const rows = todos.map(t => [
        t.title,
        t.description || '',
        t.isCompleted ? 'Yes' : 'No',
        t.priority,
        t.dueDate ? new Date(t.dueDate).toLocaleDateString() : 'No due date',
    ])

    return [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n')
}

export function downloadFile(content: string, filename: string, mimeType: string = 'text/csv') {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
}

export function exportStatsReport(data: {
    goals: Goal[],
    sessions: FocusSession[],
}): string {
    const date = new Date().toLocaleDateString()
    let report = `Kadence Progress Report - ${date}\n\n`

    report += `=== OVERVIEW ===\n`
    report += `Active Goals: ${data.goals.filter(g => g.status === 'ACTIVE').length}\n`
    report += `Focus Sessions: ${data.sessions.length}\n`
    report += `Total Focus Time: ${data.sessions.reduce((sum, s) => sum + s.duration, 0)} minutes\n\n`

    report += `=== GOALS ===\n`
    data.goals.forEach(g => {
        report += `\n${g.name} (${g.type})\n`
        report += `  Status: ${g.status}\n`
        report += `  Streak: ${g.currentStreak} days (Best: ${g.longestStreak})\n`
        if (g.targetValue) {
            report += `  Progress: ${g.progressValue}/${g.targetValue}\n`
        }
    })

    report += `\n=== RECENT FOCUS SESSIONS ===\n`
    data.sessions.slice(0, 10).forEach(s => {
        report += `${s.goalName || 'General'} - ${s.duration}min - ${new Date(s.completedAt).toLocaleDateString()}\n`
    })

    return report
}
