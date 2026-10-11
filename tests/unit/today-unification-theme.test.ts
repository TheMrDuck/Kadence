import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { createElement } from 'react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import EmptyState from '@/components/EmptyState'
import { getGreeting } from '@/components/JournalPageHeader'

// ── SideNav dependency mocks ──
vi.mock('next/navigation', () => ({
    usePathname: () => '/',
}))
vi.mock('next/link', () => ({
    default: ({ children, href, ...rest }: Record<string, unknown>) =>
        createElement('a', { href, ...rest }, children),
}))
vi.mock('@/components/ThemeToggle', () => ({
    default: () => createElement('div', { 'data-testid': 'theme-toggle' }),
}))

import SideNav from '@/components/SideNav'

describe('EmptyState icon resolution (spec 4.4)', () => {
    beforeEach(() => cleanup())

    it("resolves 'calendar' to an SVG element, never raw string text", () => {
        const { container } = render(
            createElement(EmptyState, { icon: 'calendar', title: 'Empty' })
        )
        expect(container.querySelector('svg')).toBeTruthy()
        expect(container.textContent).not.toContain('calendar')
    })

    it("resolves 'inbox' to an SVG element, never raw string text", () => {
        const { container } = render(
            createElement(EmptyState, { icon: 'inbox', title: 'Empty' })
        )
        expect(container.querySelector('svg')).toBeTruthy()
        expect(container.textContent).not.toContain('inbox')
    })

    it("resolves 'clock' to an SVG element, never raw string text", () => {
        const { container } = render(
            createElement(EmptyState, { icon: 'clock', title: 'Empty' })
        )
        expect(container.querySelector('svg')).toBeTruthy()
        expect(container.textContent).not.toContain('clock')
    })

    it('falls back to Inbox SVG for unknown string keys', () => {
        const { container } = render(
            createElement(EmptyState, { icon: 'not-a-real-key', title: 'Empty' })
        )
        expect(container.querySelector('svg')).toBeTruthy()
        expect(container.textContent).not.toContain('not-a-real-key')
    })
})

describe('getGreeting — local hour mapping (spec 4.5)', () => {
    it('04:00 maps to Good night', () => {
        expect(getGreeting(4)).toBe('Good night')
    })

    it('09:00 maps to Good morning', () => {
        expect(getGreeting(9)).toBe('Good morning')
    })

    it('14:36 maps to Good afternoon', () => {
        expect(getGreeting(14)).toBe('Good afternoon')
    })

    it('19:00 maps to Good evening', () => {
        expect(getGreeting(19)).toBe('Good evening')
    })
})

describe('SideNav keybind badge uniformity (spec 4.2)', () => {
    beforeEach(() => cleanup())

    it('renders both Alt K and Shift ? badges with identical font classes and no responsive overrides', () => {
        render(createElement(SideNav))
        const badges = screen.getAllByText(/^(Alt K|Shift \?)$/)
        expect(badges).toHaveLength(2)
        for (const badge of badges) {
            expect(badge.className).toContain('text-[10px]')
            expect(badge.className).toContain('font-mono')
            expect(badge.className).not.toContain('md:text-sm')
        }
    })
})

describe('DashboardCanvas frozen section IDs (spec 4.6)', () => {
    it('section registry still contains every canonical section ID', () => {
        const source = readFileSync(
            resolve(__dirname, '../../components/DashboardCanvas.tsx'),
            'utf-8'
        )
        const ids = [...source.matchAll(/^\s+id:\s*'([a-z-]+)'/gm)].map(m => m[1])
        const canonical = [
            'todays-focus',
            'todo',
            'schedule',
            'habits',
            'mood-checkin',
            'smart-suggestions',
            'daily-streak',
            'prayer',
        ]
        for (const id of canonical) {
            expect(ids, `section id '${id}' must remain registered`).toContain(id)
        }
    })
})
