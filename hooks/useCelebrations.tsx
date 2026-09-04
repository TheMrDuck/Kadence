'use client'

import { useCallback, useRef, useEffect } from 'react'
import confetti from 'canvas-confetti'

interface CelebrationOptions {
    particleCount?: number
    spread?: number
    origin?: { x?: number; y?: number }
    colors?: string[]
    duration?: number
}

const DEFAULT_OPTIONS: CelebrationOptions = {
    particleCount: 50,
    spread: 60,
    origin: { y: 0.7 },
    colors: ['#c45a1f', '#d4a373', '#eab308'],
    duration: 1500,
}

const STREAK_COLORS: Record<number, string[]> = {
    3: ['#ffd700', '#ffec8b', '#fff8dc'],
    7: ['#ff6b35', '#f7931e', '#ffd700'],
    14: ['#9b59b6', '#8e44ad', '#bb8fce'],
    30: ['#e74c3c', '#c0392b', '#ec7063'],
    60: ['#3498db', '#2980b9', '#5dade2'],
    100: ['#2ecc71', '#27ae60', '#58d68d'],
}

export function useCelebrations() {
    const animationFrameRef = useRef<number | null>(null)
    const particlesRef = useRef<Array<{ x: number; y: number; vx: number; vy: number; color: string; size: number; life: number }>>([])

    const triggerConfetti = useCallback((options: CelebrationOptions = {}) => {
        const opts = { ...DEFAULT_OPTIONS, ...options }
        confetti(opts)
    }, [])

    const triggerStreakCelebration = useCallback((streak: number) => {
        const colors = STREAK_COLORS[streak] || STREAK_COLORS[3]
        confetti({
            particleCount: Math.min(100, streak * 2),
            spread: 80,
            origin: { y: 0.6 },
            colors,
            scalar: Math.min(1.5, 1 + streak / 100),
        })

        if (streak >= 7) {
            setTimeout(() => {
                confetti({
                    particleCount: 30,
                    spread: 100,
                    origin: { y: 0.4 },
                    colors: ['#ffd700', '#fff8dc', '#ffec8b'],
                    shapes: ['star'],
                    scalar: 1.2,
                })
            }, 300)
        }
    }, [])

    const triggerMilestoneCelebration = useCallback((type: 'goal' | 'habit' | 'focus' | 'xp', value: number) => {
        const configs: Record<string, CelebrationOptions> = {
            goal: { particleCount: 80, spread: 90, origin: { y: 0.5 }, colors: ['#2ecc71', '#27ae60', '#58d68d'] },
            habit: { particleCount: 60, spread: 70, origin: { y: 0.6 }, colors: ['#3498db', '#2980b9', '#5dade2'] },
            focus: { particleCount: 70, spread: 80, origin: { y: 0.5 }, colors: ['#e74c3c', '#c0392b', '#ec7063'] },
            xp: { particleCount: 50, spread: 60, origin: { y: 0.7 }, colors: ['#9b59b6', '#8e44ad', '#bb8fce'] },
        }
        confetti(configs[type] || DEFAULT_OPTIONS)
    }, [])

    const triggerBurst = useCallback((x: number, y: number, color = '#eab308') => {
        const count = 20
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count
            const velocity = 2 + Math.random() * 3
            confetti({
                particleCount: 1,
                origin: { x, y },
                angle: angle * 180 / Math.PI,
                spread: 0,
                startVelocity: velocity * 100,
                colors: [color],
                scalar: 0.5,
                drift: 0,
                ticks: 60,
            })
        }
    }, [])

    const triggerCelebration = useCallback((
        type: 'completion' | 'streak' | 'milestone' | 'levelUp' | 'perfectWeek',
        data?: { streak?: number; milestone?: string; value?: number }
    ) => {
        switch (type) {
            case 'completion':
                triggerConfetti()
                break
            case 'streak':
                if (data?.streak) triggerStreakCelebration(data.streak)
                break
            case 'milestone':
                if (data?.milestone) triggerMilestoneCelebration(data.milestone as any, data.value || 0)
                break
            case 'levelUp':
                triggerConfetti({ particleCount: 120, spread: 100, origin: { y: 0.4 }, colors: ['#ffd700', '#fff8dc', '#ffec8b', '#f0e68c'] })
                setTimeout(() => triggerConfetti({ particleCount: 60, spread: 100, origin: { y: 0.6 }, colors: ['#ff6b35', '#f7931e', '#ffd700'] }), 200)
                break
            case 'perfectWeek':
                triggerConfetti({ particleCount: 150, spread: 120, origin: { y: 0.3 }, colors: ['#2ecc71', '#27ae60', '#3498db', '#9b59b6', '#ffd700'], duration: 3000 })
                break
        }
    }, [triggerConfetti, triggerStreakCelebration, triggerMilestoneCelebration])

    return {
        triggerConfetti,
        triggerStreakCelebration,
        triggerMilestoneCelebration,
        triggerBurst,
        triggerCelebration,
    }
}

export function CelebrationProvider({ children }: { children: React.ReactNode }) {
    return <>{children}</>
}