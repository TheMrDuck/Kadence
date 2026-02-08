import AnalyticsDashboard from '@/components/AnalyticsDashboard'
import AIInsights from '@/components/AIInsights'

export default function StatsPage() {
    return (
        <div className="max-w-5xl mx-auto space-y-6">
            <AIInsights />
            <AnalyticsDashboard />
        </div>
    )
}
