'use client'

import { useRef, useEffect, useCallback, useMemo, useState } from 'react'
import { useOrder } from './ReorderProvider'
import { Move } from 'lucide-react'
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
    const { isEditing, isDragging, positions, canvasHeight, setCanvasHeight, enterEditMode, animationsEnabled, hiddenSections, layoutReady } = useOrder()
    const canvasRef = useRef<HTMLDivElement>(null)
    const lastHeightRef = useRef<number>(0)
    const [isMobile, setIsMobile] = useState(false)

    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768)
        checkMobile()
        window.addEventListener('resize', checkMobile)
        return () => window.removeEventListener('resize', checkMobile)
    }, [])

    // Memoize initial data to avoid deep-clone on every render
    const memoizedTodaysBlocks = useMemo(() => structuredClone(todaysBlocks), [todaysBlocks])
    const memoizedTodos = useMemo(() => structuredClone(todos), [todos])

    // ── Analytical canvas height — no DOM feedback loop ──────────────────────────
    //
    // Root cause of the drift: `top: pos.y%` on abs-positioned children resolves
    // against the canvas explicit `height` (not `minHeight`). Measuring offsetTop then
    // feeding it back into canvasHeight creates a geometric growth loop:
    //
    //   canvasHeight=H → offsetTop = pos.y/100 * H → maxBottom = offsetTop + sectionH
    //   → newH = maxBottom + BUFFER → newOffsetTop = pos.y/100 * newH → ...
    //
    // Fix: solve the fixed-point equation analytically for each section.
    // A section at percentage p with intrinsic height H is stable when:
    //
    //   CH = p * CH + H + BUFFER
    //   CH * (1 - p) = H + BUFFER
    //   CH = (H + BUFFER) / (1 - p)
    //
    // We compute this for every section and take the max — this is the exact height
    // at which no further recalculation would produce a different value.
    // scrollHeight gives each section's intrinsic content height, which is
    // independent of the canvas size, so it does not participate in the loop.
    const recalcCanvasHeight = useCallback(() => {
        if (!canvasRef.current) return
        const sections = canvasRef.current.querySelectorAll('[data-section-id]')
        if (sections.length === 0) return

        const BUFFER = 80
        let analyticalHeight = 0

        sections.forEach((el) => {
            const htmlEl = el as HTMLElement
            // SectionWrapper sets inline style top: "X%" — read it directly.
            const topStr = htmlEl.style.top          // e.g. "72%"
            const p = topStr ? parseFloat(topStr) / 100 : 0  // e.g. 0.72
            // scrollHeight is the intrinsic content height — stable regardless of canvas size
            const H = htmlEl.scrollHeight || htmlEl.offsetHeight

            if (p < 1 && H > 0) {
                const sectionCH = (H + BUFFER) / (1 - p)
                analyticalHeight = Math.max(analyticalHeight, sectionCH)
            }
        })

        const minCanvasHeight = Math.max(600, window.innerHeight * 0.6)
        const finalHeight = Math.max(minCanvasHeight, Math.ceil(analyticalHeight))

        // ≥2px threshold prevents pointless re-renders from sub-pixel rounding
        if (Math.abs(finalHeight - lastHeightRef.current) >= 2) {
            lastHeightRef.current = finalHeight
            setCanvasHeight(finalHeight)
        }
    }, [setCanvasHeight])

    // Prevent recalculation during drag by using a ref that tracks dragging state
    const isDraggingRef = useRef(false)
    const setIsDragging = useCallback((v: boolean) => {
        isDraggingRef.current = v
    }, [])

    // ── Canvas height is FIXED and only recalculated in EDIT MODE ──────────────────
    //
    // Root cause of drift: `top: pos.y%` on abs-positioned children resolves against
    // the canvas explicit `height` (not `minHeight`). When canvas height changes, sections with percentage
    // `top` visually shift even though their percentage positions haven't changed.
    //
    // The previous code recalculated canvas height on every position change, resize, etc.,
    // creating a feedback loop: canvasHeight changes → section visual positions shift →
    // recalcCanvasHeight sees new positions → canvasHeight changes again.
    //
    // FIX: Only recalculate canvas height in EDIT MODE. In view mode, use a stable
    // height (initial calculation + window resize only). This prevents the feedback loop
    // and keeps sections visually stable when not editing.

    // Initial calculation on mount (after sections render) and on window resize
    // Only run when layout is ready (positions loaded and sections rendered)
    // Skip if canvasHeight was already restored from localStorage — prevents
    // overwriting the correct persisted height with a calculation based on
    // incomplete section content (scrollHeight not finalized yet at 200ms)
    useEffect(() => {
        if (!layoutReady) return
        if (canvasHeight > 0) return
        const timer = setTimeout(recalcCanvasHeight, 200)
        return () => clearTimeout(timer)
    }, [recalcCanvasHeight, layoutReady, canvasHeight])

    useEffect(() => {
        const onResize = () => recalcCanvasHeight()
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
    }, [recalcCanvasHeight, layoutReady])

    // Recalculate when entering edit mode
    useEffect(() => {
        if (isEditing) {
            const timer = setTimeout(recalcCanvasHeight, 150)
            return () => clearTimeout(timer)
        }
    }, [isEditing, recalcCanvasHeight])

    // Recalculate when positions change (debounced) — ONLY in edit mode, skip during active drag
    useEffect(() => {
        if (!isEditing || isDraggingRef.current) return
        const timer = setTimeout(recalcCanvasHeight, 50)
        return () => clearTimeout(timer)
    }, [positions, isEditing, recalcCanvasHeight])

    // Recalculate canvas height after drag ends (only in edit mode)
    useEffect(() => {
        if (!isEditing || isDraggingRef.current) return
        const timer = setTimeout(recalcCanvasHeight, 100)
        return () => clearTimeout(timer)
    }, [isDragging, isEditing, recalcCanvasHeight])

    // Also recalculate when sections are added/removed (hidden sections change) - only in edit mode
    useEffect(() => {
        if (!isEditing || isDraggingRef.current) return
        recalcCanvasHeight()
    }, [hiddenSections, isEditing, recalcCanvasHeight])

    // Sync isDraggingRef with isDragging state
    useEffect(() => {
        isDraggingRef.current = isDragging
    }, [isDragging])

    return (
        <>
            <EditingToolbar />

            {/* Reorder button — visible when not editing */}
            {!isEditing && (
                <button
                    onClick={() => enterEditMode()}
                    className="fixed bottom-6 right-4 z-50 flex items-center gap-1.5 px-3 py-2 text-sm bg-muted text-muted-foreground rounded-lg hover:bg-muted/80 transition-colors md:right-8 shadow-fab border border-border min-h-[44px] group"
                    aria-label="Enter edit mode to drag and rearrange dashboard sections"
                    title="Edit layout: drag sections to rearrange, customize appearance, or hide them"
                    data-onboarding="edit-mode"
                >
                    <Move size={14} className="group-hover:text-primary transition-colors" />
                    <span>Edit Layout</span>
                </button>
            )}

            {/* ── FREE-FORM CANVAS — always rendered, positions persist across edit/view modes ── */}
            <div
                ref={canvasRef}
                className={`journal-canvas ${isEditing ? 'editing' : ''} ${!animationsEnabled ? 'dashboard-animations-disabled' : ''}`}
                data-editing={isEditing ? 'true' : undefined}
                style={{
                    position: 'relative',
                    // Use explicit `height` on desktop or in edit mode so percentage positioning works.
                    // On mobile in view mode, use auto height for natural flow.
                    height: (!isMobile || isEditing) ? (canvasHeight ? `${canvasHeight}px` : '60vh') : 'auto',
                    minHeight: (!isMobile || isEditing) ? '600px' : 'auto',
                    width: '100%',
                    paddingBottom: isMobile && !isEditing ? '5rem' : undefined,
                }}
            >
                <HiddenSectionFilter id="todays-focus" title="Today's Tasks">
                    <SectionWrapper title="Today's Tasks" id="todays-focus" variant="pinned">
                        <div data-onboarding="today-focus">
                            <TodaysFocus initialBlocks={memoizedTodaysBlocks} />
                        </div>
                    </SectionWrapper>
                </HiddenSectionFilter>

                <HiddenSectionFilter id="smart-suggestions" title="Insights">
                    <SectionWrapper title="Insights" id="smart-suggestions" variant="default">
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

                <HiddenSectionFilter id="todo" title="Tasks">
                    <SectionWrapper title="Tasks" id="todo" variant="default">
                        <TodoListSection initialData={memoizedTodos} />
                    </SectionWrapper>
                </HiddenSectionFilter>

                <HiddenSectionFilter id="habits" title="Habits">
                    <SectionWrapper title="Habits" id="habits" variant="default">
                        <HabitSection initialHabits={habits} />
                    </SectionWrapper>
                </HiddenSectionFilter>

                <HiddenSectionFilter id="daily-streak" title="Daily Streak">
                    <SectionWrapper title="Daily Streak" id="daily-streak">
                        <DailyStreakCard />
                    </SectionWrapper>
                </HiddenSectionFilter>

                <HiddenSectionFilter id="prayer" title="Prayer Times">
                    <SectionWrapper title="Prayer Times" id="prayer">
                        <PrayerTimesSection initialData={prayerTimes} isLoading={false} />
                    </SectionWrapper>
                </HiddenSectionFilter>

                {examsData && examsData.deadlines && examsData.deadlines.length > 0 && (
                    <HiddenSectionFilter id="exams" title="Upcoming Exams">
                        <SectionWrapper title="Upcoming Exams" id="exams">
                            <ExamCountdownSection initialData={examsData} />
                        </SectionWrapper>
                    </HiddenSectionFilter>
                )}
            </div>
        </>
    )
}