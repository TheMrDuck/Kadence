'use client'

interface ProgressBarProps {
    value: number  // 0-100
    label?: string
    showPercentage?: boolean
    size?: 'sm' | 'md' | 'lg'
    color?: 'primary' | 'success' | 'warning'
}

export function ProgressBar({
    value,
    label,
    showPercentage = true,
    size = 'md',
    color = 'primary'
}: ProgressBarProps) {
    const clampedValue = Math.min(100, Math.max(0, value))

    const sizeClasses = {
        sm: 'h-1.5',
        md: 'h-2.5',
        lg: 'h-4'
    }

    const colorClasses = {
        primary: 'bg-primary',
        success: 'bg-green-500',
        warning: 'bg-yellow-500'
    }

    return (
        <div className="w-full">
            {(label || showPercentage) && (
                <div className="flex justify-between items-center mb-1">
                    {label && <span className="text-sm text-muted-foreground">{label}</span>}
                    {showPercentage && (
                        <span className="text-sm font-medium text-foreground">{Math.round(clampedValue)}%</span>
                    )}
                </div>
            )}
            <div className={`w-full bg-muted rounded-full overflow-hidden ${sizeClasses[size]}`}>
                <div
                    className={`${sizeClasses[size]} ${colorClasses[color]} rounded-full transition-all duration-500 ease-out`}
                    style={{ width: `${clampedValue}%` }}
                />
            </div>
        </div>
    )
}
