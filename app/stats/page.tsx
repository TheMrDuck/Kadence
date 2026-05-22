import dynamic from 'next/dynamic'
import { BarChart3, ArrowLeft } from 'lucide-react'
import ParchmentWrapper from '@/components/ParchmentWrapper'
import Link from 'next/link'

const AnalyticsDashboard = dynamic(() => import('@/components/AnalyticsDashboard'), {
    loading: () => <div className="animate-pulse h-96 bg-secondary rounded-xl" />,
})

const AIInsights = dynamic(() => import('@/components/AIInsights'), {
    loading: () => <div className="animate-pulse h-48 bg-secondary rounded-xl" />,
})

export default function StatsPage() {
    return (
        <ParchmentWrapper>
            <div className="max-w-5xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center">
                            <BarChart3 className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                            <h1 className="font-serif text-2xl text-foreground italic">Stats</h1>
                            <p className="text-xs text-foreground/60 tabular-mono">Performance insights</p>
                        </div>
                    </div>
                    <Link href="/" className="flex items-center gap-1.5 text-sm text-muted-foreground/60 hover:text-foreground transition-colors min-h-[44px] py-2">
                        <ArrowLeft size={14} />
                        Dashboard
                    </Link>
                </div>

                <AIInsights />
                <AnalyticsDashboard />
            </div>
        </ParchmentWrapper>
    )
}

