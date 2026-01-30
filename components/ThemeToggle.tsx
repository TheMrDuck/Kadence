'use client'

import { useTheme } from './ThemeProvider'

export default function ThemeToggle() {
    const { theme, toggleTheme } = useTheme()

    return (
        <button
            onClick={toggleTheme}
            className="fixed bottom-6 right-6 p-3 rounded-full bg-white dark:bg-white/10 backdrop-blur-lg border border-gray-200 dark:border-white/20 shadow-xl hover:scale-110 active:scale-95 transition-all z-50 group text-slate-800 dark:text-white"
            aria-label="Toggle Theme"
        >
            <div className="relative w-6 h-6">
                {/* Sun Icon (show when dark) */}
                <svg
                    className={`w-6 h-6 text-yellow-400 absolute inset-0 transition-all duration-300 transform ${theme === 'dark' ? 'opacity-100 rotate-0' : 'opacity-0 rotate-90'
                        }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                    />
                </svg>

                {/* Moon Icon (show when light) */}
                <svg
                    className={`w-6 h-6 text-slate-700 absolute inset-0 transition-all duration-300 transform ${theme === 'light' ? 'opacity-100 rotate-0' : 'opacity-0 -rotate-90'
                        }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
                    />
                </svg>
            </div>
            <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 px-2 py-1 bg-black/80 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </span>
        </button>
    )
}
