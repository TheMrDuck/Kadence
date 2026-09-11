'use client'

import { useState, useRef, useEffect } from 'react'
import { toast } from 'sonner'
import { Send, Copy, Smartphone } from 'lucide-react'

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
    const modalRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const modal = modalRef.current
        if (!modal) return

        const focusable = modal.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
        focusable?.focus()

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setShowShareModal(false)
                return
            }
            if (e.key === 'Tab') {
                const focusables = modal.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
                const first = focusables[0]
                const last = focusables[focusables.length - 1]
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault()
                    last.focus()
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault()
                    first.focus()
                }
            }
        }

        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [showShareModal])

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

        return `[Target] My Goal: ${goal.name}
${goal.type === 'CORE' ? '[Star] Core Goal' : '[Satellite] Secondary Goal'}
[BarChart] Progress: ${progress}
[TrendingUp] Sessions: ${goal.totalSessionsCompleted}
${goal.description ? `[FileText] ${goal.description}` : ''}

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
                <Send size={14} />
                Share Progress
            </button>

            {/* Share Modal */}
            {showShareModal && (
                <div
                    className="fixed inset-0 bg-scrim/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    onClick={() => setShowShareModal(false)}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Share Goal Progress"
                >
                    <div
                        ref={modalRef}
                        className="bg-card journal-card-sketch journal-paper-shadow p-6 max-w-md w-full relative overflow-hidden paper-grain"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-bold text-lg">Share Goal Progress</h3>
                            <button
                                onClick={() => setShowShareModal(false)}
                                className="text-muted-foreground hover:text-foreground touch-target-sm font-semibold"
                                aria-label="Close"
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
                                className={`btn w-full sketchy btn-press ${
                                    copied
                                        ? 'bg-verdigris text-verdigris-foreground'
                                        : 'btn-primary'
                                }`}
                            >
                                {copied ? '✓ Copied!' : <span className="inline-flex items-center gap-1"><Copy size={14} /> Copy to Clipboard</span>}
                            </button>

                            <div className="flex gap-2">
                                <button
                                    onClick={() => {
                                        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(generateShareText())}`, '_blank')
                                    }}
                                    className="flex-1 btn btn-sm bg-[#1DA1F2]/20 text-[#1DA1F2] hover:bg-[#1DA1F2]/30 transition-colors duration-200 sketchy btn-press"
                                >
                                    𝕏 Twitter
                                </button>
                                <button
                                    onClick={() => {
                                        window.open(`https://wa.me/?text=${encodeURIComponent(generateShareText())}`, '_blank')
                                    }}
                                    className="flex-1 btn btn-sm bg-[#25D366]/20 text-[#25D366] hover:bg-[#25D366]/30 transition-colors duration-200 sketchy btn-press"
                                >
                                    <span className="inline-flex items-center gap-1"><Smartphone size={14} /> WhatsApp</span>
                                </button>
                                <button
                                    onClick={() => {
                                        window.open(`https://t.me/share/url?url=${encodeURIComponent(generateShareUrl())}&text=${encodeURIComponent(generateShareText())}`, '_blank')
                                    }}
                                    className="flex-1 btn btn-sm bg-[#0088cc]/20 text-[#0088cc] hover:bg-[#0088cc]/30 transition-colors duration-200 sketchy btn-press"
                                >
                                    <span className="inline-flex items-center gap-1"><Send size={14} /> Telegram</span>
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
