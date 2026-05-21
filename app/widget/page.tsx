import {
    getPrayerTimes,
    getTodos,
    getHabits
} from '@/lib/data'
import { getUserIdFromCookies } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function WidgetPage() {
    const { userId } = await getUserIdFromCookies()
    if (!userId) {
        return <div className="min-h-screen bg-background text-foreground flex items-center justify-center">Please log in to view your widget</div>
    }

    const [prayerTimes, todos, habits] = await Promise.all([
        getPrayerTimes(),
        getTodos(userId),
        getHabits(userId)
    ])

    const activeTodos = todos.filter(t => !t.isCompleted).slice(0, 3)
    const incompleteHabits = habits.filter(h => !h.completed).slice(0, 3)

    // Get next prayer
    const now = new Date()
    const currentHours = now.getHours()
    const currentMinutes = now.getMinutes()
    const currentTime = currentHours * 60 + currentMinutes

    const prayerOrder = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const
    let nextPrayer = 'isha'

    if (prayerTimes) {
        for (const prayer of prayerOrder) {
            const [h, m] = prayerTimes[prayer].split(':').map(Number)
            if (h * 60 + m > currentTime) {
                nextPrayer = prayer
                break
            }
        }
    }

    return (
        <main className="min-h-screen bg-background text-foreground p-4">
            <div className="max-w-md mx-auto space-y-4">
                <h1 className="text-2xl font-bold text-center mb-6">⚡ Quick View</h1>

                {/* Next Prayer */}
                {prayerTimes && (
                    <div className="glass-card rounded-xl p-4">
                        <p className="text-sm text-muted-foreground">Next Prayer</p>
                        <p className="text-2xl font-bold capitalize">
                            {nextPrayer}: {String(prayerTimes[nextPrayer as keyof typeof prayerTimes])}
                        </p>
                    </div>
                )}

                {/* Top Priorities */}
                <div className="glass-card rounded-xl p-4">
                    <h2 className="font-semibold mb-3">📋 Top Priorities</h2>
                    {activeTodos.length > 0 ? (
                        <ul className="space-y-2">
                            {activeTodos.map(todo => (
                                <li key={todo.id} className="text-sm flex items-center gap-2">
                                    <span className={`w-2 h-2 rounded-full ${todo.priority === 'high' ? 'bg-red-500' :
                                        todo.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                                        }`} />
                                    {todo.title}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-muted-foreground">No active todos!</p>
                    )}
                </div>

                {/* Habits to Complete */}
                <div className="glass-card rounded-xl p-4">
                    <h2 className="font-semibold mb-3">🎯 Habits Today</h2>
                    {incompleteHabits.length > 0 ? (
                        <ul className="space-y-2">
                            {incompleteHabits.map(habit => (
                                <li key={habit.id} className="text-sm flex items-center gap-2">
                                    <span className="text-muted-foreground">○</span>
                                    {habit.title}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-green-500">All habits complete! 🎉</p>
                    )}
                </div>

                {/* Back Link */}
                <a
                    href="/"
                    className="block text-center text-sm text-primary hover:underline"
                >
                    ← Back to Full Dashboard
                </a>
            </div>
        </main>
    )
}
