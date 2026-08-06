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
    { text: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius", category: 'persistence' },
    { text: "The mind is not a vessel to be filled, but a fire to be kindled.", author: "Plutarch", category: 'learning' },
    { text: "Quality is not an act, it is a habit.", author: "Aristotle", category: 'success' },
    { text: "Starve your distractions, feed your focus.", author: "Unknown", category: 'focus' },
    { text: "You don't have to be great to start, but you have to start to be great.", author: "Zig Ziglar", category: 'motivation' },
    { text: "Knowledge is power.", author: "Francis Bacon", category: 'learning' },
    { text: "Strive for progress, not perfection.", author: "Unknown", category: 'persistence' },
    { text: "The journey of a thousand miles begins with one step.", author: "Lao Tzu", category: 'motivation' },
]

function getDailyQuote(): Quote {
    const today = new Date()
    const dayOfYear = Math.floor((today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000)
    return QUOTES[dayOfYear % QUOTES.length]
}

export default function MotivationalQuote() {
    const [quote, setQuote] = useState<Quote | null>(null)

    useEffect(() => {
        setQuote(getDailyQuote())
    }, [])

    if (!quote) return null

    return (
        <blockquote className="py-1">
            <p className="font-display text-sm text-foreground/80 italic leading-relaxed">
                &ldquo;{quote.text}&rdquo;
            </p>
            <footer className="text-xs text-muted-foreground mt-1.5">
                — {quote.author}
            </footer>
        </blockquote>
    )
}
