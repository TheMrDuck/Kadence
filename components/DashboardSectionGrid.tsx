'use client'

import { useOrder, useUnlocked } from './ReorderProvider'
import SectionWrapper from './SectionWrapper'
import TodoListSection from './TodoListSection'
import ScheduleSection from './ScheduleSection'
import HabitSection from './HabitSection'
import PrayerTimesSection from './PrayerTimesSection'
import MotivationalQuote from './MotivationalQuote'
import DailyCheckIn from './DailyCheckIn'
import MoodHistory from './MoodHistory'
import QuestPanel from './QuestPanel'
import ExamCountdownSection from './ExamCountdownSection'

interface DashboardSectionGridProps {
    todos: any[]
    scheduleItems: any[]
    habits: any[]
    prayerTimes: any[]
    examsData: any[]
}

const COMPONENT_MAP: Record<string, React.ComponentType<any>> = {
    todo: TodoListSection,
    schedule: ScheduleSection,
    habits: HabitSection,
    prayer: PrayerTimesSection,
    quote: MotivationalQuote,
    checkin: DailyCheckIn,
    mood: MoodHistory,
    quest: QuestPanel,
    exams: ExamCountdownSection,
}

const TITLE_MAP: Record<string, string> = {
    todo: 'To-Do List',
    schedule: 'Schedule',
    habits: 'Daily Habits',
    prayer: 'Prayer Times',
    quote: 'Quote',
    checkin: 'Check-in',
    mood: 'Mood',
    quest: 'Quest',
    exams: 'Exams',
}

export default function DashboardSectionGrid({
    todos,
    scheduleItems,
    habits,
    prayerTimes,
    examsData,
}: DashboardSectionGridProps) {
    const order = useOrder()
    const isUnlocked = useUnlocked()

    const getProps = (id: string) => {
        switch (id) {
            case 'todo':
                return { initialData: todos }
            case 'schedule':
                return { items: scheduleItems }
            case 'habits':
                return { initialHabits: habits }
            case 'prayer':
                return { initialData: prayerTimes }
            case 'exams':
                return { initialData: examsData }
            default:
                return {}
        }
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 md:grid-cols-6 overflow-hidden">
            {order.map((id) => {
                const Component = COMPONENT_MAP[id]
                const title = TITLE_MAP[id]
                
                if (!Component) {
                    console.log('[DashboardSectionGrid] Unknown section:', id)
                    return null
                }

                console.log('[DashboardSectionGrid] Rendering section:', id, '- isUnlocked:', isUnlocked)

                return (
                    <SectionWrapper key={id} id={id} title={title}>
                        <Component {...getProps(id)} />
                    </SectionWrapper>
                )
            })}
        </div>
    )
}