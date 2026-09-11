'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
    Droplets, Flower2, PenLine, Target, Timer, Languages,
    BookOpen, Dumbbell, Footprints, Moon, Smartphone, BarChart3,
    CookingPot, Phone, Search, Calendar, CalendarClock, Clock, type LucideIcon
} from 'lucide-react'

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

const ICON_MAP: Record<string, LucideIcon> = {
    Droplets, Flower2, PenLine, Target, Timer, Languages,
    BookOpen, Dumbbell, Footprints, Moon, Smartphone, BarChart3,
    CookingPot, Phone, Search, Calendar, CalendarClock, Clock,
}

const HABIT_TEMPLATES: HabitTemplate[] = [
    // Morning Routine
    {
        id: 'morning-water',
        name: 'Morning Water',
        description: 'Drink a glass of water first thing in the morning',
        category: 'Health',
        icon: 'Droplets',
        frequency: 'daily',
        suggestedTime: '6:00 AM',
    },
    {
        id: 'morning-stretch',
        name: 'Morning Stretch',
        description: '5-10 minutes of stretching to wake up your body',
        category: 'Health',
        icon: 'Flower2',
        frequency: 'daily',
        suggestedTime: '6:30 AM',
    },
    {
        id: 'morning-meditation',
        name: 'Morning Meditation',
        description: '10 minutes of mindfulness meditation',
        category: 'Wellness',
        icon: 'Flower2',
        frequency: 'daily',
        suggestedTime: '7:00 AM',
    },
    {
        id: 'morning-journal',
        name: 'Morning Journal',
        description: 'Write 3 things you\'re grateful for',
        category: 'Wellness',
        icon: 'PenLine',
        frequency: 'daily',
        suggestedTime: '7:30 AM',
    },

    // Study/Work Routine
    {
        id: 'deep-work',
        name: 'Deep Work Session',
        description: '2-hour focused work session with no distractions',
        category: 'Learning',
        icon: 'Target',
        frequency: 'daily',
        suggestedTime: '9:00 AM',
    },
    {
        id: 'pomodoro',
        name: 'Pomodoro Practice',
        description: '4 pomodoro sessions (25 min work, 5 min break)',
        category: 'Learning',
        icon: 'Timer',
        frequency: 'daily',
        suggestedTime: '10:00 AM',
    },
    {
        id: 'language-study',
        name: 'Language Study',
        description: 'Practice vocabulary, grammar, or conversation',
        category: 'Learning',
        icon: 'Languages',
        frequency: 'daily',
        suggestedTime: '8:00 PM',
    },
    {
        id: 'reading',
        name: 'Daily Reading',
        description: 'Read for at least 30 minutes',
        category: 'Learning',
        icon: 'BookOpen',
        frequency: 'daily',
        suggestedTime: '9:00 PM',
    },

    // Health & Fitness
    {
        id: 'exercise',
        name: 'Exercise',
        description: '30 minutes of physical activity',
        category: 'Health',
        icon: 'Dumbbell',
        frequency: 'daily',
        suggestedTime: '5:00 PM',
    },
    {
        id: 'walk',
        name: 'Daily Walk',
        description: 'Take a 20-minute walk outside',
        category: 'Health',
        icon: 'Footprints',
        frequency: 'daily',
        suggestedTime: '12:00 PM',
    },
    {
        id: 'sleep-early',
        name: 'Early to Bed',
        description: 'Be in bed by 10:30 PM for 8 hours of sleep',
        category: 'Health',
        icon: 'Moon',
        frequency: 'daily',
        suggestedTime: '10:30 PM',
    },
    {
        id: 'no-phone',
        name: 'Phone-Free Hour',
        description: 'No phone use for 1 hour before bed',
        category: 'Health',
        icon: 'Smartphone',
        frequency: 'daily',
        suggestedTime: '9:30 PM',
    },

    // Weekly Habits
    {
        id: 'weekend-review',
        name: 'Weekly Review',
        description: 'Review your week and plan for the next week',
        category: 'Productivity',
        icon: 'BarChart3',
        frequency: 'weekly',
        days: ['Sunday'],
    },
    {
        id: 'meal-prep',
        name: 'Meal Prep',
        description: 'Prepare meals for the week ahead',
        category: 'Health',
        icon: 'CookingPot',
        frequency: 'weekly',
        days: ['Sunday'],
    },
    {
        id: 'social-call',
        name: 'Call a Friend',
        description: 'Have a meaningful conversation with a friend or family',
        category: 'Social',
        icon: 'Phone',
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
                    aria-label="Search habits"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 journal-input text-sm"
                />
                <span className="absolute left-3 bottom-2 text-muted-foreground">
                    <Search size={14} />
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
            <div className="grid gap-4 sm:grid-cols-2">
                {filteredTemplates.map(template => (
                    <div
                        key={template.id}
                        className="bg-card journal-card-sketch journal-paper-shadow p-4 transition-colors group paper-grain relative overflow-hidden"
                    >
                        <div className="flex items-start gap-3 mb-2">
                            <span className="text-2xl">{(() => { const Icon = ICON_MAP[template.icon]; return Icon ? <Icon size={24} /> : null; })()}</span>
                            <div className="flex-1 min-w-0">
                                <h4 className="font-semibold text-sm">{template.name}</h4>
                                <p className="text-xs text-muted-foreground line-clamp-2">
                                    {template.description}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center gap-2">
                                <span className="text-[10px] md:text-sm px-2 py-0.5 bg-secondary rounded-full text-muted-foreground flex items-center gap-1">
                                    {template.frequency === 'daily' ? <><Calendar size={14} /> Daily</> : <><CalendarClock size={14} /> Weekly</>}
                                </span>
                                {template.suggestedTime && (
                                    <span className="text-[10px] md:text-sm text-muted-foreground flex items-center gap-1">
                                        <Clock size={14} /> {template.suggestedTime}
                                    </span>
                                )}
                            </div>
                            <button
                                onClick={() => handleCreateHabit(template)}
                                className="px-3 py-1.5 bg-primary/10 text-primary text-xs font-medium rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-primary/20 sketchy btn-press"
                            >
                                + Add
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {filteredTemplates.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                    <span className="text-4xl mb-2 block flex justify-center"><Search size={48} /></span>
                    <p className="text-sm">No templates found</p>
                </div>
            )}
        </div>
    )
}

export { HABIT_TEMPLATES }
