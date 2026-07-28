'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogIn, UserPlus, Eye, EyeOff } from 'lucide-react'

export default function LoginPage() {
    const [mode, setMode] = useState<'login' | 'signup'>('login')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [email, setEmail] = useState('')
    const [name, setName] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const [rememberMe, setRememberMe] = useState(false)
    const router = useRouter()

    const passwordRequirements = {
        length: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /[0-9]/.test(password),
        special: /[@$!%*?&]/.test(password),
    }
    const allRequirementsMet = Object.values(passwordRequirements).every(Boolean)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        if (!email || email.trim() === '') {
            setError('Email is required')
            setLoading(false)
            return
        }

        if (mode === 'signup') {
            if (!password) { setError('Password is required'); setLoading(false); return }
            if (!allRequirementsMet) { setError('Password must meet all requirements'); setLoading(false); return }
            if (password !== confirmPassword) { setError('Passwords do not match'); setLoading(false); return }
        }

        try {
            const isSignup = mode === 'signup'
            const res = await fetch('/api/auth/login', {
                method: isSignup ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    password, email: email.trim().toLowerCase(),
                    name: isSignup ? (name?.trim() || 'User') : undefined,
                    rememberMe: isSignup ? false : rememberMe,
                }),
            })
            const data = await res.json()
            if (res.ok && data.success) {
                router.push('/')
                router.refresh()
            } else {
                setError(data.message || 'Authentication failed')
            }
        } catch {
            setError('Something went wrong. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-dvh bg-background text-foreground transition-colors duration-300 flex flex-col items-center justify-center p-4">
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/10 rounded-full blur-3xl" />
                <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-secondary/10 rounded-full blur-3xl" />
            </div>

            <div className="w-full max-w-md relative z-10">
                <div className="bg-card border border-border rounded-2xl shadow-lg p-6 md:p-8 animate-fade-in">
                    {/* Header */}
                    <div className="text-center mb-6 md:mb-8">
                        <div className="inline-flex items-center justify-center w-12 h-12 bg-primary/20 border border-primary/30 rounded-xl mb-3">
                            <span className="text-xl">🎯</span>
                        </div>
                        <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-1">Kadence</h1>
                        <p className="text-xs md:text-sm text-muted-foreground">Your personal rhythm for productivity</p>
                    </div>

                    {/* Mode Tabs */}
                    <div className="flex gap-1 mb-6 md:mb-8 bg-muted/40 p-1 rounded-xl border border-border">
                        <button onClick={() => { setMode('login'); setError('') }}
                            className={`flex-1 py-2 md:py-2.5 rounded-lg font-semibold transition-all flex items-center justify-center gap-1.5 text-xs md:text-sm ${mode === 'login' ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:text-foreground'}`}>
                            <LogIn size={14} /> Sign In
                        </button>
                        <button onClick={() => { setMode('signup'); setError('') }}
                            className={`flex-1 py-2 md:py-2.5 rounded-lg font-semibold transition-all flex items-center justify-center gap-1.5 text-xs md:text-sm ${mode === 'signup' ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:text-foreground'}`}>
                            <UserPlus size={14} /> New User
                        </button>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-3 md:space-y-4">
                        {mode === 'signup' && (
                            <div>
                                <label className="block text-xs md:text-sm font-semibold text-foreground mb-1.5">Full Name</label>
                                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="John Doe"
                                    className="mobile-compact-input w-full bg-muted border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary" required={mode === 'signup'} />
                            </div>
                        )}

                        <div>
                            <label className="block text-xs md:text-sm font-semibold text-foreground mb-1.5">Email Address</label>
                            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
                                className="mobile-compact-input w-full bg-muted border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary" required />
                            <p className="text-[10px] text-muted-foreground mt-1">{mode === 'login' ? 'Enter your email to sign in' : 'Create a unique account'}</p>
                        </div>

                        <div>
                            <label className="block text-xs md:text-sm font-semibold text-foreground mb-1.5">{mode === 'login' ? 'Password' : 'Create Password'}</label>
                            <div className="relative">
                                <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••"
                                    className="mobile-compact-input w-full bg-muted border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary pr-10" minLength={8} required={mode === 'signup'} />
                                <button type="button" onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                            {mode === 'login' && (
                                <div className="flex items-center justify-between mt-1.5">
                                    <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                                        <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="w-3.5 h-3.5 rounded border-border" />
                                        Remember me
                                    </label>
                                    <button type="button" onClick={() => router.push('/forgot-password')} className="text-[11px] text-primary hover:underline">Forgot Password?</button>
                                </div>
                            )}
                        </div>

                        {mode === 'signup' && (
                            <div>
                                <label className="block text-xs md:text-sm font-semibold text-foreground mb-1.5">Confirm Password</label>
                                <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••"
                                    className="mobile-compact-input w-full bg-muted border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary" required />
                            </div>
                        )}

                        {mode === 'signup' && password && (
                            <div className="bg-muted/30 rounded-xl p-3 border border-border">
                                <p className="text-[10px] font-semibold text-foreground mb-1.5">Password must have:</p>
                                <div className="grid grid-cols-2 gap-1 text-[10px]">
                                    {[
                                        { key: 'length', label: '8+ characters' },
                                        { key: 'uppercase', label: 'Uppercase' },
                                        { key: 'lowercase', label: 'Lowercase' },
                                        { key: 'number', label: 'Number' },
                                        { key: 'special', label: 'Special char' },
                                    ].map(({ key, label }) => (
                                        <div key={key} className={`flex items-center gap-1 ${passwordRequirements[key as keyof typeof passwordRequirements] ? 'text-green-600' : 'text-muted-foreground'}`}>
                                            <span>{passwordRequirements[key as keyof typeof passwordRequirements] ? '✓' : '✗'}</span> {label}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {error && (
                            <div className="p-2.5 bg-destructive/10 border border-destructive/30 rounded-xl text-destructive text-xs text-center font-medium">{error}</div>
                        )}

                        <button type="submit" disabled={loading || (mode === 'signup' && (!password || !confirmPassword || !allRequirementsMet))}
                            className="w-full py-3 bg-primary hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground text-primary-foreground font-bold rounded-xl transition-all active:scale-95 disabled:cursor-not-allowed shadow-lg text-sm">
                            {loading ? 'Processing...' : mode === 'login' ? 'Sign In' : 'Create Account'}
                        </button>
                    </form>

                    <p className="text-[10px] text-muted-foreground text-center mt-5">Secure password-based authentication</p>
                </div>
            </div>
        </div>
    )
}
