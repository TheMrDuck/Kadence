import dynamic from 'next/dynamic'

const AnalyticsDashboard = dynamic(() => import('@/components/AnalyticsDashboard'), {
    loading: () => <div className="animate-pulse h-48 journal-card" />,
})

const AIInsights = dynamic(() => import('@/components/AIInsights'), {
    loading: () => <div className="animate-pulse h-24 journal-card" />,
})

export default function StatsPage() {
    return (
        <div className="notebook-two-page-grid pb-12">
            {/* ── LEFT PAGE (Verso): AI Insights & Executive Reflection ── */}
            <div className="notebook-page-verso space-y-6">
                <div className="journal-page-header">
                    <p className="type-overline" style={{ marginBottom: '0.25rem' }}>Reflection</p>
                    <h1 className="journal-page-date">Analytics & Review</h1>
                    <p className="journal-page-entry-line">
                        Reflect on your momentum, productivity velocity, and habits over time.
                    </p>
                </div>

                <AIInsights />

                <div className="journal-card p-5 paper-grain space-y-2">
                    <div className="chapter-header mb-2">
                        <span className="chapter-number">§ Momentum</span>
                        <span className="chapter-title">Habit Consistency</span>
                    </div>
                    <p className="text-sm text-foreground/80 leading-relaxed font-body">
                        Consistent daily action yields compound progress. The metrics on the facing page reflect completed focus blocks, recurring rituals, and goal milestone velocity.
                    </p>
                </div>
            </div>

            {/* ── RIGHT PAGE (Recto): Quantitative Metrics & Charts ── */}
            <div className="notebook-page-recto space-y-6">
                <AnalyticsDashboard />
            </div>
        </div>
    )
}
