import { ScheduleItem } from '@/types'

interface ScheduleSectionProps {
    schedule: {
        items: ScheduleItem[]
        dayOfWeek: string
        message?: string
    } | null
}

export default function ScheduleSection({ schedule }: ScheduleSectionProps) {
    if (!schedule || schedule.items.length === 0) {
        return (
            <div className="bg-card text-card-foreground rounded-2xl p-6 shadow-md border border-border animate-slide-up">
                <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-2">
                    <span className="text-3xl">📅</span>
                    Today&apos;s Schedule
                </h2>
                <div className="text-center py-8">
                    <p className="text-muted-foreground text-lg">
                        {schedule?.message || 'No classes today - Enjoy your day off! 🎉'}
                    </p>
                    <p className="text-muted-foreground text-sm mt-2">{schedule?.dayOfWeek}</p>
                </div>
            </div>
        )
    }

    return (
        <div className="bg-card text-card-foreground rounded-xl border border-border shadow-md p-6 animate-slide-up">
            <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-2">
                <span className="text-3xl">📅</span>
                {schedule.dayOfWeek}&apos;s Schedule
            </h2>
            <div className="space-y-3">
                {schedule.items.map((item) => (
                    <div
                        key={item.id}
                        className={`p-4 rounded-xl border-l-4 transition-all duration-300 hover:scale-[1.02] ${item.type === 'transportation'
                            ? 'bg-secondary/50 border-blue-400 hover:bg-secondary'
                            : 'bg-secondary/50 border-purple-400 hover:bg-secondary'
                            }`}
                    >
                        <div className="flex justify-between items-start">
                            <div>
                                <h3 className="font-semibold text-foreground text-lg">{item.title}</h3>
                                <p className="text-muted-foreground text-sm mt-1">
                                    {item.startTime} - {item.endTime}
                                </p>
                            </div>
                            <span className="text-2xl">
                                {item.type === 'transportation' ? '🚗' : '📚'}
                            </span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
