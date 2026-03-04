import dynamic from 'next/dynamic'

const AnalyticsDashboard = dynamic(() => import('@/components/AnalyticsDashboard'), {
    loading: () => <div className="animate-pulse h-96 bg-secondary rounded-xl" />,
})

const AIInsights = dynamic(() => import('@/components/AIInsights'), {
    loading: () => <div className="animate-pulse h-48 bg-secondary rounded-xl" />,
})

export default function StatsPage() {
    return (
        <div className="max-w-5xl mx-auto space-y-4 md:space-y-6">
            <AIInsights />
            <AnalyticsDashboard />
        </div>
    )
}
