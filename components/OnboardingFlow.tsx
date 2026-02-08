'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

interface OnboardingStep {
    target: string  // CSS selector
    title: string
    content: string
    position: 'top' | 'bottom' | 'left' | 'right'
}

const ONBOARDING_STEPS: OnboardingStep[] = [
    {
        target: '[data-onboarding="today-focus"]',
        title: 'Welcome to Learning OS! 👋',
        content: "This is your Today's Focus - your daily tasks for achieving your goals.",
        position: 'bottom',
    },
    {
        target: '[data-onboarding="nav"]',
        title: 'Navigation',
        content: 'Switch between Today, Week planning, and Goals management.',
        position: 'bottom',
    },
    {
        target: '[data-onboarding="focus-timer"]',
        title: 'Focus Timer ⏱️',
        content: 'Start a Pomodoro session! Link it to a goal to track your focus time.',
        position: 'bottom',
    },
    {
        target: '[data-onboarding="keyboard"]',
        title: 'Keyboard Shortcuts',
        content: 'Press "?" anytime to see all available keyboard shortcuts.',
        position: 'bottom',
    },
]

interface TooltipPosition {
    top: number
    left: number
}

export default function OnboardingFlow() {
    const [isActive, setIsActive] = useState(false)
    const [currentStep, setCurrentStep] = useState(0)
    const [tooltipPosition, setTooltipPosition] = useState<TooltipPosition>({ top: 0, left: 0 })
    const tooltipRef = useRef<HTMLDivElement>(null)

    // Check if onboarding has been completed
    useEffect(() => {
        const completed = localStorage.getItem('onboardingCompleted')
        const firstVisit = !localStorage.getItem('hasVisited')

        if (firstVisit) {
            localStorage.setItem('hasVisited', 'true')
            // Delay to allow page to render
            setTimeout(() => setIsActive(true), 1000)
        } else if (!completed) {
            // Offer to restart onboarding
        }
    }, [])

    // Position tooltip near target element
    const positionTooltip = useCallback(() => {
        const step = ONBOARDING_STEPS[currentStep]
        if (!step) return

        const target = document.querySelector(step.target)
        if (!target) {
            // Skip to next step if target not found
            if (currentStep < ONBOARDING_STEPS.length - 1) {
                setCurrentStep(prev => prev + 1)
            }
            return
        }

        const rect = target.getBoundingClientRect()
        const tooltip = tooltipRef.current
        const tooltipHeight = tooltip?.offsetHeight || 150
        const tooltipWidth = tooltip?.offsetWidth || 320

        let top = 0
        let left = 0

        switch (step.position) {
            case 'bottom':
                top = rect.bottom + 16
                left = rect.left + rect.width / 2 - tooltipWidth / 2
                break
            case 'top':
                top = rect.top - tooltipHeight - 16
                left = rect.left + rect.width / 2 - tooltipWidth / 2
                break
            case 'left':
                top = rect.top + rect.height / 2 - tooltipHeight / 2
                left = rect.left - tooltipWidth - 16
                break
            case 'right':
                top = rect.top + rect.height / 2 - tooltipHeight / 2
                left = rect.right + 16
                break
        }

        // Keep within viewport
        left = Math.max(16, Math.min(window.innerWidth - tooltipWidth - 16, left))
        top = Math.max(16, Math.min(window.innerHeight - tooltipHeight - 16, top))

        setTooltipPosition({ top, left })

        // Highlight target
        target.classList.add('ring-2', 'ring-primary', 'ring-offset-2', 'z-50', 'relative')
    }, [currentStep])

    useEffect(() => {
        if (isActive) {
            positionTooltip()
            window.addEventListener('resize', positionTooltip)
            return () => window.removeEventListener('resize', positionTooltip)
        }
    }, [isActive, currentStep, positionTooltip])

    const handleNext = () => {
        // Remove highlight from current target
        const step = ONBOARDING_STEPS[currentStep]
        const target = document.querySelector(step?.target || '')
        target?.classList.remove('ring-2', 'ring-primary', 'ring-offset-2', 'z-50', 'relative')

        if (currentStep < ONBOARDING_STEPS.length - 1) {
            setCurrentStep(prev => prev + 1)
        } else {
            completeOnboarding()
        }
    }

    const handleSkip = () => {
        // Remove all highlights
        ONBOARDING_STEPS.forEach(step => {
            const target = document.querySelector(step.target)
            target?.classList.remove('ring-2', 'ring-primary', 'ring-offset-2', 'z-50', 'relative')
        })
        completeOnboarding()
    }

    const completeOnboarding = () => {
        localStorage.setItem('onboardingCompleted', 'true')
        setIsActive(false)
    }

    if (!isActive) return null

    const step = ONBOARDING_STEPS[currentStep]

    return (
        <>
            {/* Overlay */}
            <div className="fixed inset-0 bg-black/50 z-40" onClick={handleSkip} />

            {/* Tooltip */}
            <div
                ref={tooltipRef}
                className="fixed z-50 bg-background border border-border rounded-xl p-4 shadow-xl max-w-xs
                    animate-fade-in"
                style={{ top: tooltipPosition.top, left: tooltipPosition.left }}
            >
                <h3 className="font-semibold text-lg mb-2">{step?.title}</h3>
                <p className="text-muted-foreground text-sm mb-4">{step?.content}</p>

                <div className="flex items-center justify-between">
                    <button
                        onClick={handleSkip}
                        className="text-sm text-muted-foreground hover:text-foreground"
                    >
                        Skip
                    </button>
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                            {currentStep + 1} / {ONBOARDING_STEPS.length}
                        </span>
                        <button
                            onClick={handleNext}
                            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg 
                                hover:bg-primary/90 transition text-sm font-medium"
                        >
                            {currentStep === ONBOARDING_STEPS.length - 1 ? 'Finish' : 'Next'}
                        </button>
                    </div>
                </div>
            </div>
        </>
    )
}

// Re-run onboarding utility function
export function restartOnboarding() {
    localStorage.removeItem('onboardingCompleted')
    window.location.reload()
}
