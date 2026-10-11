import { describe, it, expect } from 'vitest'
import { NoteContentSchema } from '@/lib/validations/journal'
import { DEFAULT_ORDER } from '@/components/ReorderProvider'

describe('Phase 8 — Design System Polish & Console Hardening Unit Tests', () => {
    describe('Journal Note Validation Schema', () => {
        it('accepts "rose" as a valid note color', () => {
            const result = NoteContentSchema.safeParse({
                type: 'note',
                text: 'Testing rose note color',
                color: 'rose',
            })
            expect(result.success).toBe(true)
            if (result.success) {
                expect(result.data.color).toBe('rose')
            }
        })

        it('accepts legacy "blush" for backward compatibility', () => {
            const result = NoteContentSchema.safeParse({
                type: 'note',
                text: 'Testing blush note color',
                color: 'blush',
            })
            expect(result.success).toBe(true)
            if (result.success) {
                expect(result.data.color).toBe('blush')
            }
        })

        it('accepts "wheat", "sage", "cream", "sky", "orange", "lavender"', () => {
            const colors = ['wheat', 'sage', 'cream', 'sky', 'orange', 'lavender'] as const
            for (const color of colors) {
                const result = NoteContentSchema.safeParse({
                    type: 'note',
                    text: `Testing ${color}`,
                    color,
                })
                expect(result.success).toBe(true)
            }
        })

        it('rejects unapproved color tokens', () => {
            const result = NoteContentSchema.safeParse({
                type: 'note',
                text: 'Testing invalid color',
                color: 'neon-purple',
            })
            expect(result.success).toBe(false)
        })
    })

    describe('Dashboard Section Grid & Reorder Contracts', () => {
        it('DEFAULT_ORDER includes all required sections without omissions', () => {
            const expectedSections = [
                'todays-focus',
                'daily-streak',
                'mood-checkin',
                'todo',
                'habits',
                'smart-suggestions',
                'schedule',
                'prayer',
                'exams',
            ]
            for (const section of expectedSections) {
                expect(DEFAULT_ORDER).toContain(section)
            }
        })

        it('DEFAULT_ORDER places todays-focus as the first hero element', () => {
            expect(DEFAULT_ORDER[0]).toBe('todays-focus')
        })

        it('DEFAULT_ORDER pairs compact sections side-by-side', () => {
            // daily-streak and mood-checkin are adjacent
            const streakIdx = DEFAULT_ORDER.indexOf('daily-streak')
            const moodIdx = DEFAULT_ORDER.indexOf('mood-checkin')
            expect(Math.abs(streakIdx - moodIdx)).toBe(1)

            // habits and smart-suggestions are adjacent
            const habitsIdx = DEFAULT_ORDER.indexOf('habits')
            const suggestionsIdx = DEFAULT_ORDER.indexOf('smart-suggestions')
            expect(Math.abs(habitsIdx - suggestionsIdx)).toBe(1)

            // prayer and exams are adjacent
            const prayerIdx = DEFAULT_ORDER.indexOf('prayer')
            const examsIdx = DEFAULT_ORDER.indexOf('exams')
            expect(Math.abs(prayerIdx - examsIdx)).toBe(1)
        })
    })
})
