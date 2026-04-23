'use client'

import { useOrder } from './ReorderProvider'
import SectionWrapper from './SectionWrapper'
import TodoListSection from './TodoListSection'
import ScheduleSection from './ScheduleSection'
import HabitSection from './HabitSection'
import PrayerTimesSection from './PrayerTimesSection'
import MotivationalQuote from '@/components/MotivationalQuote'
import DailyCheckIn from '@/components/DailyCheckIn'
import MoodHistory from '@/components/MoodHistory'
import QuestPanel from '@/components/QuestPanel'
import ExamCountdownSection from '@/components/ExamCountdownSection'

interface DashboardGridProps {
    todos: any
    scheduleItems: any
    habits: any
    prayerTimes: any
    examsData: any
}

export default function DashboardGrid({
    todos,
    scheduleItems,
    habits,
    prayerTimes,
    examsData,
}: DashboardGridProps) {
    const order = useOrder()

    console.log('[DashboardGrid] Order:', order)

    const getComponent = (id: string) => {
        switch (id) {
            case 'todo': return <TodoListSection initialData={todos} />
            case 'schedule': return <ScheduleSection items={scheduleItems} />
            case 'habits': return <HabitSection initialHabits={habits} />
            case 'prayer': return <PrayerTimesSection initialData={prayerTimes} />
            case 'quote': return <MotivationalQuote />
            case 'checkin': return <DailyCheckIn />
            case 'mood': return <MoodHistory />
            case 'quest': return <QuestPanel />
            case 'exams': return <ExamCountdownSection initialData={examsData} />
            default: return null
        }
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 md:gap-6 overflow-hidden">
            {order.map((id) => {
                console.log('[DashboardGrid] Rendering:', id)
                return (
                    <SectionWrapper key={id} id={id}>
                        {getComponent(id)}
                    </SectionWrapper>
                )
            })}
        </div>
    )
}