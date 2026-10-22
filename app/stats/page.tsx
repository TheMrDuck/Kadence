import dynamic from 'next/dynamic'
import NotebookFolio from '@/components/NotebookFolio'

const AnalyticsDashboard = dynamic(() => import('@/components/AnalyticsDashboard'), {
    loading: () => <div className="animate-pulse h-48 journal-card" />,
})

const AIInsights = dynamic(() => import('@/components/AIInsights'), {
    loading: () => <div className="animate-pulse h-24 journal-card" />,
})

export default function StatsPage() {
    return (
        <NotebookFolio>
            <div className="space-y-6 md:space-y-8">
                {/* ── Journal Page Header ── */}
                <div className="journal-page-header">
                    <p className="type-overline" style={{ marginBottom: '0.25rem' }}>Reflection</p>
                    <h1 className="journal-page-date">Analytics & Review</h1>
                    <p className="journal-page-entry-line">
                        Reflect on your momentum, productivity velocity, and habits over time.
                    </p>
                </div>

                <AIInsights />
                <AnalyticsDashboard />
            </div>
        </NotebookFolio>
    )
}
