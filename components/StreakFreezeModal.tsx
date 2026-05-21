'use client'

import { useState } from 'react'
import { useXP } from '@/hooks/useXP'
import { toast } from 'sonner'
import Portal from './Portal'

interface StreakFreezeModalProps {
    isOpen: boolean
    onClose: () => void
    goalName: string
    onConfirm: () => void
}

export default function StreakFreezeModal({ isOpen, onClose, goalName, onConfirm }: StreakFreezeModalProps) {
    const { streakFreezeAvailable, activateStreakFreeze, XP_REWARDS } = useXP()
    const [confirming, setConfirming] = useState(false)

    const handleUseFreeze = () => {
        if (streakFreezeAvailable <= 0) {
            toast.error('No streak freezes available!')
            return
        }

        setConfirming(true)
        
        const success = activateStreakFreeze()
        
        if (success) {
            toast.success('❄️ Streak freeze activated! Your streak is protected.')
            onConfirm()
            onClose()
        } else {
            toast.error('Failed to use streak freeze')
        }
        setConfirming(false)
    }

    if (!isOpen) return null

    return (
        <Portal>
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            
            <div className="relative bg-card border border-blue-500/30 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-in zoom-in-95 fade-in duration-200">
                <div className="text-center">
                    <div className="text-6xl mb-4">❄️</div>
                    <h2 className="text-xl font-bold mb-2">Streak Freeze</h2>
                    <p className="text-muted-foreground text-sm mb-4">
                        Protect your <span className="font-semibold text-foreground">{goalName}</span> streak for today?
                    </p>

                    <div className="bg-blue-500/10 rounded-lg p-3 mb-4">
                        <div className="flex items-center justify-center gap-2 text-sm">
                            <span>❄️</span>
                            <span>Available: {streakFreezeAvailable}</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Using a freeze costs {Math.abs(XP_REWARDS.USE_STREAK_FREEZE)} XP
                        </p>
                    </div>

                    <div className="space-y-2">
                        {streakFreezeAvailable > 0 ? (
                            <button
                                onClick={handleUseFreeze}
                                disabled={confirming}
                                className="w-full py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
                            >
                                {confirming ? 'Activating...' : '❄️ Use Streak Freeze'}
                            </button>
                        ) : (
                            <button
                                onClick={onClose}
                                className="w-full py-3 bg-muted text-muted-foreground rounded-xl font-semibold cursor-not-allowed"
                                disabled
                            >
                                No Freezes Available
                            </button>
                        )}
                        <button
                            onClick={onClose}
                            className="w-full py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                        >
                            Maybe Later
                        </button>
                    </div>
                </div>
            </div>
            </div>
        </Portal>
    )
}

export function StreakFreezeInfo() {
    const { streakFreezeAvailable, addStreakFreeze, totalXP } = useXP()

    const earnFreeze = () => {
        if (totalXP >= 500) {
            addStreakFreeze()
            toast.success('❄️ Earned a streak freeze!')
        } else {
            toast.info('Earn 500 XP to unlock a free streak freeze')
        }
    }

    return (
        <div className="flex items-center gap-2 text-sm">
            <div className="flex items-center gap-1 text-blue-400">
                <span>❄️</span>
                <span>{streakFreezeAvailable} freeze{streakFreezeAvailable !== 1 ? 's' : ''}</span>
            </div>
            <button
                onClick={earnFreeze}
                className="text-xs text-muted-foreground hover:text-blue-400 transition-colors"
                title="Spend 500 XP to earn a freeze"
            >
                (500 XP to earn)
            </button>
        </div>
    )
}
