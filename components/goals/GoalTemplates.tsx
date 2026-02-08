'use client'

import { useState } from 'react'
import { toast } from 'sonner'

interface GoalTemplate {
    id: string
    name: string
    icon: string
    description: string
    category: string
    type: 'CORE' | 'SATELLITE'
    cognitiveLoad: 'LIGHT' | 'MEDIUM' | 'HEAVY'
    estimatedMinutes: number
    preferredDays: string[]
    subGoals?: { name: string; description?: string }[]
}

const TEMPLATES: GoalTemplate[] = [
    {
        id: 'language-learning',
        name: 'Language Learning',
        icon: '🌍',
        description: 'Daily language practice with multiple platforms',
        category: 'Education',
        type: 'SATELLITE',
        cognitiveLoad: 'MEDIUM',
        estimatedMinutes: 45,
        preferredDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        subGoals: [
            { name: 'App Practice', description: 'Duolingo, Busuu, etc.' },
            { name: 'Listening Practice', description: 'Podcasts, YouTube' },
            { name: 'Speaking Practice', description: 'Language exchange' },
        ],
    },
    {
        id: 'online-course',
        name: 'Online Course',
        icon: '🎓',
        description: 'Complete an online certification or course',
        category: 'Technical',
        type: 'CORE',
        cognitiveLoad: 'HEAVY',
        estimatedMinutes: 90,
        preferredDays: ['Monday', 'Wednesday', 'Saturday'],
        subGoals: [
            { name: 'Watch Lectures' },
            { name: 'Complete Assignments' },
            { name: 'Practice Projects' },
        ],
    },
    {
        id: 'reading',
        name: 'Reading Goal',
        icon: '📚',
        description: 'Daily reading habit for books or articles',
        category: 'Personal Development',
        type: 'SATELLITE',
        cognitiveLoad: 'LIGHT',
        estimatedMinutes: 30,
        preferredDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    },
    {
        id: 'fitness',
        name: 'Fitness Routine',
        icon: '💪',
        description: 'Regular workout or exercise plan',
        category: 'Health',
        type: 'SATELLITE',
        cognitiveLoad: 'MEDIUM',
        estimatedMinutes: 45,
        preferredDays: ['Monday', 'Wednesday', 'Friday'],
        subGoals: [
            { name: 'Strength Training' },
            { name: 'Cardio' },
            { name: 'Stretching' },
        ],
    },
    {
        id: 'coding-project',
        name: 'Side Project',
        icon: '💻',
        description: 'Work on a personal coding or creative project',
        category: 'Technical',
        type: 'CORE',
        cognitiveLoad: 'HEAVY',
        estimatedMinutes: 60,
        preferredDays: ['Tuesday', 'Thursday', 'Saturday'],
    },
    {
        id: 'meditation',
        name: 'Mindfulness',
        icon: '🧘',
        description: 'Daily meditation or mindfulness practice',
        category: 'Wellness',
        type: 'SATELLITE',
        cognitiveLoad: 'LIGHT',
        estimatedMinutes: 15,
        preferredDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    },
]

interface GoalTemplatesProps {
    onSelectTemplate: (template: GoalTemplate) => void
}

export default function GoalTemplates({ onSelectTemplate }: GoalTemplatesProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

    const categories = [...new Set(TEMPLATES.map(t => t.category))]
    const filteredTemplates = selectedCategory
        ? TEMPLATES.filter(t => t.category === selectedCategory)
        : TEMPLATES

    const handleSelect = (template: GoalTemplate) => {
        onSelectTemplate(template)
        setIsOpen(false)
        toast.success(`Template "${template.name}" selected!`, {
            description: 'Customize the details before saving',
        })
    }

    return (
        <>
            {/* Template Button */}
            <button
                onClick={() => setIsOpen(true)}
                className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground 
                    px-4 py-2 rounded-lg hover:from-primary/90 hover:to-primary/70 
                    transition-all font-medium text-sm flex items-center gap-2"
            >
                <span>✨</span>
                Use Template
            </button>

            {/* Template Modal */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    onClick={() => setIsOpen(false)}
                >
                    <div
                        className="bg-background border border-border rounded-2xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto shadow-xl"
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                                ✨ Goal Templates
                            </h2>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="text-muted-foreground hover:text-foreground text-xl"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Category Filter */}
                        <div className="flex flex-wrap gap-2 mb-6">
                            <button
                                onClick={() => setSelectedCategory(null)}
                                className={`px-3 py-1 rounded-lg text-sm transition-colors
                                    ${!selectedCategory
                                        ? 'bg-primary text-primary-foreground'
                                        : 'bg-secondary text-foreground hover:bg-secondary/80'
                                    }`}
                            >
                                All
                            </button>
                            {categories.map(cat => (
                                <button
                                    key={cat}
                                    onClick={() => setSelectedCategory(cat)}
                                    className={`px-3 py-1 rounded-lg text-sm transition-colors
                                        ${selectedCategory === cat
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-secondary text-foreground hover:bg-secondary/80'
                                        }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>

                        {/* Templates Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {filteredTemplates.map(template => (
                                <div
                                    key={template.id}
                                    className="bg-secondary/30 rounded-xl p-4 border border-border/50 
                                        hover:border-primary/50 hover:bg-secondary/50 transition-all cursor-pointer"
                                    onClick={() => handleSelect(template)}
                                >
                                    <div className="flex items-start gap-3">
                                        <span className="text-3xl">{template.icon}</span>
                                        <div className="flex-1">
                                            <h3 className="font-semibold text-foreground">
                                                {template.name}
                                            </h3>
                                            <p className="text-muted-foreground text-sm mt-1">
                                                {template.description}
                                            </p>

                                            <div className="flex flex-wrap gap-2 mt-3">
                                                <span className={`text-xs px-2 py-0.5 rounded-full 
                                                    ${template.type === 'CORE'
                                                        ? 'bg-primary/20 text-primary'
                                                        : 'bg-secondary text-muted-foreground'
                                                    }`}
                                                >
                                                    {template.type}
                                                </span>
                                                <span className={`text-xs px-2 py-0.5 rounded-full 
                                                    ${template.cognitiveLoad === 'HEAVY'
                                                        ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                                                        : template.cognitiveLoad === 'MEDIUM'
                                                            ? 'bg-blue-500/20 text-blue-600 dark:text-blue-400'
                                                            : 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                                                    }`}
                                                >
                                                    {template.cognitiveLoad}
                                                </span>
                                                <span className="text-xs text-muted-foreground">
                                                    {template.estimatedMinutes}m/session
                                                </span>
                                            </div>

                                            {template.subGoals && (
                                                <div className="mt-3 text-xs text-muted-foreground">
                                                    Includes: {template.subGoals.map(s => s.name).join(', ')}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}

export type { GoalTemplate }
