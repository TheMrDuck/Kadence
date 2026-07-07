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

const SIDEBAR_IDS = ['quote', 'checkin', 'mood', 'quest']
const TOP_SECTIONS = ['todays-focus', 'daily-streak', 'progress-insights', 'explore', 'active-goals']

export default function DashboardGrid({
    todos,
    scheduleItems,
    habits,
    prayerTimes,
    examsData,
}: DashboardGridProps) {
    const { order, hiddenSections } = useOrder()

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

    const getSectionTitle = (id: string): string | undefined => {
        switch (id) {
            case 'todo': return 'Tasks'
            case 'schedule': return 'Schedule'
            case 'habits': return 'Habits'
            case 'prayer': return 'Prayer Times'
            case 'exams': return 'Exam Countdown'
            case 'quote': return 'Daily Quote'
            case 'checkin': return 'Check-in'
            case 'mood': return 'Mood'
            case 'quest': return 'Quests'
            default: return undefined
        }
    }

    const renderSection = (id: string) => (
        <SectionWrapper key={id} id={id} title={getSectionTitle(id)}>
            {getComponent(id)}
        </SectionWrapper>
    )

    // Asymmetric layout: main content vs sidebar (exclude top-level sections rendered in page.tsx)
    const gridOrder = order.filter(id => !TOP_SECTIONS.includes(id) && !hiddenSections.has(id))
    const mainContent = gridOrder.filter(id => !SIDEBAR_IDS.includes(id))
    const sidebarContent = gridOrder.filter(id => SIDEBAR_IDS.includes(id))

    return (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 lg:gap-5">
            {/* Main Column */}
            <div className="flex flex-col gap-4 lg:gap-5">
                {mainContent.map((id) => renderSection(id))}
            </div>
            {/* Sidebar Column */}
            <div className="flex flex-col gap-4 lg:gap-5">
                {sidebarContent.map((id) => renderSection(id))}
            </div>
        </div>
    )
}
