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
            <div className="bg-white/60 dark:bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-gray-200 dark:border-white/20 animate-slide-up">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <span className="text-3xl">📅</span>
                    Today&apos;s Schedule
                </h2>
                <div className="text-center py-8">
                    <p className="text-gray-600 dark:text-gray-300 text-lg">
                        {schedule?.message || 'No classes today - Enjoy your day off! 🎉'}
                    </p>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-2">{schedule?.dayOfWeek}</p>
                </div>
            </div>
        )
    }

    return (
        <div className="bg-white/60 dark:bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-gray-200 dark:border-white/20 animate-slide-up">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <span className="text-3xl">📅</span>
                {schedule.dayOfWeek}&apos;s Schedule
            </h2>
            <div className="space-y-3">
                {schedule.items.map((item) => (
                    <div
                        key={item.id}
                        className={`p-4 rounded-xl border-l-4 transition-all duration-300 hover:scale-[1.02] ${item.type === 'transportation'
                            ? 'bg-blue-500/10 dark:bg-blue-500/20 border-blue-400 hover:bg-blue-500/20 dark:hover:bg-blue-500/30'
                            : 'bg-purple-500/10 dark:bg-purple-500/20 border-purple-400 hover:bg-purple-500/20 dark:hover:bg-purple-500/30'
                            }`}
                    >
                        <div className="flex justify-between items-start">
                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-white text-lg">{item.title}</h3>
                                <p className="text-gray-600 dark:text-gray-300 text-sm mt-1">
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
