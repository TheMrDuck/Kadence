'use client'

import { useMemo } from 'react'
import { useOrder, DEFAULT_ORDER } from './ReorderProvider'
import { BookOpen } from 'lucide-react'
import { DrawablyButton } from 'drawably/react'
import EditingToolbar from './EditingToolbar'
import SectionWrapper from './SectionWrapper'
import HiddenSectionFilter from './HiddenSectionFilter'
import NotebookFolio from './NotebookFolio'
import TodaysFocus from './planner/TodaysFocus'
import RescheduleSuggestions from './planner/RescheduleSuggestions'
import MoodSelector from './MoodSelector'
import ScheduleSection from './ScheduleSection'
import TodoListSection from './TodoListSection'
import HabitSection from './HabitSection'
import dynamic from 'next/dynamic'
const DailyStreakCard = dynamic(() => import('./DailyStreakCard').then(mod => ({ default: mod.DailyStreakCard })), { ssr: false })
import PrayerTimesSection from './PrayerTimesSection'
import ExamCountdownSection from './ExamCountdownSection'

interface DashboardCanvasProps {
    scheduleItems: any[]
    prayerTimes: any
    examsData: any
    todos: any
    habits: any[]
    todaysBlocks: any[]
    header?: React.ReactNode
}

export default function DashboardCanvas({
    scheduleItems,
    prayerTimes,
    examsData,
    todos,
    habits,
    todaysBlocks,
    header,
}: DashboardCanvasProps) {
    const { isEditing, order, enterEditMode, animationsEnabled } = useOrder()

    // Memoize initial data to avoid deep-clone on every render
    const memoizedTodaysBlocks = useMemo(() => structuredClone(todaysBlocks), [todaysBlocks])
    const memoizedTodos = useMemo(() => structuredClone(todos), [todos])

    // Registration order — sections missing from `order` are appended in this
    // sequence (DEFAULT_ORDER covers historical ids; registry covers current ones).
    const sections: Array<{ id: string; title: string; content: React.ReactNode }> = [
        {
            id: 'todays-focus',
            title: "Today's Focus",
            content: (
                <SectionWrapper title="Today's Focus" id="todays-focus" variant="pinned">
                    <div data-onboarding="today-focus">
                        <TodaysFocus initialBlocks={memoizedTodaysBlocks} />
                    </div>
                </SectionWrapper>
            ),
        },
        {
            id: 'smart-suggestions',
            title: 'Insights',
            content: (
                <SectionWrapper title="Insights" id="smart-suggestions" variant="default">
                    <RescheduleSuggestions />
                </SectionWrapper>
            ),
        },
        {
            id: 'mood-checkin',
            title: 'Mood',
            content: (
                <SectionWrapper title="How are you feeling?" id="mood-checkin" variant="default">
                    <MoodSelector compact />
                </SectionWrapper>
            ),
        },
        {
            id: 'schedule',
            title: 'Schedule',
            content: (
                <SectionWrapper title="Schedule" id="schedule" variant="default">
                    <ScheduleSection items={scheduleItems} />
                </SectionWrapper>
            ),
        },
        {
            id: 'todo',
            title: 'Tasks & Intentions',
            content: (
                <SectionWrapper title="Tasks & Intentions" id="todo" variant="default">
                    <TodoListSection initialData={memoizedTodos} />
                </SectionWrapper>
            ),
        },
        {
            id: 'habits',
            title: 'Habits',
            content: (
                <SectionWrapper title="Habits" id="habits" variant="default">
                    <HabitSection initialHabits={habits} />
                </SectionWrapper>
            ),
        },
        {
            id: 'daily-streak',
            title: 'Daily Streak',
            content: (
                <SectionWrapper title="Daily Streak" id="daily-streak">
                    <DailyStreakCard />
                </SectionWrapper>
            ),
        },
        {
            id: 'prayer',
            title: 'Prayer Times',
            content: (
                <SectionWrapper title="Prayer Times" id="prayer">
                    <PrayerTimesSection initialData={prayerTimes} isLoading={false} />
                </SectionWrapper>
            ),
        },
        ...(examsData && examsData.deadlines && examsData.deadlines.length > 0
            ? [{
                id: 'exams',
                title: 'Upcoming Exams',
                content: (
                    <SectionWrapper title="Upcoming Exams" id="exams">
                        <ExamCountdownSection initialData={examsData} />
                    </SectionWrapper>
                ),
            }]
            : []),
    ]

    const byId = new Map(sections.map(s => [s.id, s]))
    const registrationIds = sections.map(s => s.id)

    // Effective render order: persisted `order` first, then any known section
    // missing from it appended via DEFAULT_ORDER, then registry-only ids.
    const effectiveIds = [
        ...order.filter(id => byId.has(id)),
        ...DEFAULT_ORDER.filter(id => byId.has(id) && !order.includes(id)),
        ...registrationIds.filter(id => !order.includes(id) && !DEFAULT_ORDER.includes(id)),
    ]

    // Left Page (Verso): Overview, Anchor Timeline, Mental State & Streaks
    const LEFT_PAGE_SECTION_IDS = new Set([
        'todays-focus',
        'schedule',
        'daily-streak',
        'mood-checkin',
        'prayer',
        'exams',
    ])

    const leftSections = effectiveIds
        .filter(id => LEFT_PAGE_SECTION_IDS.has(id))
        .map(id => byId.get(id))
        .filter(Boolean) as Array<{ id: string; title: string; content: React.ReactNode }>

    // Right Page (Recto): Intentions, Actionable Tasks, Habits & Insights
    const rightSections = effectiveIds
        .filter(id => !LEFT_PAGE_SECTION_IDS.has(id))
        .map(id => byId.get(id))
        .filter(Boolean) as Array<{ id: string; title: string; content: React.ReactNode }>

    return (
        <>
            <EditingToolbar />

            {/* ── LIVING NOTEBOOK TWO-PAGE SPREAD ──
                Desktop (≥1024px): Two facing pages (Left: Focus & Timeline, Right: Tasks & Habits)
                Mobile/Tablet (<1024px): Continuous single page scrolling naturally */}
            <div
                className={`journal-canvas notebook-two-page-canvas w-full grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10 items-start pb-12 ${isEditing ? 'editing' : ''} ${!animationsEnabled ? 'dashboard-animations-disabled' : ''}`}
                data-editing={isEditing ? 'true' : undefined}
            >
                {/* ── LEFT PAGE (Verso) ── */}
                <div className="notebook-page notebook-page-left w-full grid grid-cols-1 sm:grid-cols-2 gap-4 items-start min-w-0 lg:pr-3">
                    {header && (
                        <div className="sm:col-span-2 w-full mb-1">
                            {header}
                        </div>
                    )}
                    {leftSections.map(section => (
                        <HiddenSectionFilter key={section.id} id={section.id} title={section.title}>
                            {section.content}
                        </HiddenSectionFilter>
                    ))}
                </div>

                {/* ── RIGHT PAGE (Recto) ── */}
                <div className="notebook-page notebook-page-right w-full flex flex-col gap-4 items-start min-w-0 lg:pl-3">
                    {/* Right page top folio title & arrange control */}
                    <div className="w-full flex items-center justify-between border-b border-border/40 pb-2 mb-1">
                        <div className="flex items-center gap-2 text-muted-foreground/70 font-mono text-[11px] uppercase tracking-wider">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary/60 inline-block" />
                            <span>Tasks, Habits & Intentions</span>
                        </div>
                        {!isEditing && (
                            <button
                                onClick={() => enterEditMode()}
                                className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-muted-foreground/60 hover:text-foreground transition-colors px-2 py-0.5 rounded hover:bg-muted/30 cursor-pointer"
                                aria-label="Arrange journal sections"
                                title="Arrange sections: reorder, hide or customize"
                            >
                                <BookOpen size={11} className="opacity-60" />
                                <span>Arrange Page</span>
                            </button>
                        )}
                    </div>
                    {rightSections.map(section => (
                        <HiddenSectionFilter key={section.id} id={section.id} title={section.title}>
                            {section.content}
                        </HiddenSectionFilter>
                    ))}
                </div>
            </div>
        </>
    )
}
