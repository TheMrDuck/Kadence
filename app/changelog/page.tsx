'use client'

import Link from 'next/link'
import { ArrowLeft, Sparkles, Bug, RefreshCw, Trash2 } from 'lucide-react'
import { changelog, CURRENT_VERSION } from '@/lib/versions'

const typeConfig = {
    added: { icon: Sparkles, color: 'text-emerald-500', bg: 'bg-emerald-500/10', label: 'New' },
    fixed: { icon: Bug, color: 'text-amber-500', bg: 'bg-amber-500/10', label: 'Fixed' },
    changed: { icon: RefreshCw, color: 'text-blue-500', bg: 'bg-blue-500/10', label: 'Changed' },
    removed: { icon: Trash2, color: 'text-red-500', bg: 'bg-red-500/10', label: 'Removed' },
}

export default function ChangelogPage() {
    return (
        <div className="min-h-dvh bg-background">
            <div className="max-w-3xl mx-auto px-4 py-6 md:py-8">
                <div className="mb-6 md:mb-8">
                    <Link href="/settings" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors mb-3">
                        <ArrowLeft size={12} /> Settings
                    </Link>
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-xl md:text-3xl font-bold">Changelog</h1>
                            <p className="text-xs md:text-muted-foreground mt-0.5">What&apos;s new in Kadence</p>
                        </div>
                        <span className="text-[10px] md:text-sm text-muted-foreground bg-secondary/50 px-2 py-0.5 rounded-full">v{CURRENT_VERSION}</span>
                    </div>
                </div>

                <div className="space-y-6 md:space-y-8">
                    {changelog.map((entry, idx) => (
                        <div key={entry.version} className="relative">
                            {idx < changelog.length - 1 && (
                                <div className="absolute left-4 md:left-[19px] top-10 bottom-0 w-px bg-border/50" />
                            )}
                            <div className="flex gap-3 md:gap-4">
                                <div className="flex-shrink-0 w-8 h-8 md:w-10 md:h-10 rounded-full bg-primary/10 border-2 border-primary/30 flex items-center justify-center text-xs md:text-sm font-bold text-primary">
                                    {idx === 0 ? '✦' : '○'}
                                </div>
                                <div className="flex-1 pb-2">
                                    <div className="flex items-baseline gap-2 md:gap-3 mb-0.5">
                                        <h2 className="text-base md:text-xl font-semibold">v{entry.version}</h2>
                                        {entry.title && <span className="text-xs md:text-sm text-primary font-medium">{entry.title}</span>}
                                    </div>
                                    <p className="text-[10px] md:text-xs text-muted-foreground mb-3">
                                        {new Date(entry.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                                    </p>
                                    {(['added', 'fixed', 'changed', 'removed'] as const).map(type => {
                                        const changes = entry.changes.filter(c => c.type === type)
                                        if (changes.length === 0) return null
                                        const config = typeConfig[type]
                                        const Icon = config.icon
                                        return (
                                            <div key={type} className="mb-2">
                                                <div className={`inline-flex items-center gap-1 text-[10px] md:text-xs font-medium ${config.color} ${config.bg} px-1.5 py-0.5 rounded-full mb-1`}>
                                                    <Icon size={10} /> {config.label}
                                                </div>
                                                <ul className="space-y-1 ml-1">
                                                    {changes.map((change, i) => (
                                                        <li key={i} className="text-xs md:text-sm text-muted-foreground flex items-start gap-1.5">
                                                            <span className="text-border mt-0.5">•</span>
                                                            <span>{change.description}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-8 md:mt-12 pt-4 md:pt-6 border-t border-border/30 text-center">
                    <p className="text-[10px] md:text-xs text-muted-foreground/60">Built with care for your productivity</p>
                </div>
            </div>
        </div>
    )
}
