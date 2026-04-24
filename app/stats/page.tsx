import dynamic from 'next/dynamic'
import { BarChart3 } from 'lucide-react'

const AnalyticsDashboard = dynamic(() => import('@/components/AnalyticsDashboard'), {
    loading: () => <div className="animate-pulse h-96 bg-secondary rounded-xl" />,
})

const AIInsights = dynamic(() => import('@/components/AIInsights'), {
    loading: () => <div className="animate-pulse h-48 bg-secondary rounded-xl" />,
})

export default function StatsPage() {
    return (
        <main className="min-h-screen bg-background text-foreground p-4 md:p-8">
            <div className="max-w-5xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center">
                        <BarChart3 className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-foreground">Stats</h1>
                        <p className="text-xs text-muted-foreground">Performance insights</p>
                    </div>
                </div>

                <AIInsights />
                <AnalyticsDashboard />
            </div>
        </main>
    )
}
