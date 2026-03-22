'use client'

import { useState, useEffect } from 'react'

interface Quote {
    text: string
    author: string
    category: 'motivation' | 'persistence' | 'learning' | 'success' | 'focus'
}

const QUOTES: Quote[] = [
    { text: "The secret of getting ahead is getting started.", author: "Mark Twain", category: 'motivation' },
    { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill", category: 'persistence' },
    { text: "Learning never exhausts the mind.", author: "Leonardo da Vinci", category: 'learning' },
    { text: "The only way to do great work is to love what you do.", author: "Steve Jobs", category: 'success' },
    { text: "Focus on being productive instead of busy.", author: "Tim Ferriss", category: 'focus' },
    { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson", category: 'persistence' },
    { text: "The future belongs to those who believe in the beauty of their dreams.", author: "Eleanor Roosevelt", category: 'motivation' },
    { text: "Education is the passport to the future, for tomorrow belongs to those who prepare for it today.", author: "Malcolm X", category: 'learning' },
    { text: "The only limit to our realization of tomorrow will be our doubts of today.", author: "Franklin D. Roosevelt", category: 'motivation' },
    { text: "It's not that I'm so smart, it's just that I stay with problems longer.", author: "Albert Einstein", category: 'persistence' },
    { text: "The journey of a thousand miles begins with one step.", author: "Lao Tzu", category: 'motivation' },
    { text: "Live as if you were to die tomorrow. Learn as if you were to live forever.", author: "Mahatma Gandhi", category: 'learning' },
    { text: "What you get by achieving your goals is not as important as what you become.", author: "Zig Ziglar", category: 'success' },
    { text: "Deep work is the ability to focus without distraction on a cognitively demanding task.", author: "Cal Newport", category: 'focus' },
    { text: "The best time to plant a tree was 20 years ago. The second best time is now.", author: "Chinese Proverb", category: 'motivation' },
    { text: "Strive for progress, not perfection.", author: "Unknown", category: 'persistence' },
    { text: "An investment in knowledge pays the best interest.", author: "Benjamin Franklin", category: 'learning' },
    { text: "Your limitation—it's only your imagination.", author: "Unknown", category: 'motivation' },
    { text: "Small steps every day lead to big results.", author: "Unknown", category: 'persistence' },
    { text: "The mind is not a vessel to be filled, but a fire to be kindled.", author: "Plutarch", category: 'learning' },
    { text: "Winners make a habit of manufacturing their own positive expectations.", author: "Brian Tracy", category: 'success' },
    { text: "Concentrate all your thoughts upon the work at hand.", author: "Alexander Graham Bell", category: 'focus' },
    { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt", category: 'motivation' },
    { text: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius", category: 'persistence' },
    { text: "The capacity to learn is a gift; the ability to learn is a skill; the willingness to learn is a choice.", author: "Brian Herbert", category: 'learning' },
    { text: "Quality is not an act, it is a habit.", author: "Aristotle", category: 'success' },
    { text: "Starve your distractions, feed your focus.", author: "Unknown", category: 'focus' },
    { text: "You don't have to be great to start, but you have to start to be great.", author: "Zig Ziglar", category: 'motivation' },
    { text: "The harder you work for something, the greater you'll feel when you achieve it.", author: "Unknown", category: 'persistence' },
    { text: "Knowledge is power.", author: "Francis Bacon", category: 'learning' },
]

const CATEGORY_ICONS: Record<Quote['category'], string> = {
    motivation: '💪',
    persistence: '🔥',
    learning: '📚',
    success: '🏆',
    focus: '🎯',
}

const CATEGORY_COLORS: Record<Quote['category'], string> = {
    motivation: 'from-blue-500/20 to-purple-500/20 border-blue-400/30',
    persistence: 'from-orange-500/20 to-red-500/20 border-orange-400/30',
    learning: 'from-green-500/20 to-teal-500/20 border-green-400/30',
    success: 'from-yellow-500/20 to-amber-500/20 border-yellow-400/30',
    focus: 'from-indigo-500/20 to-violet-500/20 border-indigo-400/30',
}

function getDailyQuote(): Quote {
    const today = new Date()
    const dayOfYear = Math.floor((today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000)
    const index = dayOfYear % QUOTES.length
    return QUOTES[index]
}

interface MotivationalQuoteProps {
    className?: string
}

export default function MotivationalQuote({ className = '' }: MotivationalQuoteProps) {
    const [quote, setQuote] = useState<Quote | null>(null)
    const [showFull, setShowFull] = useState(false)
    const [isVisible, setIsVisible] = useState(false)

    useEffect(() => {
        setQuote(getDailyQuote())
        setIsVisible(true)
    }, [])

    if (!quote) return null

    return (
        <div
            className={`relative overflow-hidden rounded-2xl p-5 border bg-gradient-to-br ${CATEGORY_COLORS[quote.category]} 
                transition-all duration-500 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'} ${className}`}
        >
            <div className="absolute top-3 right-3 text-4xl opacity-20">{CATEGORY_ICONS[quote.category]}</div>
            
            <button
                onClick={() => setShowFull(!showFull)}
                className="w-full text-left"
            >
                <div className="flex items-start gap-3">
                    <span className="text-2xl mt-1">{CATEGORY_ICONS[quote.category]}</span>
                    <div className="flex-1">
                        <p className={`text-foreground leading-relaxed ${showFull ? '' : 'line-clamp-2'}`}>
                            &ldquo;{quote.text}&rdquo;
                        </p>
                        <p className="text-muted-foreground text-sm mt-2">
                            — {quote.author}
                        </p>
                    </div>
                </div>
            </button>
            
            <div className="mt-3 flex items-center justify-between">
                <span className="text-xs text-muted-foreground capitalize bg-secondary/50 px-2 py-1 rounded-full">
                    {quote.category}
                </span>
                <span className="text-xs text-muted-foreground">
                    {showFull ? 'Click to collapse' : 'Click to read more'}
                </span>
            </div>
        </div>
    )
}

export function getQuoteOfTheDay(): Quote {
    return getDailyQuote()
}
