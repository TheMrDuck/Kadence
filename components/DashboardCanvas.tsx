'use client'

import { useMemo } from 'react'
import { useOrder, DEFAULT_ORDER } from './ReorderProvider'
import { BookOpen } from 'lucide-react'
import { DrawablyButton } from 'drawably/react'
import EditingToolbar from './EditingToolbar'
import SectionWrapper from './SectionWrapper'
import HiddenSectionFilter from './HiddenSectionFilter'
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
}

export default function DashboardCanvas({
    scheduleItems,
    prayerTimes,
    examsData,
    todos,
    habits,
    todaysBlocks,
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

    return (
        <>
            <EditingToolbar />



            {/* ── LIVING NOTEBOOK & JOURNAL FOLIO SPREAD ── */}
            <div className="notebook-desk-container">
                <div className="notebook-folio-spread">
                    {/* Spine binding stitches */}
                    <div className="notebook-spine-binding" aria-hidden="true">
                        <span className="notebook-stitch" />
                        <span className="notebook-stitch" />
                        <span className="notebook-stitch" />
                        <span className="notebook-stitch" />
                        <span className="notebook-stitch" />
                        <span className="notebook-stitch" />
                    </div>

                    {/* Red / Ochre Margin Line (classic legal / diary margin) */}
                    <div className="notebook-margin-line" aria-hidden="true" />

                    {/* Silk bookmark ribbon hanging from top edge */}
                    <div className="notebook-ribbon" aria-hidden="true" title="Living Journal Ribbon Marker" />

                    <div className="notebook-folio-content">
                        {/* Discreet page arrangement control */}
                        {!isEditing && (
                            <div className="flex justify-end mb-2">
                                <button
                                    onClick={() => enterEditMode()}
                                    className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-muted-foreground/60 hover:text-foreground transition-colors px-2.5 py-1 rounded-md hover:bg-muted/30 cursor-pointer"
                                    aria-label="Arrange journal sections"
                                    title="Arrange sections: reorder, hide or customize"
                                >
                                    <BookOpen size={12} className="opacity-60" />
                                    <span>Arrange Page</span>
                                </button>
                            </div>
                        )}

                        {/* ── RESPONSIVE SEMANTIC CSS GRID — content-driven, no absolute coordinates ──
                            <768px: 1 column · 768–1023px: 2 columns · ≥1024px: 12-column layout
                            Cards flow in `order`; each section carries its own column span (SectionWrapper). */}
                        <div
                            className={`journal-canvas w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 lg:gap-6 items-start pb-12 ${isEditing ? 'editing' : ''} ${!animationsEnabled ? 'dashboard-animations-disabled' : ''}`}
                            data-editing={isEditing ? 'true' : undefined}
                        >
                            {effectiveIds.map(id => {
                                const section = byId.get(id)
                                if (!section) return null
                                return (
                                    <HiddenSectionFilter key={id} id={section.id} title={section.title}>
                                        {section.content}
                                    </HiddenSectionFilter>
                                )
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}
