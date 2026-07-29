import dynamic from 'next/dynamic'
import { BarChart3, ArrowLeft } from 'lucide-react'
import ParchmentWrapper from '@/components/ParchmentWrapper'
import Link from 'next/link'

const AnalyticsDashboard = dynamic(() => import('@/components/AnalyticsDashboard'), {
    loading: () => <div className="animate-pulse h-48 bg-secondary rounded-xl" />,
})

const AIInsights = dynamic(() => import('@/components/AIInsights'), {
    loading: () => <div className="animate-pulse h-24 bg-secondary rounded-xl" />,
})

export default function StatsPage() {
    return (
        <ParchmentWrapper>
            <div className="max-w-5xl mx-auto space-y-3 md:space-y-6">
                {/* Mobile-compact page header */}
                <div className="page-header-mobile">
                    <div className="page-header-left">
                        <div className="page-header-icon">
                            <BarChart3 className="w-4 h-4" />
                        </div>
                        <div>
                            <h1 className="page-title-mobile">Stats</h1>
                            <p className="page-subtitle-mobile">Performance insights</p>
                        </div>
                    </div>
                    <Link
                        href="/"
                        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                        style={{ minHeight: 44, minWidth: 44, display: 'flex', alignItems: 'center' }}
                        aria-label="Back to Dashboard"
                    >
                        <ArrowLeft size={16} />
                        <span className="hidden md:inline">Dashboard</span>
                    </Link>
                </div>

                <AIInsights />
                <AnalyticsDashboard />
            </div>
        </ParchmentWrapper>
    )
}
