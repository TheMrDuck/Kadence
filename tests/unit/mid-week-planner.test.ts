import { describe, it, expect } from 'vitest'
import {
    generateAdaptivePlan,
    createDefaultPerformanceContext,
    Goal,
} from '@/lib/planner/adaptive-planner'

describe('Mid-Week Aware Adaptive Planner', () => {
    const mockGoals: Goal[] = [
        {
            id: 'goal-core-1',
            name: 'Advanced Algorithms',
            type: 'CORE',
            status: 'ACTIVE',
            cognitiveLoad: 'HEAVY',
            estimatedMinutes: 600,
            totalSessionsScheduled: 10,
            totalSessionsCompleted: 9,
            isDynamic: true,
            preferredDays: [],
        },
        {
            id: 'goal-core-2',
            name: 'Database Architecture',
            type: 'CORE',
            status: 'ACTIVE',
            cognitiveLoad: 'MEDIUM',
            estimatedMinutes: 400,
            totalSessionsScheduled: 8,
            totalSessionsCompleted: 7,
            isDynamic: true,
            preferredDays: [],
        },
        {
            id: 'goal-sat-1',
            name: 'Tech Reading',
            type: 'SATELLITE',
            status: 'ACTIVE',
            cognitiveLoad: 'LIGHT',
            estimatedMinutes: 180,
            totalSessionsScheduled: 5,
            totalSessionsCompleted: 5,
            isDynamic: true,
            preferredDays: [],
        },
    ]

    // Wednesday, Oct 21, 2026. Monday was Oct 19, 2026.
    const wednesdayNow = new Date('2026-10-21T14:30:00Z')
    const mondayWeekStart = new Date('2026-10-19T00:00:00Z')

    it('never schedules tasks on past days when generated mid-week', () => {
        const perf = createDefaultPerformanceContext()
        perf.lastWeekCompletionRate = 0.85

        const plan = generateAdaptivePlan(mockGoals, perf, {
            timeAvailable: 'normal',
            energy: 'normal',
            restDays: ['Sunday'],
            weekStart: mondayWeekStart,
            referenceDate: wednesdayNow,
        })

        const monday = plan.days.find(d => d.dayOfWeek === 'Monday')
        const tuesday = plan.days.find(d => d.dayOfWeek === 'Tuesday')
        const wednesday = plan.days.find(d => d.dayOfWeek === 'Wednesday')
        const thursday = plan.days.find(d => d.dayOfWeek === 'Thursday')
        const friday = plan.days.find(d => d.dayOfWeek === 'Friday')
        const saturday = plan.days.find(d => d.dayOfWeek === 'Saturday')

        // Monday and Tuesday must be strictly empty (0 blocks, 0 minutes)
        expect(monday).toBeDefined()
        expect(monday!.blocks).toHaveLength(0)
        expect(monday!.totalMinutes).toBe(0)

        expect(tuesday).toBeDefined()
        expect(tuesday!.blocks).toHaveLength(0)
        expect(tuesday!.totalMinutes).toBe(0)

        // Remaining days must receive the scheduled active tasks (accounting for cognitive recovery pacing)
        const scheduledRemainingDays = plan.days.filter(
            d => ['Wednesday', 'Thursday', 'Friday', 'Saturday'].includes(d.dayOfWeek) && d.blocks.length > 0
        )
        expect(scheduledRemainingDays.length).toBeGreaterThanOrEqual(2)
        expect(plan.metrics.totalPlannedMinutes).toBeGreaterThan(0)
    })

    it('populates midWeekAdjustment and explains reduced target with high completion rate reassurance', () => {
        const perf = createDefaultPerformanceContext()
        perf.lastWeekCompletionRate = 0.90 // 90% completion rate

        const plan = generateAdaptivePlan(mockGoals, perf, {
            timeAvailable: 'normal',
            energy: 'normal',
            restDays: ['Sunday'],
            weekStart: mondayWeekStart,
            referenceDate: wednesdayNow,
        })

        const explanation = plan.structuredExplanation
        expect(explanation.midWeekAdjustment).toBeDefined()
        expect(explanation.midWeekAdjustment?.isMidWeek).toBe(true)
        expect(explanation.midWeekAdjustment?.generatedDay).toBe('Wednesday')
        expect(explanation.midWeekAdjustment?.pastDays).toEqual(['Monday', 'Tuesday'])
        expect(explanation.midWeekAdjustment?.remainingDays).toEqual([
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
            'Sunday',
        ])
        expect(explanation.midWeekAdjustment?.remainingDaysCount).toBe(5)

        // Must explicitly reassure the user that their 90% completion was recognized
        // and that the reduced target is NOT due to burnout or low performance
        const notice = explanation.midWeekAdjustment?.scaledTargetNotice || ''
        expect(notice).toContain('90%')
        expect(notice).toMatch(/shortened remaining window|remaining days/i)
        expect(notice).toMatch(/NOT because of fatigue, burnout, or reduced capacity/i)

        // Weekly hours in timeBudget must be scaled to remaining days
        expect(explanation.timeBudget.weeklyHours).toBeLessThan(28)
        expect(explanation.timeBudget.description).toContain('remaining days')
    })

    it('handles low completion rate mid-week generation with appropriate notice', () => {
        const perf = createDefaultPerformanceContext()
        perf.lastWeekCompletionRate = 0.45 // 45% completion rate

        const plan = generateAdaptivePlan(mockGoals, perf, {
            timeAvailable: 'normal',
            energy: 'normal',
            restDays: ['Sunday'],
            weekStart: mondayWeekStart,
            referenceDate: wednesdayNow,
        })

        const explanation = plan.structuredExplanation
        expect(explanation.midWeekAdjustment?.isMidWeek).toBe(true)
        expect(explanation.midWeekAdjustment?.scaledTargetNotice).toContain('Target hours have been calibrated')
        expect(explanation.midWeekAdjustment?.scaledTargetNotice).not.toContain('fatigue, burnout')
    })

    it('does not apply mid-week trimming when generating next week plan in advance', () => {
        // Generating for next week: Monday Oct 26, 2026
        const nextWeekStart = new Date('2026-10-26T00:00:00Z')
        const perf = createDefaultPerformanceContext()
        perf.lastWeekCompletionRate = 0.85

        const plan = generateAdaptivePlan(mockGoals, perf, {
            timeAvailable: 'normal',
            energy: 'normal',
            restDays: ['Sunday'],
            weekStart: nextWeekStart,
            referenceDate: wednesdayNow, // Generated on Wednesday Oct 21 for next week
        })

        expect(plan.structuredExplanation.midWeekAdjustment).toBeUndefined()

        // Monday of next week is not a past day and receives scheduled tasks
        const monday = plan.days.find(d => d.dayOfWeek === 'Monday')
        expect(monday!.blocks.length).toBeGreaterThan(0)
        expect(plan.metrics.totalPlannedMinutes).toBeGreaterThan(0)
    })

    it('does not apply mid-week trimming when generated on Monday of current week', () => {
        const mondayNow = new Date('2026-10-19T09:00:00Z')
        const perf = createDefaultPerformanceContext()
        perf.lastWeekCompletionRate = 0.85

        const plan = generateAdaptivePlan(mockGoals, perf, {
            timeAvailable: 'normal',
            energy: 'normal',
            restDays: ['Sunday'],
            weekStart: mondayWeekStart,
            referenceDate: mondayNow,
        })

        expect(plan.structuredExplanation.midWeekAdjustment).toBeUndefined()
        const monday = plan.days.find(d => d.dayOfWeek === 'Monday')
        expect(monday!.blocks.length).toBeGreaterThan(0)
    })

    it('skips static goals assigned to past days when generated mid-week', () => {
        const staticGoal: Goal = {
            id: 'goal-static-mon',
            name: 'Monday Fixed Seminar Prep',
            type: 'CORE',
            status: 'ACTIVE',
            cognitiveLoad: 'MEDIUM',
            estimatedMinutes: 120,
            isDynamic: false,
            preferredDays: ['Monday'],
        }

        const perf = createDefaultPerformanceContext()
        const plan = generateAdaptivePlan([...mockGoals, staticGoal], perf, {
            timeAvailable: 'normal',
            energy: 'normal',
            restDays: ['Sunday'],
            weekStart: mondayWeekStart,
            referenceDate: wednesdayNow,
        })

        const monday = plan.days.find(d => d.dayOfWeek === 'Monday')
        expect(monday!.blocks).toHaveLength(0)

        // The static goal should not appear on Monday since Monday already passed
        const mondayBlock = monday!.blocks.find(b => b.goal.id === 'goal-static-mon')
        expect(mondayBlock).toBeUndefined()
    })
})
