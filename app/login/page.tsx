'use client'



import { DrawablyButton, DrawablyCheckbox, DrawablyUnderline } from 'drawably/react'



import { useState } from 'react'

import { useRouter } from 'next/navigation'

import Link from 'next/link'

import { LogIn, UserPlus, Eye, EyeOff, Loader2, Target } from 'lucide-react'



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



        if (!email || email.trim() === '') {

            setError('Email is required')

            setFieldErrors({ email: 'Email is required' })

            setLoading(false)

            return

        }



        if (mode === 'signup') {

            if (!name || name.trim().length < 2) {

                setError('Name is required')

                setFieldErrors({ name: 'Name must be at least 2 characters' })

                setLoading(false)

                return

            }

            if (!password) {

                setError('Password is required')

                setFieldErrors({ password: 'Password is required' })

                setLoading(false)

                return

            }

            if (!allRequirementsMet) {

                setError('Password must meet all requirements')

                setFieldErrors({ password: 'Password must meet all requirements' })

                setLoading(false)

                return

            }

            if (password !== confirmPassword) {

                setError('Passwords do not match')

                setFieldErrors({ confirmPassword: 'Passwords do not match' })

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

                setError(msg)

                if (data.field) {

                    setFieldErrors({ [data.field]: msg })

                } else {

                    setFieldErrors({ password: msg })

                }

                setPassword('')

                setConfirmPassword('')

            }

        } catch {

            setError('Something went wrong. Check your connection and try again.')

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

                    <div className="text-center mb-6 md:mb-8">

                        <div className="inline-flex items-center justify-center w-12 h-12 bg-primary/20 border border-primary/30 rounded-xl mb-3">

                            <Target size={24} className="text-primary" />

                        </div>

                        <h1 className="text-2xl md:text-3xl font-display font-medium text-foreground mb-1">

                            <DrawablyUnderline stroke="hsl(var(--gold))" roughness={1.2}>

                                Kadence

                            </DrawablyUnderline>

                        </h1>

                        <p className="text-sm text-muted-foreground">Goals, focus, habits, and journal. Your personal productivity companion.</p>

                    </div>



                    {/* Mode Tabs */}

                    <div className="flex gap-2 mb-6 md:mb-8" role="tablist" aria-label="Authentication mode">

                        <DrawablyButton

                            type="button"

                            variant={mode === 'login' ? 'solid' : 'outline'}

                            onClick={() => { setMode('login'); setError(''); setFieldErrors({}) }}

                            className="flex-1 py-2 font-semibold text-xs md:text-sm flex items-center justify-center gap-1.5 cursor-pointer"

                            role="tab"

                            aria-selected={mode === 'login'}

                        >

                            <LogIn size={14} /> <span>Sign In</span>

                        </DrawablyButton>

                        <DrawablyButton

                            type="button"

                            variant={mode === 'signup' ? 'solid' : 'outline'}

                            onClick={() => { setMode('signup'); setError(''); setFieldErrors({}) }}

                            className="flex-1 py-2 font-semibold text-xs md:text-sm flex items-center justify-center gap-1.5 cursor-pointer"

                            role="tab"

                            aria-selected={mode === 'signup'}

                        >

                            <UserPlus size={14} /> <span>Get Started</span>

                        </DrawablyButton>

                    </div>



                    {/* Form */}

                    {error && (

                        <div

                            id="form-error"

                            className="p-3 bg-destructive/10 border border-destructive/30 rounded-xl text-destructive text-sm text-center font-medium mb-4"

                            role="alert"

                            aria-live="assertive"

                        >

                            {error}

                        </div>

                    )}



                    <form onSubmit={handleSubmit} className="space-y-4" noValidate>

                        {mode === 'signup' && (

                            <div>

                                <label htmlFor="name" className="block text-sm font-semibold text-foreground mb-1.5">Full Name</label>

                                <input

                                    id="name"

                                    type="text"

                                    value={name}

                                    onChange={(e) => { setName(e.target.value); validateField('name', e.target.value) }}

                                    onBlur={() => validateField('name', name)}

                                    placeholder="Your name"

                                    className={`field-input w-full text-sm px-3 py-2.5 ${

                                        fieldErrors.name ? 'border-destructive focus-visible:ring-2 focus-visible:ring-destructive' : ''

                                    }`}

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

                            <input

                                id="email"

                                type="email"

                                value={email}

                                onChange={(e) => { setEmail(e.target.value); validateField('email', e.target.value) }}

                                onBlur={() => validateField('email', email)}

                                placeholder="you@example.com"

                                className={`field-input w-full text-sm px-3 py-2.5 ${

                                    fieldErrors.email ? 'border-destructive focus-visible:ring-2 focus-visible:ring-destructive' : ''

                                }`}

                                aria-invalid={!!fieldErrors.email}

                                aria-describedby={fieldErrors.email ? 'email-error' : undefined}

                                disabled={loading}

                                required

                                autoComplete="email"

                            />

                            {fieldErrors.email && (

                                <p id="email-error" className="text-sm text-destructive mt-1.5" role="alert">{fieldErrors.email}</p>

                            )}

                            {!fieldErrors.email && (

                                <p className="text-sm text-muted-foreground mt-1.5">{mode === 'login' ? 'Enter your email to sign in' : 'Create your account'}</p>

                            )}

                        </div>



                        <div>

                            <label htmlFor="password" className="block text-sm font-semibold text-foreground mb-1.5">{mode === 'login' ? 'Password' : 'Create Password'}</label>

                            <div className="relative">

                                <input

                                    id="password"

                                    type={showPassword ? 'text' : 'password'}

                                    value={password}

                                    onChange={(e) => { setPassword(e.target.value); validateField('password', e.target.value) }}

                                    onBlur={() => validateField('password', password)}

                                    placeholder="••••••••"

                                    className={`field-input w-full text-sm px-3 py-2.5 pr-10 ${

                                        fieldErrors.password ? 'border-destructive focus-visible:ring-2 focus-visible:ring-destructive' : ''

                                    }`}

                                    aria-invalid={!!fieldErrors.password}

                                    aria-describedby={fieldErrors.password ? 'password-error' : 'password-hint'}

                                    disabled={loading}

                                    minLength={8}

                                    required={mode === 'signup'}

                                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}

                                />

                                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label={showPassword ? 'Hide password' : 'Show password'}>

                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}

                                </button>

                            </div>

                            {fieldErrors.password && (

                                <p id="password-error" className="text-sm text-destructive mt-1.5" role="alert">{fieldErrors.password}</p>

                            )}

                            {!fieldErrors.password && mode === 'signup' && password && (

                                <p id="password-hint" className="text-sm text-muted-foreground mt-1.5">Must be 8+ characters with uppercase, lowercase, number & symbol</p>

                            )}

                            {!fieldErrors.password && mode === 'login' && (

                                <p className="text-sm text-muted-foreground mt-1.5">Enter your password to sign in</p>

                            )}

                        </div>



                        {mode === 'signup' && (

                            <div>

                                <label htmlFor="confirmPassword" className="block text-sm font-semibold text-foreground mb-1.5">Confirm Password</label>

                                <input

                                    id="confirmPassword"

                                    type="password"

                                    value={confirmPassword}

                                    onChange={(e) => { setConfirmPassword(e.target.value); validateField('confirmPassword', e.target.value) }}

                                    onBlur={() => validateField('confirmPassword', confirmPassword)}

                                    placeholder="••••••••"

                                    className={`field-input w-full text-sm px-3 py-2.5 ${

                                        fieldErrors.confirmPassword ? 'border-destructive focus-visible:ring-2 focus-visible:ring-destructive' : ''

                                    }`}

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

                            <div className="flex items-center justify-between">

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
