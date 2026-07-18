'use client'

import { useOrder, useUnlocked } from './ReorderProvider'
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
import { Eye } from 'lucide-react'
import { useRoleLabels } from '@/hooks/useRoleLabels'

interface DashboardGridProps {
    todos: any
    scheduleItems: any
    habits: any
    prayerTimes: any
    examsData: any
}

const SIDEBAR_IDS = ['quote', 'checkin', 'mood', 'quest']
const TOP_SECTIONS = ['todays-focus', 'daily-streak', 'progress-insights']

export default function DashboardGrid({
    todos,
    scheduleItems,
    habits,
    prayerTimes,
    examsData,
}: DashboardGridProps) {
    const { order, hiddenSections, toggleSectionHidden } = useOrder()
    const isUnlocked = useUnlocked()
    const { exams: examsLabel } = useRoleLabels()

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
            case 'exams': return `${examsLabel} Countdown`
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

    const renderGhost = (id: string) => {
        const title = getSectionTitle(id)
        return (
            <div
                key={`ghost-${id}`}
                onClick={() => toggleSectionHidden(id)}
                className="w-full p-4 rounded-lg border-2 border-dashed border-primary/30 bg-primary/5 hover:bg-primary/10 hover:border-primary/50 transition-all text-left flex items-center gap-3 group cursor-pointer"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') toggleSectionHidden(id) }}
                aria-label={`Show ${title || id}`}
            >
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Eye size={16} className="text-primary/60 group-hover:text-primary transition-colors" />
                </div>
                <div>
                    <div className="text-sm font-medium text-foreground/70 group-hover:text-foreground transition-colors">
                        {title || id}
                    </div>
                    <div className="text-xs text-muted-foreground/50 group-hover:text-muted-foreground transition-colors">
                        Click to show
                    </div>
                </div>
            </div>
        )
    }

    // Asymmetric layout: main content vs sidebar (exclude top-level sections rendered in page.tsx)
    const gridOrder = order.filter(id => !TOP_SECTIONS.includes(id))
    const mainIds = gridOrder.filter(id => !SIDEBAR_IDS.includes(id))
    const sidebarIds = gridOrder.filter(id => SIDEBAR_IDS.includes(id))

    const mainContent = mainIds.map(id => hiddenSections.has(id) ? (isUnlocked ? renderGhost(id) : null) : renderSection(id))
    const sidebarContent = sidebarIds.map(id => hiddenSections.has(id) ? (isUnlocked ? renderGhost(id) : null) : renderSection(id))

    return (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 lg:gap-5">
            {/* Main Column */}
            <div className="flex flex-col gap-4 lg:gap-5">
                {mainContent}
            </div>
            {/* Sidebar Column */}
            <div className="flex flex-col gap-4 lg:gap-5">
                {sidebarContent}
            </div>
        </div>
    )
}
