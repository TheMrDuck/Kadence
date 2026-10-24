'use client'

import { DrawablyButton, DrawablyCard, DrawablyCheckbox, DrawablyInput, DrawablyUnderline } from 'drawably/react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { LogIn, UserPlus, Eye, EyeOff, Loader2 } from 'lucide-react'
import KadenceLogo from '@/components/KadenceLogo'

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
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
    const router = useRouter()

    const passwordRequirements = {
        length: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /[0-9]/.test(password),
        special: /[@$!%*?&]/.test(password),
    }
    const allRequirementsMet = Object.values(passwordRequirements).every(Boolean)

    const validateField = (field: string, value: string) => {
        const newErrors = { ...fieldErrors }
        if (field === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            newErrors.email = 'Enter a valid email address'
        } else if (field === 'email') {
            delete newErrors.email
        }
        if (field === 'password' && mode === 'signup' && value && value.length < 8) {
            newErrors.password = 'Password must be at least 8 characters'
        } else if (field === 'password') {
            delete newErrors.password
        }
        if (field === 'confirmPassword' && mode === 'signup' && value && value !== password) {
            newErrors.confirmPassword = 'Passwords do not match'
        } else if (field === 'confirmPassword') {
            delete newErrors.confirmPassword
        }
        if (field === 'name' && mode === 'signup' && value && value.trim().length < 2) {
            newErrors.name = 'Name must be at least 2 characters'
        } else if (field === 'name') {
            delete newErrors.name
        }
        setFieldErrors(newErrors)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')
        setFieldErrors({})

        if (!email || email.trim() === '') {
            setFieldErrors({ email: 'Email is required' })
            setError('')
            setLoading(false)
            return
        }

        if (mode === 'signup') {
            if (!name || name.trim().length < 2) {
                setFieldErrors({ name: 'Name must be at least 2 characters' })
                setError('')
                setLoading(false)
                return
            }
            if (!password) {
                setFieldErrors({ password: 'Password is required' })
                setError('')
                setLoading(false)
                return
            }
            if (!allRequirementsMet) {
                setFieldErrors({ password: 'Password must meet all requirements' })
                setError('')
                setLoading(false)
                return
            }
            if (password !== confirmPassword) {
                setFieldErrors({ confirmPassword: 'Passwords do not match' })
                setError('')
                setLoading(false)
                return
            }
        }

        try {
            const isSignup = mode === 'signup'
            const res = await fetch('/api/auth/login', {
                method: isSignup ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    password,
                    email: email.trim().toLowerCase(),
                    name: isSignup ? (name?.trim() || 'User') : undefined,
                    rememberMe: isSignup ? false : rememberMe,
                }),
            })
            const data = await res.json()
            if (res.ok && data.success) {
                router.push('/')
                router.refresh()
            } else {
                const msg = data.message || 'Incorrect email or password'
                if (data.field) {
                    setFieldErrors({ [data.field]: msg })
                    setError('')
                } else {
                    setError(msg)
                    setFieldErrors({})
                }
                setPassword('')
                setConfirmPassword('')
            }
        } catch {
            setError('Something went wrong. Check your connection and try again.')
            setFieldErrors({})
            setPassword('')
            setConfirmPassword('')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="w-full max-w-md relative z-10 my-auto">
            <div className="journal-card paper-grain p-6 md:p-8 animate-fade-in">
                {/* Header */}
                <div className="text-center mb-6">
                    <div className="flex justify-center mb-3">
                        <KadenceLogo size={52} />
                    </div>
                    <h1 className="text-2xl md:text-3xl font-display font-medium text-foreground">
                        <DrawablyUnderline stroke="hsl(var(--gold))" roughness={1.2}>
                            Kadence
                        </DrawablyUnderline>
                    </h1>
                </div>

                {/* Mode Tabs */}
                <div className="flex gap-2 mb-6" role="tablist" aria-label="Authentication mode">
                    <DrawablyButton
                        key={`tab-signin-${mode}`}
                        type="button"
                        role="tab"
                        aria-selected={mode === 'login'}
                        variant={mode === 'login' ? 'solid' : 'outline'}
                        onClick={() => { setMode('login'); setError(''); setFieldErrors({}) }}
                        className="flex-1 py-2 px-3 text-xs md:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <span className="relative z-10 flex items-center justify-center gap-2">
                            <LogIn size={15} /> <span>Sign In</span>
                        </span>
                    </DrawablyButton>
                    <DrawablyButton
                        key={`tab-signup-${mode}`}
                        type="button"
                        role="tab"
                        aria-selected={mode === 'signup'}
                        variant={mode === 'signup' ? 'solid' : 'outline'}
                        onClick={() => { setMode('signup'); setError(''); setFieldErrors({}) }}
                        className="flex-1 py-2 px-3 text-xs md:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <span className="relative z-10 flex items-center justify-center gap-2">
                            <UserPlus size={15} /> <span>Get Started</span>
                        </span>
                    </DrawablyButton>
                </div>

                {/* Form */}
                {error && (
                    <DrawablyCard
                        id="form-error"
                        stroke="hsl(var(--destructive))"
                        roughness={1.2}
                        role="alert"
                        aria-live="assertive"
                        className="!p-3 bg-destructive/10 text-destructive text-sm text-center font-medium mb-4 block"
                    >
                        {error}
                    </DrawablyCard>
                )}

                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                    {mode === 'signup' && (
                        <div>
                            <label htmlFor="name" className="block text-sm font-semibold text-foreground mb-1.5">Full Name</label>
                            <DrawablyInput
                                id="name"
                                type="text"
                                value={name}
                                onChange={(e) => { setName(e.target.value); validateField('name', e.target.value) }}
                                onBlur={() => validateField('name', name)}
                                placeholder="Your name"
                                stroke={fieldErrors.name ? 'hsl(var(--destructive))' : undefined}
                                className="block w-full text-sm"
                                aria-invalid={!!fieldErrors.name}
                                aria-describedby={fieldErrors.name ? 'name-error' : undefined}
                                disabled={loading}
                                required={mode === 'signup'}
                            />
                            {fieldErrors.name && (
                                <p id="name-error" className="text-sm text-destructive mt-1.5" role="alert">{fieldErrors.name}</p>
                            )}
                        </div>
                    )}

                    <div>
                        <label htmlFor="email" className="block text-sm font-semibold text-foreground mb-1.5">Email Address</label>
                        <DrawablyInput
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => { setEmail(e.target.value); validateField('email', e.target.value) }}
                            onBlur={() => validateField('email', email)}
                            placeholder="you@example.com"
                            stroke={fieldErrors.email ? 'hsl(var(--destructive))' : undefined}
                            className="block w-full text-sm"
                            aria-invalid={!!fieldErrors.email}
                            aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                            disabled={loading}
                            required
                            autoComplete="email"
                        />
                        {fieldErrors.email && (
                            <p id="email-error" className="text-sm text-destructive mt-1.5" role="alert">{fieldErrors.email}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="password" className="block text-sm font-semibold text-foreground mb-1.5">{mode === 'login' ? 'Password' : 'Create Password'}</label>
                        <div className="relative">
                            <DrawablyInput
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => { setPassword(e.target.value); validateField('password', e.target.value) }}
                                onBlur={() => validateField('password', password)}
                                placeholder="••••••••"
                                stroke={fieldErrors.password ? 'hsl(var(--destructive))' : undefined}
                                className="block w-full text-sm [&_input]:pr-10"
                                aria-invalid={!!fieldErrors.password}
                                aria-describedby={fieldErrors.password ? 'password-error' : 'password-hint'}
                                disabled={loading}
                                minLength={8}
                                required={mode === 'signup'}
                                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground z-10 transition-colors cursor-pointer"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                        {fieldErrors.password && (
                            <p id="password-error" className="text-sm text-destructive mt-1.5" role="alert">{fieldErrors.password}</p>
                        )}
                        {!fieldErrors.password && mode === 'signup' && password && (
                            <p id="password-hint" className="text-sm text-muted-foreground mt-1.5">Must be 8+ characters with uppercase, lowercase, number & symbol</p>
                        )}
                    </div>

                    {mode === 'signup' && (
                        <div>
                            <label htmlFor="confirmPassword" className="block text-sm font-semibold text-foreground mb-1.5">Confirm Password</label>
                            <DrawablyInput
                                id="confirmPassword"
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => { setConfirmPassword(e.target.value); validateField('confirmPassword', e.target.value) }}
                                onBlur={() => validateField('confirmPassword', confirmPassword)}
                                placeholder="••••••••"
                                stroke={fieldErrors.confirmPassword ? 'hsl(var(--destructive))' : undefined}
                                className="block w-full text-sm"
                                aria-invalid={!!fieldErrors.confirmPassword}
                                aria-describedby={fieldErrors.confirmPassword ? 'confirm-error' : undefined}
                                disabled={loading}
                                required
                                autoComplete="new-password"
                            />
                            {fieldErrors.confirmPassword && (
                                <p id="confirm-error" className="text-sm text-destructive mt-1.5" role="alert">{fieldErrors.confirmPassword}</p>
                            )}
                        </div>
                    )}

                    {mode === 'signup' && password && (
                        <div className="bg-muted/30 rounded-xl p-3 border border-border" role="region" aria-label="Password requirements">
                            <p className="text-sm font-semibold text-foreground mb-2">Password must have:</p>
                            <div className="grid grid-cols-2 gap-1.5 text-sm" role="list">
                                {[
                                    { key: 'length', label: '8+ characters' },
                                    { key: 'uppercase', label: 'Uppercase letter' },
                                    { key: 'lowercase', label: 'Lowercase letter' },
                                    { key: 'number', label: 'Number' },
                                    { key: 'special', label: 'Special character' },
                                ].map(({ key, label }) => {
                                    const met = passwordRequirements[key as keyof typeof passwordRequirements]
                                    return (
                                        <div key={key} className="flex items-center gap-2" role="listitem">
                                            <span className={`flex-shrink-0 ${met ? 'text-green-600' : 'text-destructive'}`} aria-hidden="true">
                                                {met ? '✓' : '✗'}
                                            </span>
                                            <span className={met ? 'text-green-700 dark:text-green-400' : 'text-foreground'}>
                                                {label}
                                            </span>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    )}

                    {mode === 'login' && (
                        <div className="flex items-center justify-between w-full">
                            <label className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground cursor-pointer select-none transition-colors">
                                <DrawablyCheckbox
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                />
                                <span>Remember me</span>
                            </label>
                            <button
                                type="button"
                                onClick={() => router.push('/forgot-password')}
                                className="text-sm text-muted-foreground hover:text-foreground hover:underline transition-colors cursor-pointer"
                            >
                                Forgot Password?
                            </button>
                        </div>
                    )}

                    <DrawablyButton
                        key={loading ? 'loading' : 'idle'}
                        type="submit"
                        variant="solid"
                        state={loading ? 'loading' : 'idle'}
                        disabled={loading}
                        className="w-full py-3 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <span className="relative z-10 flex items-center justify-center gap-2">
                            {loading ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                                    <span>{mode === 'login' ? 'Signing in...' : 'Creating account...'}</span>
                                </>
                            ) : (
                                <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
                            )}
                        </span>
                    </DrawablyButton>
                </form>

                <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground mt-6 pt-4 border-t border-border">
                    <Link href="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
                    <Link href="/terms" className="hover:text-foreground transition-colors">Terms</Link>
                </div>
            </div>
        </div>
    )
}
