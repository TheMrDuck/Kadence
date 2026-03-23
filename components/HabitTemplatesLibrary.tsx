'use client'

import { useState } from 'react'
import { toast } from 'sonner'

interface HabitTemplate {
    id: string
    name: string
    description: string
    category: string
    icon: string
    frequency: 'daily' | 'weekly'
    days?: string[]
    suggestedTime?: string
}

const HABIT_TEMPLATES: HabitTemplate[] = [
    // Morning Routine
    {
        id: 'morning-water',
        name: 'Morning Water',
        description: 'Drink a glass of water first thing in the morning',
        category: 'Health',
        icon: '💧',
        frequency: 'daily',
        suggestedTime: '6:00 AM',
    },
    {
        id: 'morning-stretch',
        name: 'Morning Stretch',
        description: '5-10 minutes of stretching to wake up your body',
        category: 'Health',
        icon: '🧘',
        frequency: 'daily',
        suggestedTime: '6:30 AM',
    },
    {
        id: 'morning-meditation',
        name: 'Morning Meditation',
        description: '10 minutes of mindfulness meditation',
        category: 'Wellness',
        icon: '🧘‍♂️',
        frequency: 'daily',
        suggestedTime: '7:00 AM',
    },
    {
        id: 'morning-journal',
        name: 'Morning Journal',
        description: 'Write 3 things you\'re grateful for',
        category: 'Wellness',
        icon: '📝',
        frequency: 'daily',
        suggestedTime: '7:30 AM',
    },

    // Study/Work Routine
    {
        id: 'deep-work',
        name: 'Deep Work Session',
        description: '2-hour focused work session with no distractions',
        category: 'Learning',
        icon: '🎯',
        frequency: 'daily',
        suggestedTime: '9:00 AM',
    },
    {
        id: 'pomodoro',
        name: 'Pomodoro Practice',
        description: '4 pomodoro sessions (25 min work, 5 min break)',
        category: 'Learning',
        icon: '🍅',
        frequency: 'daily',
        suggestedTime: '10:00 AM',
    },
    {
        id: 'language-study',
        name: 'Language Study',
        description: 'Practice vocabulary, grammar, or conversation',
        category: 'Learning',
        icon: '🗣️',
        frequency: 'daily',
        suggestedTime: '8:00 PM',
    },
    {
        id: 'reading',
        name: 'Daily Reading',
        description: 'Read for at least 30 minutes',
        category: 'Learning',
        icon: '📚',
        frequency: 'daily',
        suggestedTime: '9:00 PM',
    },

    // Health & Fitness
    {
        id: 'exercise',
        name: 'Exercise',
        description: '30 minutes of physical activity',
        category: 'Health',
        icon: '🏃',
        frequency: 'daily',
        suggestedTime: '5:00 PM',
    },
    {
        id: 'walk',
        name: 'Daily Walk',
        description: 'Take a 20-minute walk outside',
        category: 'Health',
        icon: '🚶',
        frequency: 'daily',
        suggestedTime: '12:00 PM',
    },
    {
        id: 'sleep-early',
        name: 'Early to Bed',
        description: 'Be in bed by 10:30 PM for 8 hours of sleep',
        category: 'Health',
        icon: '😴',
        frequency: 'daily',
        suggestedTime: '10:30 PM',
    },
    {
        id: 'no-phone',
        name: 'Phone-Free Hour',
        description: 'No phone use for 1 hour before bed',
        category: 'Health',
        icon: '📵',
        frequency: 'daily',
        suggestedTime: '9:30 PM',
    },

    // Weekly Habits
    {
        id: 'weekend-review',
        name: 'Weekly Review',
        description: 'Review your week and plan for the next week',
        category: 'Productivity',
        icon: '📊',
        frequency: 'weekly',
        days: ['Sunday'],
    },
    {
        id: 'meal-prep',
        name: 'Meal Prep',
        description: 'Prepare meals for the week ahead',
        category: 'Health',
        icon: '🍳',
        frequency: 'weekly',
        days: ['Sunday'],
    },
    {
        id: 'social-call',
        name: 'Call a Friend',
        description: 'Have a meaningful conversation with a friend or family',
        category: 'Social',
        icon: '📞',
        frequency: 'weekly',
        days: ['Saturday'],
    },
]

interface HabitTemplatesLibraryProps {
    onTemplateSelect?: (template: HabitTemplate) => void
}

export default function HabitTemplatesLibrary({ onTemplateSelect }: HabitTemplatesLibraryProps) {
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
    const [searchQuery, setSearchQuery] = useState('')

    const categories = Array.from(new Set(HABIT_TEMPLATES.map(t => t.category)))

    const filteredTemplates = HABIT_TEMPLATES.filter(template => {
        const matchesCategory = !selectedCategory || template.category === selectedCategory
        const matchesSearch = !searchQuery ||
            template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            template.description.toLowerCase().includes(searchQuery.toLowerCase())
        return matchesCategory && matchesSearch
    })

    const handleCreateHabit = async (template: HabitTemplate) => {
        try {
            const response = await fetch('/api/habits', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: template.name,
                    description: template.description,
                    category: template.category,
                }),
            })

            const data = await response.json()

            if (data.success) {
                toast.success(`Habit "${template.name}" created!`, {
                    description: template.description,
                })
                onTemplateSelect?.(template)
            } else {
                toast.error('Failed to create habit')
            }
        } catch (error) {
            console.error('Error creating habit:', error)
            toast.error('Failed to create habit')
        }
    }

    return (
        <div className="space-y-4">
            {/* Search */}
            <div className="relative">
                <input
                    type="text"
                    placeholder="Search templates..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-4 py-2 pl-10 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    🔍
                </span>
            </div>

            {/* Category Filters */}
            <div className="flex flex-wrap gap-2">
                <button
                    onClick={() => setSelectedCategory(null)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                        !selectedCategory
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-secondary text-muted-foreground hover:text-foreground'
                    }`}
                >
                    All
                </button>
                {categories.map(category => (
                    <button
                        key={category}
                        onClick={() => setSelectedCategory(category)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                            selectedCategory === category
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-secondary text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        {category}
                    </button>
                ))}
            </div>

            {/* Templates Grid */}
            <div className="grid gap-3 sm:grid-cols-2">
                {filteredTemplates.map(template => (
                    <div
                        key={template.id}
                        className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 transition-colors group"
                    >
                        <div className="flex items-start gap-3 mb-2">
                            <span className="text-2xl">{template.icon}</span>
                            <div className="flex-1 min-w-0">
                                <h4 className="font-semibold text-sm">{template.name}</h4>
                                <p className="text-xs text-muted-foreground line-clamp-2">
                                    {template.description}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center gap-2">
                                <span className="text-[10px] px-2 py-0.5 bg-secondary rounded-full text-muted-foreground">
                                    {template.frequency === 'daily' ? '📅 Daily' : '📆 Weekly'}
                                </span>
                                {template.suggestedTime && (
                                    <span className="text-[10px] text-muted-foreground">
                                        🕐 {template.suggestedTime}
                                    </span>
                                )}
                            </div>
                            <button
                                onClick={() => handleCreateHabit(template)}
                                className="px-3 py-1.5 bg-primary/10 text-primary text-xs font-medium rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-primary/20"
                            >
                                + Add
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {filteredTemplates.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                    <span className="text-4xl mb-2 block">🔍</span>
                    <p className="text-sm">No templates found</p>
                </div>
            )}
        </div>
    )
}

export { HABIT_TEMPLATES }
