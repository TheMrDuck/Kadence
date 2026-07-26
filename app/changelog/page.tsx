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
        <div className="min-h-screen bg-background">
            <div className="max-w-3xl mx-auto px-4 py-8">
                {/* Header */}
                <div className="mb-8">
                    <Link
                        href="/settings"
                        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-4"
                    >
                        <ArrowLeft size={14} />
                        Settings
                    </Link>
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-3xl font-bold">Changelog</h1>
                            <p className="text-muted-foreground mt-1">
                                What&apos;s new in Kadence
                            </p>
                        </div>
                        <span className="text-sm text-muted-foreground bg-secondary/50 px-3 py-1 rounded-full">
                            v{CURRENT_VERSION}
                        </span>
                    </div>
                </div>

                {/* Versions */}
                <div className="space-y-8">
                    {changelog.map((entry, idx) => (
                        <div key={entry.version} className="relative">
                            {/* Timeline line */}
                            {idx < changelog.length - 1 && (
                                <div className="absolute left-[19px] top-10 bottom-0 w-px bg-border/50" />
                            )}

                            <div className="flex gap-4">
                                {/* Timeline dot */}
                                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 border-2 border-primary/30 flex items-center justify-center text-sm font-bold text-primary">
                                    {idx === 0 ? '✦' : '○'}
                                </div>

                                {/* Content */}
                                <div className="flex-1 pb-2">
                                    <div className="flex items-baseline gap-3 mb-1">
                                        <h2 className="text-xl font-semibold">
                                            v{entry.version}
                                        </h2>
                                        {entry.title && (
                                            <span className="text-sm text-primary font-medium">
                                                {entry.title}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-muted-foreground mb-4">
                                        {new Date(entry.date).toLocaleDateString('en-US', {
                                            year: 'numeric',
                                            month: 'long',
                                            day: 'numeric',
                                        })}
                                    </p>

                                    {/* Changes grouped by type */}
                                    {(['added', 'fixed', 'changed', 'removed'] as const).map(type => {
                                        const changes = entry.changes.filter(c => c.type === type)
                                        if (changes.length === 0) return null
                                        const config = typeConfig[type]
                                        const Icon = config.icon
                                        return (
                                            <div key={type} className="mb-3">
                                                <div className={`inline-flex items-center gap-1.5 text-xs font-medium ${config.color} ${config.bg} px-2 py-0.5 rounded-full mb-2`}>
                                                    <Icon size={12} />
                                                    {config.label}
                                                </div>
                                                <ul className="space-y-1.5 ml-1">
                                                    {changes.map((change, i) => (
                                                        <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                                                            <span className="text-border mt-1.5">•</span>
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

                {/* Footer */}
                <div className="mt-12 pt-6 border-t border-border/30 text-center">
                    <p className="text-xs text-muted-foreground/60">
                        Built with care for your productivity
                    </p>
                </div>
            </div>
        </div>
    )
}
