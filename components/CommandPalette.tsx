'use client'

import { useState, useEffect, useRef, useCallback, memo } from 'react'
import { useRouter } from 'next/navigation'
import { Search, ArrowRight, Target, CheckSquare, Flame, Calendar, BarChart3, Clock, Settings, Home, PenTool } from 'lucide-react'

interface SearchResult {
    id: string
    title: string
    subtitle?: string
    icon: React.ReactNode
    action: () => void
    category: string
}

const NAV_ITEMS = [
    { label: 'Home', href: '/', icon: <Home size={16} /> },
    { label: 'Week', href: '/week', icon: <Calendar size={16} /> },
    { label: 'Goals', href: '/goals', icon: <Target size={16} /> },
    { label: 'Focus', href: '/focus', icon: <Clock size={16} /> },
    { label: 'Journal', href: '/journal', icon: <PenTool size={16} /> },
    { label: 'Analytics', href: '/stats', icon: <BarChart3 size={16} /> },
    { label: 'Settings', href: '/settings', icon: <Settings size={16} /> },
]

// Global flag to track CommandPalette input focus
if (typeof window !== 'undefined') {
    (window as any).__commandPaletteInputFocused = false
}

const CommandPalette = memo(function CommandPalette() {
    const [isOpen, setIsOpen] = useState(false)
    const [query, setQuery] = useState('')
    const [results, setResults] = useState<SearchResult[]>([])
    const [selectedIndex, setSelectedIndex] = useState(0)
    const inputRef = useRef<HTMLInputElement>(null)
    const listRef = useRef<HTMLDivElement>(null)
    const router = useRouter()

    // Open/close on Alt+K (pure Alt+K without shift/capslock, plus Cmd/Ctrl+K)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const isK = e.key?.toLowerCase() === 'k' || e.code === 'KeyK'
            
            // Standard Alt+K (works cleanly without Shift or CapsLock)
            if (e.altKey && isK && !e.shiftKey) {
                e.preventDefault()
                setIsOpen(prev => {
                    const next = !prev
                    if (!next) {
                        ;(window as any).__commandPaletteInputFocused = false
                    }
                    return next
                })
            } else if ((e.ctrlKey || e.metaKey) && isK) {
                // Also standard Ctrl/Cmd+K
                e.preventDefault()
                setIsOpen(prev => {
                    const next = !prev
                    if (!next) {
                        ;(window as any).__commandPaletteInputFocused = false
                    }
                    return next
                })
            }

            if (e.key === 'Escape' && isOpen) {
                setIsOpen(false)
                ;(window as any).__commandPaletteInputFocused = false
            }
        }
        document.addEventListener('keydown', handleKeyDown)
        return () => {
            document.removeEventListener('keydown', handleKeyDown)
            ;(window as any).__commandPaletteInputFocused = false
        }
    }, [isOpen])

    // Capture-phase listener to stop Shift+? from reaching global shortcut handler
    useEffect(() => {
        if (!isOpen) return
        const handleKeyDownCapture = (e: KeyboardEvent) => {
            const isShiftQuestion = e.key === '?' || (e.key === '/' && e.shiftKey)
            if (isShiftQuestion) {
                e.stopPropagation()
            }
        }
        document.addEventListener('keydown', handleKeyDownCapture, true)
        return () => document.removeEventListener('keydown', handleKeyDownCapture, true)
    }, [isOpen])

    // Listen for openCommandPalette event from SideNav
    useEffect(() => {
        const handleOpen = () => setIsOpen(true)
        window.addEventListener('openCommandPalette', handleOpen)
        return () => window.removeEventListener('openCommandPalette', handleOpen)
    }, [])

    // Focus input when opened
    useEffect(() => {
        if (isOpen) {
            setQuery('')
            setResults([])
            setSelectedIndex(0)
            setTimeout(() => inputRef.current?.focus(), 50)
        }
    }, [isOpen])

    // Search function
    const performSearch = useCallback(async (searchQuery: string) => {
        const q = searchQuery.toLowerCase()
        const matches: SearchResult[] = []

        // Default actions when query is empty
        if (!q.trim()) {
            matches.push(
                {
                    id: 'action-todo',
                    title: 'Add Task',
                    subtitle: 'Create a new task',
                    icon: <CheckSquare size={16} />,
                    action: () => { setIsOpen(false); window.dispatchEvent(new CustomEvent('habitKeyboardAdd', { detail: { type: 'todo' } })) },
                    category: 'Quick Actions',
                },
                {
                    id: 'action-goal',
                    title: 'Add Goal',
                    subtitle: 'Create a new goal',
                    icon: <Target size={16} />,
                    action: () => { setIsOpen(false); router.push('/goals') },
                    category: 'Quick Actions',
                },
                {
                    id: 'action-focus',
                    title: 'Start Focus Session',
                    subtitle: 'Open the focus timer',
                    icon: <Clock size={16} />,
                    action: () => { setIsOpen(false); router.push('/focus') },
                    category: 'Quick Actions',
                },
                {
                    id: 'action-habit',
                    title: 'Add Habit',
                    subtitle: 'Track a new habit',
                    icon: <Flame size={16} />,
                    action: () => { setIsOpen(false); window.dispatchEvent(new CustomEvent('habitKeyboardAdd')) },
                    category: 'Quick Actions',
                }
            )
            setResults(matches)
            return
        }

        // Search navigation
        NAV_ITEMS.forEach(item => {
            if (item.label.toLowerCase().includes(q)) {
                matches.push({
                    id: `nav-${item.href}`,
                    title: item.label,
                    icon: item.icon,
                    action: () => { router.push(item.href); setIsOpen(false) },
                    category: 'Navigation',
                })
            }
        })

        // Fetch all data in parallel
        const [goalsRes, todosRes, habitsRes] = await Promise.all([
            fetch('/api/goals').catch(() => null),
            fetch('/api/todos').catch(() => null),
            fetch('/api/habits').catch(() => null),
        ])

        if (goalsRes?.ok) {
            const goals = await goalsRes.json()
            const goalList = Array.isArray(goals?.data) ? goals.data : Array.isArray(goals?.goals) ? goals.goals : Array.isArray(goals) ? goals : []
            goalList.forEach((goal: { id: string; name: string; type?: string }) => {
                if (goal.name?.toLowerCase().includes(q)) {
                    matches.push({
                        id: `goal-${goal.id}`,
                        title: goal.name,
                        subtitle: goal.type,
                        icon: <Target size={16} />,
                        action: () => { router.push('/goals'); setIsOpen(false) },
                        category: 'Goals',
                    })
                }
            })
        }

        if (todosRes?.ok) {
            const todos = await todosRes.json()
            const todoList = Array.isArray(todos?.data) ? todos.data : Array.isArray(todos?.todos) ? todos.todos : Array.isArray(todos) ? todos : []
            todoList.forEach((todo: { id: string; title: string; isCompleted?: boolean; completed?: boolean }) => {
                if (todo.title?.toLowerCase().includes(q)) {
                    matches.push({
                        id: `todo-${todo.id}`,
                        title: todo.title,
                        subtitle: (todo.isCompleted || todo.completed) ? 'Completed' : 'Active',
                        icon: <CheckSquare size={16} />,
                        action: () => { router.push('/'); setIsOpen(false) },
                        category: 'Tasks',
                    })
                }
            })
        }

        if (habitsRes?.ok) {
            const habits = await habitsRes.json()
            const habitList = Array.isArray(habits?.data) ? habits.data : Array.isArray(habits?.habits) ? habits.habits : Array.isArray(habits) ? habits : []
            habitList.forEach((habit: { id: string; title: string }) => {
                if (habit.title?.toLowerCase().includes(q)) {
                    matches.push({
                        id: `habit-${habit.id}`,
                        title: habit.title,
                        icon: <Flame size={16} />,
                        action: () => { router.push('/'); setIsOpen(false) },
                        category: 'Habits',
                    })
                }
            })
        }

        setResults(matches.slice(0, 8))
        setSelectedIndex(0)
    }, [router])

    // Debounced search
    useEffect(() => {
        const timer = setTimeout(() => performSearch(query), 200)
        return () => clearTimeout(timer)
    }, [query, performSearch])

    // Keyboard navigation in results
    const handleKeyDown = (e: React.KeyboardEvent) => {
        // Stop Shift+? from bubbling up to global shortcut handler when typing in search
        const isShiftQuestion = e.key === '?' || (e.key === '/' && e.shiftKey)
        if (isShiftQuestion) {
            e.nativeEvent.stopPropagation()
            return
        }
        if (e.key === 'ArrowDown') {
            e.preventDefault()
            setSelectedIndex(prev => Math.min(prev + 1, results.length - 1))
        } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setSelectedIndex(prev => Math.max(prev - 1, 0))
        } else if (e.key === 'Enter' && results[selectedIndex]) {
            e.preventDefault()
            results[selectedIndex].action()
        }
    }

    // Scroll selected item into view
    useEffect(() => {
        if (listRef.current) {
            const selected = listRef.current.children[selectedIndex] as HTMLElement
            if (selected) {
                selected.scrollIntoView({ block: 'nearest' })
            }
        }
    }, [selectedIndex])

    if (!isOpen) return null

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] bg-scrim/50 backdrop-blur-sm animate-fade-in"
            onClick={() => setIsOpen(false)}
            data-onboarding="command-palette"
        >
            <div
                className="bg-card border border-border/80 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-scale-in paper-grain relative"
                onClick={e => e.stopPropagation()}
            >
                {/* Washi tape header marker */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-16 h-2.5 bg-primary/25 rounded-b-xs border-b border-primary/40 pointer-events-none" />

                {/* Search Input */}
                <div className="flex items-center gap-3 px-4 py-3.5 border-b border-dashed border-border/60">
                    <Search size={18} className="text-primary/70 flex-shrink-0" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onFocus={() => { (window as any).__commandPaletteInputFocused = true }}
                        onBlur={() => { (window as any).__commandPaletteInputFocused = false }}
                        placeholder="Search goals, tasks, journal entries..."
                        className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/60 placeholder:italic font-body focus:outline-none"
                        aria-label="Search goals, tasks, and habits"
                        role="combobox"
                        aria-expanded={results.length > 0}
                        aria-controls="command-palette-results"
                    />
                    <kbd className="px-2 py-0.5 rounded border border-border/60 text-[10px] font-mono text-muted-foreground bg-secondary/40">
                        esc
                    </kbd>
                </div>

                {/* Results */}
                {results.length > 0 && (
                    <div ref={listRef} id="command-palette-results" role="listbox" aria-label="Search results" className="max-h-64 overflow-y-auto py-2">
                        {results.map((result, index) => (
                            <button
                                key={result.id}
                                onClick={result.action}
                                role="option"
                                aria-selected={index === selectedIndex}
                                className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                                    index === selectedIndex
                                        ? 'bg-primary/10 text-primary border-l-2 border-primary font-medium'
                                        : 'text-foreground hover:bg-secondary/40'
                                }`}
                            >
                                <span className="flex-shrink-0 text-muted-foreground">
                                    {result.icon}
                                </span>
                                <div className="flex-1 min-w-0">
                                    <div className="text-sm truncate">{result.title}</div>
                                    {result.subtitle && (
                                        <div className="text-xs text-muted-foreground/80 truncate font-body italic">{result.subtitle}</div>
                                    )}
                                </div>
                                <span className="text-[10px] text-muted-foreground/60 uppercase tracking-wider font-mono">
                                    {result.category}
                                </span>
                                <ArrowRight size={14} className="flex-shrink-0 opacity-40" />
                            </button>
                        ))}
                    </div>
                )}

                {/* Empty state */}
                {query && results.length === 0 && (
                    <div className="py-8 text-center text-sm text-muted-foreground font-body italic">
                        No entries found for &ldquo;{query}&rdquo;
                    </div>
                )}

                {/* Quick actions when empty */}
                {!query && (
                    <div className="py-3 px-4">
                        <div className="text-[10px] text-muted-foreground/60 uppercase tracking-wider font-mono mb-2">Notebook Quick Actions</div>
                        <div className="space-y-1">
                            {NAV_ITEMS.slice(0, 5).map(item => (
                                <button
                                    key={item.href}
                                    onClick={() => { router.push(item.href); setIsOpen(false) }}
                                    className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-foreground hover:bg-secondary/40 transition-colors cursor-pointer"
                                >
                                    <span className="text-muted-foreground">{item.icon}</span>
                                    <span>{item.label}</span>
                                    <ArrowRight size={14} className="ml-auto opacity-30" />
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Footer */}
                <div className="px-4 py-2.5 border-t border-dashed border-border/50 flex items-center gap-4 text-xs text-muted-foreground/60 font-body">
                    <span><kbd className="px-1.5 py-0.5 bg-secondary/50 border border-border/40 rounded font-mono text-[10px]">↑↓</kbd> navigate</span>
                    <span><kbd className="px-1.5 py-0.5 bg-secondary/50 border border-border/40 rounded font-mono text-[10px]">↵</kbd> select</span>
                    <span><kbd className="px-1.5 py-0.5 bg-secondary/50 border border-border/40 rounded font-mono text-[10px]">esc</kbd> close</span>
                </div>
            </div>
        </div>
    )
})

export default CommandPalette
