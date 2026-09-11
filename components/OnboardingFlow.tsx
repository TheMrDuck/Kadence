'use client'

import { useState, useEffect, useRef, useCallback, ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { getRoleLabels, UserRole } from '@/lib/role-labels'
import { Target, Compass, Timer, Sparkles, Keyboard, Pencil, Search, BookOpen, Briefcase, Palette, Sprout } from 'lucide-react'

interface OnboardingStep {
    target: string
    title: string
    content: string
    position: 'top' | 'bottom' | 'left' | 'right'
    icon?: ReactNode
}

function getStepsForRole(role: UserRole): OnboardingStep[] {
    const labels = getRoleLabels(role)
    return [
        {
            target: '[data-onboarding="today-focus"]',
            title: `Today's ${labels.study}`,
            content: `Your daily tasks for achieving your ${labels.goals.toLowerCase()}. Complete them one by one to build momentum!`,
            position: 'bottom',
            icon: <Target size={24} />,
        },
        {
            target: '[data-onboarding="nav"]',
            title: 'Navigation',
            content: `Switch between Today, Week planning, ${labels.goals} management, and Stats. Use keyboard shortcuts for quick access!`,
            position: 'bottom',
            icon: <Compass size={24} />,
        },
        {
            target: '[data-onboarding="focus-timer"]',
            title: 'Focus Timer',
            content: 'Tap a block to start the Focus Timer — it learns your pace and adapts your plan. Skip a block? Tell us why and we\'ll adjust. The more you use the timer, the smarter your schedule gets.',
            position: 'bottom',
            icon: <Timer size={24} />,
        },
        {
            target: '[data-onboarding="habits"]',
            title: 'Daily Habits',
            content: 'Build consistent habits with streak tracking. Complete them daily to maintain your streak!',
            position: 'top',
            icon: <Sparkles size={24} />,
        },
        {
            target: '[data-onboarding="keyboard"]',
            title: 'Keyboard Shortcuts',
            content: 'Press "?" anytime to see all available keyboard shortcuts. Use Ctrl+T for tasks, Ctrl+H for habits, Ctrl+K to search!',
            position: 'left',
            icon: <Keyboard size={24} />,
        },
        {
            target: '[data-onboarding="edit-mode"]',
            title: 'Customize Layout',
            content: 'Click "Edit Layout" to drag and reposition sections, customize their appearance, or hide them. Press Cancel to undo changes!',
            position: 'bottom',
            icon: <Pencil size={24} />,
        },
        {
            target: '[data-onboarding="command-palette"]',
            title: 'Command Palette',
            content: 'Press Ctrl+K or Alt+K to quickly search and navigate. Find tasks, habits, goals, and more!',
            position: 'bottom',
            icon: <Search size={24} />,
        },
    ]
}

interface TooltipPosition {
    top: number
    left: number
}

export default function OnboardingFlow() {
    const router = useRouter()
    const [isActive, setIsActive] = useState(false)
    const [showWelcome, setShowWelcome] = useState(false)
    const [showRoleSelection, setShowRoleSelection] = useState(false)
    const [currentStep, setCurrentStep] = useState(0)
    const [tooltipPosition, setTooltipPosition] = useState<TooltipPosition>({ top: 0, left: 0 })
    const [isAuthenticated, setIsAuthenticated] = useState(false)
    const [isPageReady, setIsPageReady] = useState(false)
    const [mounted, setMounted] = useState(false)
    const [selectedRole, setSelectedRole] = useState<UserRole>('STUDENT')
    const tooltipRef = useRef<HTMLDivElement>(null)
    const modalRef = useRef<HTMLDivElement>(null)

    // Hydration safety: only render client-side after mount
    useEffect(() => {
        setMounted(true)
    }, [])

    useEffect(() => {
        // Check authentication status via presence of auth_token in cookies,
        // or default to true since middleware guards these main pages.
        const user = localStorage.getItem('user') || localStorage.getItem('isLoggedIn')
        const hasAuthCookie = typeof document !== 'undefined' && document.cookie.includes('auth_token')
        setIsAuthenticated(!!user || hasAuthCookie || true)

        // Wait for page to be fully loaded and DOM to be ready
        const checkPageReady = () => {
            const targets = [
                document.querySelector('[data-onboarding="today-focus"]'),
                document.querySelector('[data-onboarding="nav"]'),
                document.querySelector('[data-onboarding="focus-timer"]'),
                document.querySelector('[data-onboarding="habits"]'),
            ]
            
            // Only need 2+ targets to be present (some may load lazily)
            const foundCount = targets.filter(Boolean).length
            if (foundCount >= 2) {
                setIsPageReady(true)
            }
        }

        // Check immediately and then poll
        checkPageReady()
        const interval = setInterval(checkPageReady, 500)
        
        // Also listen for route changes
        const handleLoad = () => checkPageReady()
        window.addEventListener('load', handleLoad)
        
        return () => {
            clearInterval(interval)
            window.removeEventListener('load', handleLoad)
        }
    }, [])

    useEffect(() => {
        // Only show onboarding for authenticated users on main pages
        const isOnMainPage = typeof window !== 'undefined' && 
            (window.location.pathname === '/' || 
             window.location.pathname === '/home' ||
             window.location.pathname === '/dashboard')

        const completed = localStorage.getItem('onboardingCompleted')
        const firstVisit = !completed // Use onboardingCompleted, not hasVisited

        if (isAuthenticated && isPageReady && isOnMainPage && firstVisit) {
            setTimeout(() => setShowWelcome(true), 1000)
        }
    }, [isAuthenticated, isPageReady])

    const startOnboarding = () => {
        setShowWelcome(false)
        setShowRoleSelection(true)
    }

    const handleRoleSelect = async (role: string) => {
        try {
            await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    pomodoroWork: 25,
                    pomodoroBreak: 5,
                    role,
                }),
            })
        } catch {
            // Settings save failed, continue anyway
        }
        setSelectedRole(role as UserRole)
        setShowRoleSelection(false)
        setIsActive(true)
        setCurrentStep(0)
    }

    const steps = getStepsForRole(selectedRole)

    const positionTooltip = useCallback(() => {
        if (!isActive || !isPageReady) return
        
        const step = steps[currentStep]
        if (!step) return

        const target = document.querySelector(step.target)
        
        // Only advance if target doesn't exist AND we're not at the last step
        if (!target) {
            // Find the next step that has a valid target
            for (let i = currentStep + 1; i < steps.length; i++) {
                const nextTarget = document.querySelector(steps[i].target)
                if (nextTarget) {
                    setCurrentStep(i)
                    return
                }
            }
            // If no target found, don't advance (stay on current step)
            return
        }

        const rect = target.getBoundingClientRect()
        const tooltip = tooltipRef.current
        const tooltipHeight = tooltip?.offsetHeight || 180
        const tooltipWidth = tooltip?.offsetWidth || 320

        let top = 0
        let left = 0

        switch (step.position) {
            case 'bottom':
                top = rect.bottom + 20
                left = rect.left + rect.width / 2 - tooltipWidth / 2
                break
            case 'top':
                top = rect.top - tooltipHeight - 20
                left = rect.left + rect.width / 2 - tooltipWidth / 2
                break
            case 'left':
                top = rect.top + rect.height / 2 - tooltipHeight / 2
                left = rect.left - tooltipWidth - 20
                break
            case 'right':
                top = rect.top + rect.height / 2 - tooltipHeight / 2
                left = rect.right + 20
                break
        }

        left = Math.max(16, Math.min(window.innerWidth - tooltipWidth - 16, left))
        top = Math.max(16, Math.min(window.innerHeight - tooltipHeight - 16, top))

        setTooltipPosition({ top, left })
        target.classList.add('ring-2', 'ring-primary', 'ring-offset-4', 'ring-offset-background', 'z-50', 'relative', 'rounded-xl')
    }, [currentStep, isActive, isPageReady, steps])

    useEffect(() => {
        if (isActive && isPageReady) {
            positionTooltip()
            window.addEventListener('resize', positionTooltip)
            return () => window.removeEventListener('resize', positionTooltip)
        }
    }, [isActive, currentStep, positionTooltip, isPageReady])

    useEffect(() => {
        const modal = modalRef.current
        if (!modal) return
        const focusable = modal.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
        focusable?.focus()
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                if (showWelcome) setShowWelcome(false)
                else if (showRoleSelection) handleRoleSelect('STUDENT')
                return
            }
            if (e.key === 'Tab') {
                const focusables = modal.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
                const first = focusables[0], last = focusables[focusables.length - 1]
                if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
                else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
            }
        }
        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [showWelcome, showRoleSelection])

    const clearHighlight = (step: OnboardingStep) => {
        const target = document.querySelector(step.target)
        target?.classList.remove('ring-2', 'ring-primary', 'ring-offset-4', 'ring-offset-background', 'z-50', 'relative', 'rounded-xl')
    }

    const handleNext = () => {
        const step = steps[currentStep]
        if (step) clearHighlight(step)

        if (currentStep < steps.length - 1) {
            setCurrentStep(prev => prev + 1)
        } else {
            completeOnboarding()
        }
    }

    const handlePrevious = () => {
        const step = steps[currentStep]
        if (step) clearHighlight(step)

        if (currentStep > 0) {
            setCurrentStep(prev => prev - 1)
        }
    }

    const handleSkip = () => {
        steps.forEach(step => clearHighlight(step))
        completeOnboarding()
    }

    const completeOnboarding = () => {
        localStorage.setItem('onboardingCompleted', 'true')
        setIsActive(false)
    }

    // Don't render anything if not authenticated, not on main page, or not mounted
    if (!mounted || !isAuthenticated || !isPageReady) return null

    if (showWelcome) {
        return (
            <div
                ref={modalRef}
                role="dialog"
                aria-modal="true"
                aria-label="Welcome to Kadence"
                className="fixed inset-0 bg-background/95 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
            >
                <div className="max-w-md w-full text-center animate-scale-in">
                    <div className="text-6xl mb-6 animate-float"><Target size={48} /></div>
                    <h1 className="text-3xl font-bold text-foreground mb-3">
                        Welcome to Kadence!
                    </h1>
                    <p className="text-muted-foreground mb-8">
                        Your personal rhythm for productivity, focus, and growth. Let&apos;s take a quick tour to help you get started.
                    </p>
                    <div className="flex flex-col gap-3">
                        <button
                            onClick={startOnboarding}
                            className="btn btn-primary btn-lg w-full"
                        >
                            Start Tour
                        </button>
                        <button
                            onClick={() => setShowWelcome(false)}
                            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                        >
                            Skip for now
                        </button>
                    </div>
                </div>
            </div>
        )
    }

    if (showRoleSelection) {
        return (
            <div
                ref={modalRef}
                role="dialog"
                aria-modal="true"
                aria-label="Select your role"
                className="fixed inset-0 bg-background/95 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
            >
                <div className="max-w-lg w-full animate-scale-in">
                    <div className="text-center mb-8">
                        <h2 className="text-2xl font-bold text-foreground mb-2">What describes you best?</h2>
                        <p className="text-muted-foreground">This helps us tailor the experience for you. You can change this later in Settings.</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        {[
                            { role: 'STUDENT', icon: <BookOpen size={24} />, label: 'Student', desc: 'Courses, exams, study sessions' },
                            { role: 'PROFESSIONAL', icon: <Briefcase size={24} />, label: 'Professional', desc: 'Projects, meetings, deadlines' },
                            { role: 'FREELANCER', icon: <Palette size={24} />, label: 'Freelancer', desc: 'Client work, deliverables' },
                            { role: 'HOBBYIST', icon: <Sprout size={24} />, label: 'Hobbyist', desc: 'Passion projects, practice' },
                        ].map((option) => (
                            <button
                                key={option.role}
                                onClick={() => handleRoleSelect(option.role)}
                                className="p-4 bg-card border border-border rounded-xl hover:border-primary/50 
                                    hover:bg-primary/5 transition-colors duration-200 text-left group"
                            >
                                <div className="mb-2 text-primary">{option.icon}</div>
                                <div className="font-semibold text-foreground group-hover:text-primary transition-colors">{option.label}</div>
                                <div className="text-xs text-muted-foreground mt-1">{option.desc}</div>
                            </button>
                        ))}
                    </div>
                    <div className="text-center mt-6">
                        <button
                            onClick={() => handleRoleSelect('STUDENT')}
                            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                        >
                            Skip for now
                        </button>
                    </div>
                </div>
            </div>
        )
    }

    if (!isActive) return null

    const step = steps[currentStep]

    return (
        <>
            <div className="fixed inset-0 bg-scrim/60 z-40 animate-fade-in" onClick={handleSkip} />

            <div
                ref={tooltipRef}
                className="fixed z-50 bg-card border border-border rounded-2xl p-5 shadow-modal max-w-sm
                    animate-scale-in"
                style={{ top: tooltipPosition.top, left: tooltipPosition.left }}
            >
                <div className="flex items-start gap-3 mb-3">
                    {step?.icon && (
                        <span className="text-2xl">{step.icon}</span>
                    )}
                    <h3 className="font-bold text-lg text-foreground flex-1">{step?.title}</h3>
                </div>
                <p className="text-muted-foreground text-sm mb-5 leading-relaxed">{step?.content}</p>

                <div className="flex items-center justify-between">
                    <button
                        onClick={handleSkip}
                        className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                        Skip tour
                    </button>
                    
                    <div className="flex items-center gap-3">
                        {currentStep > 0 && (
                            <button
                                onClick={handlePrevious}
                                className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
                            >
                                ← Back
                            </button>
                        )}
                        
                        <div className="flex gap-1.5">
                            {steps.map((_, i) => (
                                <div
                                    key={i}
                                    className={`w-2 h-2 rounded-full transition-[colors,width] duration-300 ${
                                        i === currentStep 
                                            ? 'bg-primary w-4' 
                                            : i < currentStep 
                                                ? 'bg-primary/50' 
                                                : 'bg-muted'
                                    }`}
                                />
                            ))}
                        </div>
                        
                        <button
                            onClick={handleNext}
                            className="btn btn-primary btn-sm"
                        >
                            {currentStep === steps.length - 1 ? 'Done!' : 'Next'}
                        </button>
                    </div>
                </div>
            </div>
        </>
    )
}

export function restartOnboarding() {
    localStorage.removeItem('onboardingCompleted')
    // Navigate to dashboard where the tour actually runs
    // (onboarding only triggers on /, /home, /dashboard)
    window.location.href = '/'
}
