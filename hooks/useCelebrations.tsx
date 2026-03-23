'use client'

import confetti from 'canvas-confetti'

export function useCelebrations() {
    const celebrate = (type: 'small' | 'medium' | 'big' | 'epic' = 'medium') => {
        const configs = {
            small: { particleCount: 30, spread: 40 },
            medium: { particleCount: 50, spread: 60 },
            big: { particleCount: 100, spread: 80 },
            epic: { particleCount: 200, spread: 100 },
        }

        const config = configs[type]

        confetti({
            particleCount: config.particleCount,
            spread: config.spread,
            origin: { y: 0.6 },
            colors: ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'],
        })

        if (type === 'big' || type === 'epic') {
            setTimeout(() => {
                confetti({
                    particleCount: config.particleCount / 2,
                    spread: config.spread,
                    origin: { y: 0.6, x: 0.3 },
                    colors: ['#fbbf24', '#f59e0b', '#ef4444'],
                })
            }, 150)
            setTimeout(() => {
                confetti({
                    particleCount: config.particleCount / 2,
                    spread: config.spread,
                    origin: { y: 0.6, x: 0.7 },
                    colors: ['#22c55e', '#10b981', '#14b8a6'],
                })
            }, 300)
        }
    }

    const celebrateStreak = (streakDays: number) => {
        confetti({
            particleCount: 100,
            spread: 100,
            origin: { y: 0.7 },
            colors: ['#f59e0b', '#fbbf24', '#ef4444', '#dc2626'],
        })

        setTimeout(() => {
            confetti({
                particleCount: 50,
                spread: 60,
                origin: { y: 0.5, x: 0.5 },
                colors: ['#fbbf24', '#f59e0b'],
                gravity: 0.8,
            })
        }, 200)
    }

    const celebrateMilestone = () => {
        const colors = ['#6366f1', '#10b981', '#f59e0b', '#ec4899']

        confetti({
            particleCount: 150,
            spread: 120,
            origin: { y: 0.5 },
            colors,
        })

        for (let i = 0; i < 3; i++) {
            setTimeout(() => {
                confetti({
                    particleCount: 50,
                    angle: 60 + i * 60,
                    spread: 55,
                    origin: { x: 0, y: 0.5 },
                    colors,
                })
                confetti({
                    particleCount: 50,
                    angle: 60 + i * 60,
                    spread: 55,
                    origin: { x: 1, y: 0.5 },
                    colors,
                })
            }, i * 100)
        }
    }

    const celebrateCompletion = () => {
        confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.7 },
            colors: ['#10b981', '#22c55e', '#34d399'],
        })
    }

    return {
        celebrate,
        celebrateStreak,
        celebrateMilestone,
        celebrateCompletion,
    }
}

export function ButtonPressAnimation() {
    return (
        <style jsx global>{`
            .btn-press {
                transition: transform 0.1s ease, box-shadow 0.1s ease;
            }
            .btn-press:active {
                transform: scale(0.97);
            }
            .hover-lift {
                transition: transform 0.2s ease, box-shadow 0.2s ease;
            }
            .hover-lift:hover {
                transform: translateY(-2px);
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            }
            .sparkle {
                animation: sparkle 0.6s ease-out;
            }
            @keyframes sparkle {
                0% { transform: scale(0) rotate(0deg); opacity: 1; }
                100% { transform: scale(1) rotate(180deg); opacity: 0; }
            }
            .pulse-glow {
                animation: pulse-glow 2s ease-in-out infinite;
            }
            @keyframes pulse-glow {
                0%, 100% { box-shadow: 0 0 5px rgba(99, 102, 241, 0.3); }
                50% { box-shadow: 0 0 20px rgba(99, 102, 241, 0.6); }
            }
            .bounce-in {
                animation: bounce-in 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55);
            }
            @keyframes bounce-in {
                0% { transform: scale(0); }
                50% { transform: scale(1.1); }
                100% { transform: scale(1); }
            }
            .shake {
                animation: shake 0.5s ease-in-out;
            }
            @keyframes shake {
                0%, 100% { transform: translateX(0); }
                25% { transform: translateX(-5px); }
                75% { transform: translateX(5px); }
            }
            .slide-up {
                animation: slide-up 0.3s ease-out;
            }
            @keyframes slide-up {
                from { transform: translateY(20px); opacity: 0; }
                to { transform: translateY(0); opacity: 1; }
            }
        `}</style>
    )
}
