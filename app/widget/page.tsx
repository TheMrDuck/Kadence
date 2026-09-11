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
        return <div className="min-h-dvh bg-background text-foreground flex items-center justify-center text-sm">Please log in to view your widget</div>
    }

    const [prayerTimes, todos, habits] = await Promise.all([
        getPrayerTimes(),
        getTodos(userId),
        getHabits(userId)
    ])

    const activeTodos = todos.filter(t => !t.isCompleted).slice(0, 3)
    const incompleteHabits = habits.filter(h => !h.completed).slice(0, 3)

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
        <main className="min-h-dvh bg-background text-foreground p-4">
            <div className="max-w-md mx-auto space-y-3">
                <h1 className="text-lg font-bold text-center mb-4">Quick View</h1>

                {prayerTimes && (
                    <div className="glass-mobile rounded-xl p-3">
                        <p className="text-[10px] md:text-sm text-muted-foreground">Next Prayer</p>
                        <p className="text-base font-bold capitalize">
                            {nextPrayer}: {String(prayerTimes[nextPrayer as keyof typeof prayerTimes])}
                        </p>
                    </div>
                )}

                <div className="glass-mobile rounded-xl p-3">
                    <h2 className="text-xs font-semibold mb-2">Top Priorities</h2>
                    {activeTodos.length > 0 ? (
                        <ul className="space-y-1.5">
                            {activeTodos.map(todo => (
                                <li key={todo.id} className="text-xs flex items-center gap-2">
                                    <span className={`w-1.5 h-1.5 rounded-full ${todo.priority === 'high' ? 'bg-destructive' : todo.priority === 'medium' ? 'bg-ochre' : 'bg-verdigris'}`} />
                                    {todo.title}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-xs text-muted-foreground">No active todos!</p>
                    )}
                </div>

                <div className="glass-mobile rounded-xl p-3">
                    <h2 className="text-xs font-semibold mb-2">Habits Today</h2>
                    {incompleteHabits.length > 0 ? (
                        <ul className="space-y-1.5">
                            {incompleteHabits.map(habit => (
                                <li key={habit.id} className="text-xs flex items-center gap-2">
                                    <span className="text-muted-foreground">○</span>
                                    {habit.title}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-xs text-green-500">All habits complete!</p>
                    )}
                </div>

                <a href="/" className="block text-center text-xs text-primary hover:underline py-2">
                    Back to Full Dashboard
                </a>
            </div>
        </main>
    )
}
