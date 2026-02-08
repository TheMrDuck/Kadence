'use client'

import { useState } from 'react'

interface PlanningWizardProps {
    onGenerate: (preferences: { timeAvailable: string; energy: string; minimumViable: boolean }) => void
    onCancel: () => void
    isGenerating: boolean
}

export default function PlanningWizard({ onGenerate, onCancel, isGenerating }: PlanningWizardProps) {
    const [step, setStep] = useState(1)
    const [timeAvailable, setTimeAvailable] = useState<'light' | 'normal' | 'intense'>('normal')
    const [energy, setEnergy] = useState<'exhausted' | 'normal' | 'high'>('normal')

    const handleNext = () => {
        if (step < 3) {
            setStep(step + 1)
        } else {
            onGenerate({
                timeAvailable,
                energy,
                minimumViable: timeAvailable === 'light' && energy === 'exhausted'
            })
        }
    }

    return (
        <div className="bg-gradient-to-br from-background to-secondary/30 rounded-2xl p-8 border border-border max-w-2xl mx-auto">
            {/* Progress */}
            <div className="flex gap-2 mb-8">
                {[1, 2, 3].map(s => (
                    <div
                        key={s}
                        className={`h-1.5 flex-1 rounded-full transition-all
                            ${s <= step ? 'bg-primary' : 'bg-muted-foreground/30'}`}
                    />
                ))}
            </div>

            {/* Header */}
            <div className="text-center mb-8">
                <span className="text-4xl mb-4 block">
                    {step === 1 ? '⏰' : step === 2 ? '⚡' : '✨'}
                </span>
                <h2 className="text-2xl font-bold text-foreground mb-2">
                    {step === 1 && 'How much time do you have this week?'}
                    {step === 2 && 'How are your energy levels?'}
                    {step === 3 && 'Ready to plan your week!'}
                </h2>
                <p className="text-muted-foreground">
                    {step === 1 && 'Be honest - we will adjust to your reality'}
                    {step === 2 && 'We will balance heavy and light days accordingly'}
                    {step === 3 && 'Here is what your week will look like'}
                </p>
            </div>

            {/* Step 1: Time Available */}
            {step === 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                        { value: 'light' as const, emoji: '🌱', label: 'Light', desc: '~2 hours/day', hours: '14h/week' },
                        { value: 'normal' as const, emoji: '☀️', label: 'Normal', desc: '~4 hours/day', hours: '28h/week' },
                        { value: 'intense' as const, emoji: '🔥', label: 'Intense', desc: '~6 hours/day', hours: '42h/week' },
                    ].map(option => (
                        <button
                            key={option.value}
                            onClick={() => setTimeAvailable(option.value)}
                            className={`p-6 rounded-xl border-2 text-center transition-all
                                ${timeAvailable === option.value
                                    ? 'border-primary bg-primary/10 scale-105'
                                    : 'border-border hover:border-primary/50'
                                }`}
                        >
                            <span className="text-4xl block mb-2">{option.emoji}</span>
                            <span className="font-semibold text-foreground block">{option.label}</span>
                            <span className="text-sm text-muted-foreground block">{option.desc}</span>
                            <span className="text-xs text-primary mt-2 block">{option.hours}</span>
                        </button>
                    ))}
                </div>
            )}

            {/* Step 2: Energy Level */}
            {step === 2 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                        { value: 'exhausted' as const, emoji: '😴', label: 'Exhausted', desc: 'Need gentle start' },
                        { value: 'normal' as const, emoji: '😊', label: 'Normal', desc: 'Ready to go' },
                        { value: 'high' as const, emoji: '💪', label: 'High Energy', desc: 'Let\'s push!' },
                    ].map(option => (
                        <button
                            key={option.value}
                            onClick={() => setEnergy(option.value)}
                            className={`p-6 rounded-xl border-2 text-center transition-all
                                ${energy === option.value
                                    ? 'border-primary bg-primary/10 scale-105'
                                    : 'border-border hover:border-primary/50'
                                }`}
                        >
                            <span className="text-4xl block mb-2">{option.emoji}</span>
                            <span className="font-semibold text-foreground block">{option.label}</span>
                            <span className="text-sm text-muted-foreground block">{option.desc}</span>
                        </button>
                    ))}
                </div>
            )}

            {/* Step 3: Summary */}
            {step === 3 && (
                <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-secondary/50 rounded-xl p-4 text-center">
                            <span className="text-2xl block mb-1">
                                {timeAvailable === 'light' ? '🌱' : timeAvailable === 'normal' ? '☀️' : '🔥'}
                            </span>
                            <span className="text-sm text-muted-foreground">Time</span>
                            <p className="font-semibold text-foreground capitalize">{timeAvailable}</p>
                        </div>
                        <div className="bg-secondary/50 rounded-xl p-4 text-center">
                            <span className="text-2xl block mb-1">
                                {energy === 'exhausted' ? '😴' : energy === 'normal' ? '😊' : '💪'}
                            </span>
                            <span className="text-sm text-muted-foreground">Energy</span>
                            <p className="font-semibold text-foreground capitalize">{energy}</p>
                        </div>
                    </div>

                    {/* MVW Warning */}
                    {timeAvailable === 'light' && energy === 'exhausted' && (
                        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-center">
                            <span className="text-amber-500 text-2xl block mb-2">🛡️</span>
                            <p className="text-amber-400 font-medium">Minimum Viable Week Mode</p>
                            <p className="text-sm text-muted-foreground mt-1">
                                We will focus only on your Core goals. Take care of yourself.
                            </p>
                        </div>
                    )}

                    <div className="text-center text-muted-foreground text-sm">
                        <p>The planner will:</p>
                        <ul className="mt-2 space-y-1">
                            <li>✓ Balance Heavy and Light days</li>
                            <li>✓ Prioritize Core goals</li>
                            <li>✓ Include recovery time</li>
                        </ul>
                    </div>
                </div>
            )}

            {/* Navigation */}
            <div className="flex gap-3 mt-8">
                {step > 1 ? (
                    <button
                        onClick={() => setStep(step - 1)}
                        className="flex-1 py-3 rounded-lg bg-secondary text-foreground 
                            font-medium hover:bg-secondary/80 transition-colors"
                    >
                        ← Back
                    </button>
                ) : (
                    <button
                        onClick={onCancel}
                        className="flex-1 py-3 rounded-lg bg-secondary text-foreground 
                            font-medium hover:bg-secondary/80 transition-colors"
                    >
                        Cancel
                    </button>
                )}
                <button
                    onClick={handleNext}
                    disabled={isGenerating}
                    className="flex-1 py-3 rounded-lg bg-primary text-primary-foreground 
                        font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                    {isGenerating
                        ? '⏳ Generating...'
                        : step === 3
                            ? '✨ Generate My Week'
                            : 'Next →'
                    }
                </button>
            </div>
        </div>
    )
}
