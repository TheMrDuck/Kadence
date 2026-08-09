'use client'

import { useRef, useEffect, useCallback } from 'react'
import { useOrder } from './ReorderProvider'
import EditingToolbar from './EditingToolbar'
import SectionWrapper from './SectionWrapper'
import HiddenSectionFilter from './HiddenSectionFilter'
import TodaysFocus from './planner/TodaysFocus'
import RescheduleSuggestions from './planner/RescheduleSuggestions'
import MoodSelector from './MoodSelector'
import ScheduleSection from './ScheduleSection'
import TodoListSection from './TodoListSection'
import HabitSection from './HabitSection'
import { DailyStreakCard } from './DailyStreakCard'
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
    const { isEditing, positions, canvasHeight, setCanvasHeight, enterEditMode } = useOrder()
    const canvasRef = useRef<HTMLDivElement>(null)

    // Recalculate canvas height based on section positions (all %)
    const recalcCanvasHeight = useCallback(() => {
        if (!canvasRef.current) return
        const sections = canvasRef.current.querySelectorAll('[data-section-id]')
        if (sections.length === 0) return

        let maxBottomPercent = 0
        const canvasHeightPx = canvasRef.current.clientHeight || window.innerHeight * 0.8

        sections.forEach((el) => {
            const htmlEl = el as HTMLElement
            const topStyle = htmlEl.style.top
            const heightPx = htmlEl.offsetHeight

            if (topStyle && topStyle.endsWith('%')) {
                const topPercent = parseFloat(topStyle)
                const bottomPercent = topPercent + (heightPx / canvasHeightPx) * 100
                if (bottomPercent > maxBottomPercent) {
                    maxBottomPercent = bottomPercent
                }
            }
        })

        const minCanvasHeight = Math.max(600, window.innerHeight * 0.6)
        const calculatedHeight = maxBottomPercent > 0
            ? (maxBottomPercent / 100) * canvasHeightPx
            : minCanvasHeight
        const finalHeight = Math.max(minCanvasHeight, calculatedHeight + 80)

        setCanvasHeight(finalHeight)
    }, [setCanvasHeight])

    // Recalculate on mount (after sections render) and on window resize
    useEffect(() => {
        const timer = setTimeout(recalcCanvasHeight, 200)
        return () => clearTimeout(timer)
    }, [recalcCanvasHeight])

    useEffect(() => {
        const onResize = () => recalcCanvasHeight()
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
    }, [recalcCanvasHeight])

    // Recalculate when entering edit mode
    useEffect(() => {
        if (isEditing) {
            const timer = setTimeout(recalcCanvasHeight, 150)
            return () => clearTimeout(timer)
        }
    }, [isEditing, recalcCanvasHeight])

    // Recalculate when positions change (debounced)
    useEffect(() => {
        if (!isEditing) return
        const timer = setTimeout(recalcCanvasHeight, 50)
        return () => clearTimeout(timer)
    }, [positions, isEditing, recalcCanvasHeight])

    return (
        <>
            <EditingToolbar />

            {/* Reorder button — visible when not editing */}
            {!isEditing && (
                <button
                    onClick={() => enterEditMode()}
                    className="fixed top-20 right-4 z-50 flex items-center gap-1 px-3 py-2 text-sm bg-muted text-muted-foreground rounded-lg hover:bg-muted/80 transition-colors md:right-8 shadow-lg border border-border min-h-[44px]"
                    aria-label="Enter reorder mode to arrange sections"
                >
                    <span className="text-sm">✦</span>
                    <span>Reorder</span>
                </button>
            )}

            {/* ── FREE-FORM CANVAS — always rendered, positions persist across edit/view modes ── */}
            <div
                ref={canvasRef}
                className="journal-canvas"
                style={{
                    position: 'relative',
                    minHeight: canvasHeight ? `${canvasHeight}px` : '60vh',
                    width: '100%',
                }}
            >
                <HiddenSectionFilter id="todays-focus" title="Today's Focus">
                    <SectionWrapper title="Today's Focus" id="todays-focus" variant="pinned">
                        <div data-onboarding="today-focus">
                            <TodaysFocus initialBlocks={JSON.parse(JSON.stringify(todaysBlocks))} />
                        </div>
                    </SectionWrapper>
                </HiddenSectionFilter>

                <HiddenSectionFilter id="smart-suggestions" title="Smart Suggestions">
                    <SectionWrapper title="Smart Suggestions" id="smart-suggestions" variant="default">
                        <RescheduleSuggestions />
                    </SectionWrapper>
                </HiddenSectionFilter>

                <HiddenSectionFilter id="mood-checkin" title="Mood">
                    <SectionWrapper title="How are you feeling?" id="mood-checkin" variant="default">
                        <MoodSelector compact />
                    </SectionWrapper>
                </HiddenSectionFilter>

                <HiddenSectionFilter id="schedule" title="Schedule">
                    <SectionWrapper title="Schedule" id="schedule" variant="default">
                        <ScheduleSection items={scheduleItems} />
                    </SectionWrapper>
                </HiddenSectionFilter>

                <HiddenSectionFilter id="todo" title="To-do">
                    <SectionWrapper title="To-do" id="todo" variant="default">
                        <TodoListSection initialData={JSON.parse(JSON.stringify(todos))} />
                    </SectionWrapper>
                </HiddenSectionFilter>

                <HiddenSectionFilter id="habits" title="Habits">
                    <SectionWrapper title="Habits" id="habits" variant="default">
                        <HabitSection initialHabits={habits} />
                    </SectionWrapper>
                </HiddenSectionFilter>

                <HiddenSectionFilter id="daily-streak" title="Daily Streak">
                    <SectionWrapper title="Daily Streak" id="daily-streak" variant="sticky-yellow">
                        <DailyStreakCard />
                    </SectionWrapper>
                </HiddenSectionFilter>

                <HiddenSectionFilter id="prayer" title="Prayer Times">
                    <SectionWrapper title="Prayer Times" id="prayer" variant="sticky-blue">
                        <PrayerTimesSection initialData={prayerTimes} isLoading={false} />
                    </SectionWrapper>
                </HiddenSectionFilter>

                {examsData && examsData.deadlines && examsData.deadlines.length > 0 && (
                    <HiddenSectionFilter id="exams" title="Upcoming Exams">
                        <SectionWrapper title="Upcoming Exams" id="exams" variant="sticky-pink">
                            <ExamCountdownSection initialData={examsData} />
                        </SectionWrapper>
                    </HiddenSectionFilter>
                )}
            </div>
        </>
    )
}
