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
    const { order } = useOrder()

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

    const renderSection = (id: string) => (
        <SectionWrapper key={id} id={id}>
            {getComponent(id)}
        </SectionWrapper>
    )

    // Split order into two columns (alternating)
    const leftColumn: string[] = []
    const rightColumn: string[] = []
    
    order.forEach((id, index) => {
        if (index % 2 === 0) {
            leftColumn.push(id)
        } else {
            rightColumn.push(id)
        }
    })

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5">
            {/* Left Column */}
            <div className="flex flex-col gap-4 lg:gap-5">
                {leftColumn.map((id) => renderSection(id))}
            </div>
            {/* Right Column */}
            <div className="flex flex-col gap-4 lg:gap-5">
                {rightColumn.map((id) => renderSection(id))}
            </div>
        </div>
    )
}