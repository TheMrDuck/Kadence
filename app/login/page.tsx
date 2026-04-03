'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogIn, UserPlus, Zap } from 'lucide-react'

export default function LoginPage() {
    const [mode, setMode] = useState<'login' | 'signup'>('login')
    const [password, setPassword] = useState('')
    const [email, setEmail] = useState('')
    const [name, setName] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const router = useRouter()

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        // Email is always required
        if (!email || email.trim() === '') {
            setError('Email is required')
            setLoading(false)
            return
        }

        // Password required for new users
        if (mode === 'signup' && (!password || password.length < 6)) {
            setError('Password must be at least 6 characters')
            setLoading(false)
            return
        }

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    password,
                    email: email.trim().toLowerCase(),
                    name: mode === 'signup' ? (name?.trim() || 'User') : undefined,
                }),
            })

            const data = await res.json()

            if (res.ok && data.success) {
                router.push('/')
                router.refresh()
            } else {
                setError(data.message || 'Authentication failed')
            }
        } catch (err) {
            setError('Something went wrong. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-background text-foreground transition-colors duration-300 flex flex-col items-center justify-center p-4">
            {/* Background decorative gradient */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/10 rounded-full blur-3xl" />
                <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-secondary/10 rounded-full blur-3xl" />
            </div>

            <div className="w-full max-w-md relative z-10">
                <div className="bg-card border border-border rounded-2xl shadow-lg p-8 animate-fade-in">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-14 h-14 bg-primary/20 border border-primary/30 rounded-xl mb-4">
                            <span className="text-2xl">🎯</span>
                        </div>
                        <h1 className="text-3xl font-bold text-foreground mb-2">
                            Learning OS
                        </h1>
                        <p className="text-muted-foreground text-sm">
                            Track, Collaborate, Compete & Achieve
                        </p>
                    </div>

                    {/* Mode Tabs */}
                    <div className="flex gap-2 mb-8 bg-muted/30 p-1 rounded-lg border border-border">
                        <button
                            onClick={() => {
                                setMode('login')
                                setError('')
                            }}
                            className={`flex-1 py-2 rounded-md font-semibold transition-all flex items-center justify-center gap-2 text-sm ${
                                mode === 'login'
                                    ? 'bg-primary text-primary-foreground shadow-md'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <LogIn size={16} />
                            Sign In
                        </button>
                        <button
                            onClick={() => {
                                setMode('signup')
                                setError('')
                            }}
                            className={`flex-1 py-2 rounded-md font-semibold transition-all flex items-center justify-center gap-2 text-sm ${
                                mode === 'signup'
                                    ? 'bg-primary text-primary-foreground shadow-md'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <UserPlus size={16} />
                            New User
                        </button>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {mode === 'signup' && (
                            <div>
                                <label className="block text-sm font-semibold text-foreground mb-2">
                                    Full Name
                                </label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="John Doe"
                                    className="w-full px-4 py-3 bg-muted text-foreground placeholder-muted-foreground border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                                    required={mode === 'signup'}
                                />
                            </div>
                        )}

                        {/* Email - Always Required */}
                        <div>
                            <label className="block text-sm font-semibold text-foreground mb-2">
                                Email Address
                            </label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                className="w-full px-4 py-3 bg-muted text-foreground placeholder-muted-foreground border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                                required
                            />
                            <p className="text-xs text-muted-foreground mt-1.5">
                                {mode === 'login' ? 'Enter your email to sign in' : 'Create a unique account'}
                            </p>
                        </div>

                        {/* Password */}
                        <div>
                            <label className="block text-sm font-semibold text-foreground mb-2">
                                {mode === 'login' ? 'Password' : 'Create Password'}
                            </label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full px-4 py-3 bg-muted text-foreground placeholder-muted-foreground border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                                minLength={6}
                                autoFocus
                                required={mode === 'signup'}
                            />
                            <p className="text-xs text-muted-foreground mt-1.5">
                                {mode === 'login' 
                                    ? 'Enter your personal password' 
                                    : 'At least 6 characters'}
                            </p>
                        </div>

                        {error && (
                            <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-destructive text-sm text-center font-medium">
                                ⚠️ {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading || (mode === 'signup' && !password)}
                            className="w-full py-3 bg-primary hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground text-primary-foreground font-bold rounded-lg transition-all active:scale-95 disabled:cursor-not-allowed shadow-lg"
                        >
                            {loading
                                ? '⏳ Processing...'
                                : mode === 'login'
                                  ? '🔓 Sign In'
                                  : '✨ Create Account'}
                        </button>
                    </form>

                    {/* Info Section */}
                    <div className="mt-6 p-4 bg-secondary/30 border border-secondary/50 rounded-lg space-y-3">
                        <div className="flex items-center gap-2">
                            <Zap className="w-4 h-4 text-secondary" />
                            <h3 className="font-semibold text-foreground text-sm">What's Inside?</h3>
                        </div>
                        <ul className="text-xs text-muted-foreground space-y-2 ml-6">
                            <li className="flex items-center gap-2">
                                <span className="w-1 h-1 bg-primary/50 rounded-full" />
                                8-week graduation plan with 280+ tasks
                            </li>
                            <li className="flex items-center gap-2">
                                <span className="w-1 h-1 bg-primary/50 rounded-full" />
                                Collaborate with peers & compare solutions
                            </li>
                            <li className="flex items-center gap-2">
                                <span className="w-1 h-1 bg-primary/50 rounded-full" />
                                Compete for wins & build achievements
                            </li>
                            <li className="flex items-center gap-2">
                                <span className="w-1 h-1 bg-primary/50 rounded-full" />
                                Track progress with advanced analytics
                            </li>
                            <li className="flex items-center gap-2">
                                <span className="w-1 h-1 bg-primary/50 rounded-full" />
                                Gamification with streaks & rewards
                            </li>
                        </ul>
                    </div>

                    {/* Footer */}
                    <p className="text-xs text-muted-foreground text-center mt-6">
                        Secure password-based authentication
                    </p>
                </div>
            </div>
        </div>
    )
}