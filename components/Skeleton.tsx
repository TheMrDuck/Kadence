interface SkeletonProps {
    className?: string
}

export function Skeleton({ className = '' }: SkeletonProps) {
    return (
        <div className={`animate-pulse bg-muted rounded ${className}`} />
    )
}

export function CardSkeleton() {
    return (
        <div className="bg-card rounded-xl p-6 border border-border shadow-resting">
            <Skeleton className="h-8 w-1/3 mb-4" />
            <div className="space-y-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
            </div>
        </div>
    )
}

export function ListItemSkeleton() {
    return (
        <div className="flex items-center gap-3 p-4 bg-secondary/50 rounded-xl border border-border">
            <Skeleton className="w-6 h-6 rounded-full" />
            <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
            </div>
            <Skeleton className="h-8 w-8 rounded-lg" />
        </div>
    )
}

export function FormSkeleton() {
    return (
        <div className="space-y-3 mb-6">
            <Skeleton className="h-12 w-full" />
            <div className="flex gap-2">
                <Skeleton className="h-10 w-24" />
                <Skeleton className="h-10 w-24" />
                <Skeleton className="h-10 w-24" />
            </div>
        </div>
    )
}

export function GridSkeleton({ items = 4 }: { items?: number }) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: items }).map((_, i) => (
                <div key={i} className="bg-secondary p-5 rounded-xl border border-border">
                    <div className="flex justify-between items-start mb-3">
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-32" />
                            <Skeleton className="h-4 w-20" />
                        </div>
                        <Skeleton className="h-10 w-10 rounded-lg" />
                    </div>
                    <Skeleton className="h-3 w-full mb-2" />
                    <Skeleton className="h-8 w-full rounded-lg" />
                </div>
            ))}
        </div>
    )
}

export function ProgressCardSkeleton() {
    return (
        <div className="bg-card rounded-xl p-6 border border-border">
            <div className="flex items-center justify-between mb-4">
                <Skeleton className="h-6 w-40" />
                <Skeleton className="h-4 w-16" />
            </div>
            <Skeleton className="h-4 w-full mb-2" />
            <div className="flex justify-between">
                <Skeleton className="h-3 w-12" />
                <Skeleton className="h-3 w-12" />
            </div>
        </div>
    )
}
