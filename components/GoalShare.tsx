'use client'

import { useState } from 'react'
import { toast } from 'sonner'

interface Goal {
    id: string
    name: string
    description?: string | null
    type: string
    totalSessionsCompleted: number
    progressValue: number
    targetValue?: number | null
}

interface GoalShareProps {
    goal: Goal
}

export default function GoalShare({ goal }: GoalShareProps) {
    const [showShareModal, setShowShareModal] = useState(false)
    const [copied, setCopied] = useState(false)

    const generateShareUrl = () => {
        const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''
        const shareData = {
            goal: {
                name: goal.name,
                type: goal.type,
                progress: goal.progressValue,
                target: goal.targetValue,
                sessions: goal.totalSessionsCompleted,
            },
            v: 1,
        }
        const encoded = btoa(JSON.stringify(shareData))
        return `${baseUrl}/share/${encoded.slice(0, 50)}...`
    }

    const generateShareText = () => {
        const progress = goal.targetValue
            ? `${Math.round((goal.progressValue / goal.targetValue) * 100)}%`
            : `${goal.progressValue} completed`

        return `🎯 My Goal: ${goal.name}
${goal.type === 'CORE' ? '⭐ Core Goal' : '🛰️ Secondary Goal'}
📊 Progress: ${progress}
📈 Sessions: ${goal.totalSessionsCompleted}
${goal.description ? `📝 ${goal.description}` : ''}

Track my progress: ${generateShareUrl()}`
    }

    const copyToClipboard = async () => {
        try {
            await navigator.clipboard.writeText(generateShareText())
            setCopied(true)
            toast.success('Copied to clipboard!')
            setTimeout(() => setCopied(false), 2000)
        } catch (error) {
            toast.error('Failed to copy')
        }
    }

    const shareViaWebShare = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: `My Goal: ${goal.name}`,
                    text: generateShareText(),
                    url: generateShareUrl(),
                })
            } catch (error) {
                if ((error as Error).name !== 'AbortError') {
                    toast.error('Failed to share')
                }
            }
        } else {
            setShowShareModal(true)
        }
    }

    return (
        <>
            <button
                onClick={() => shareViaWebShare()}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors duration-200 sketchy btn-press"
            >
                <span>📤</span>
                Share Progress
            </button>

            {/* Share Modal */}
            {showShareModal && (
                <div
                    className="fixed inset-0 bg-scrim/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    onClick={() => setShowShareModal(false)}
                >
                    <div
                        className="bg-card journal-card-sketch journal-paper-shadow p-6 max-w-md w-full relative overflow-hidden paper-grain"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-bold text-lg">Share Goal Progress</h3>
                            <button
                                onClick={() => setShowShareModal(false)}
                                className="text-muted-foreground hover:text-foreground touch-target-sm font-semibold"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Preview */}
                        <div className="bg-secondary/40 border border-dashed border-border/80 rounded-xl p-4 mb-4">
                            <pre className="text-xs whitespace-pre-wrap text-muted-foreground font-mono">
                                {generateShareText()}
                            </pre>
                        </div>

                        {/* Actions */}
                        <div className="space-y-3">
                            <button
                                onClick={copyToClipboard}
                                className={`w-full py-3 px-4 rounded-xl font-medium transition-colors duration-200 flex items-center justify-center gap-2 sketchy btn-press ${
                                    copied
                                        ? 'bg-verdigris text-verdigris-foreground'
                                        : 'bg-primary text-primary-foreground hover:bg-primary/90'
                                }`}
                            >
                                {copied ? '✓ Copied!' : '📋 Copy to Clipboard'}
                            </button>

                            <div className="flex gap-2">
                                <button
                                    onClick={() => {
                                        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(generateShareText())}`, '_blank')
                                    }}
                                    className="flex-1 py-2 px-3 bg-[#1DA1F2]/20 text-[#1DA1F2] rounded-lg text-sm font-medium hover:bg-[#1DA1F2]/30 transition-colors duration-200 sketchy btn-press"
                                >
                                    𝕏 Twitter
                                </button>
                                <button
                                    onClick={() => {
                                        window.open(`https://wa.me/?text=${encodeURIComponent(generateShareText())}`, '_blank')
                                    }}
                                    className="flex-1 py-2 px-3 bg-[#25D366]/20 text-[#25D366] rounded-lg text-sm font-medium hover:bg-[#25D366]/30 transition-colors duration-200 sketchy btn-press"
                                >
                                    📱 WhatsApp
                                </button>
                                <button
                                    onClick={() => {
                                        window.open(`https://t.me/share/url?url=${encodeURIComponent(generateShareUrl())}&text=${encodeURIComponent(generateShareText())}`, '_blank')
                                    }}
                                    className="flex-1 py-2 px-3 bg-[#0088cc]/20 text-[#0088cc] rounded-lg text-sm font-medium hover:bg-[#0088cc]/30 transition-colors duration-200 sketchy btn-press"
                                >
                                    ✈️ Telegram
                                </button>
                            </div>
                        </div>

                        {/* QR Code placeholder */}
                        <div className="mt-4 pt-4 border-t border-dashed border-border/40 text-center">
                            <p className="text-xs text-muted-foreground">
                                Generate a QR code with a third-party tool to share offline
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}
