'use client'

import { ReactNode, ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
import { useHaptics } from '@/hooks/useHaptics'

interface TouchableProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    children: ReactNode
    hapticType?: 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error'
    pressScale?: number
    disabled?: boolean
}

export function Touchable({ 
    children, 
    className,
    hapticType = 'light',
    pressScale = 0.95,
    disabled = false,
    onClick,
    ...props 
}: TouchableProps) {
    const { triggerHaptic } = useHaptics()

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
        if (disabled) return
        triggerHaptic(hapticType)
        onClick?.(e)
    }

    return (
        <button
            className={cn(
                'transition-all duration-150 ease-out',
                'active:scale-95',
                'touch-manipulation',
                disabled && 'opacity-50 cursor-not-allowed',
                className
            )}
            style={{ '--tw-scale': pressScale } as React.CSSProperties}
            disabled={disabled}
            onClick={handleClick}
            {...props}
        >
            {children}
        </button>
    )
}

interface PressableProps {
    children: ReactNode
    className?: string
    onPress?: () => void
    disabled?: boolean
}

export function Pressable({ 
    children, 
    className,
    onPress,
    disabled = false 
}: PressableProps) {
    const { hapticLight } = useHaptics()

    return (
        <div
            className={cn(
                'transition-all duration-150 ease-out',
                'active:scale-98 active:opacity-80',
                'touch-manipulation',
                disabled && 'opacity-50 pointer-events-none',
                className
            )}
            onClick={() => {
                if (!disabled) {
                    hapticLight()
                    onPress?.()
            }}}
            role="button"
            tabIndex={disabled ? -1 : 0}
        >
            {children}
        </div>
    )
}
