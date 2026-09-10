'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Lock, Eye, EyeOff, ArrowLeft, CheckCircle, XCircle, Loader2, Shield } from 'lucide-react'

function ResetPasswordContent() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const token = searchParams.get('token')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)
    const [validatingToken, setValidatingToken] = useState(true)
    const [tokenValid, setTokenValid] = useState(false)
    const [passwordRequirements, setPasswordRequirements] = useState({ length: false, uppercase: false, lowercase: false, number: false, special: false })

    useEffect(() => {
        if (!token) { setValidatingToken(false); return }
        const validateToken = async () => {
            try {
                const res = await fetch('/api/auth/validate-reset-token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) })
                const data = await res.json()
                setTokenValid(data.valid === true)
            } catch { setTokenValid(false) } finally { setValidatingToken(false) }
        }
        validateToken()
    }, [token])

    useEffect(() => {
        setPasswordRequirements({ length: password.length >= 8, uppercase: /[A-Z]/.test(password), lowercase: /[a-z]/.test(password), number: /[0-9]/.test(password), special: /[@$!%*?&]/.test(password) })
    }, [password])

    const allRequirementsMet = Object.values(passwordRequirements).every(Boolean)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        if (!token) { setError('Invalid reset link'); return }
        if (!allRequirementsMet) { setError('Password does not meet all requirements'); return }
        if (password !== confirmPassword) { setError('Passwords do not match'); return }
        setLoading(true)
        try {
            const res = await fetch('/api/auth/forgot-password', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, password }) })
            const data = await res.json()
            if (res.ok && data.success) { setSuccess(true); setTimeout(() => router.push('/login'), 3000) } else { setError(data.message || 'Failed to reset password') }
        } catch { setError('Something went wrong. Please try again.') } finally { setLoading(false) }
    }

    if (validatingToken) {
        return (
            <div className="min-h-dvh bg-background flex items-center justify-center p-4">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">Validating reset link...</p>
                </div>
            </div>
        )
    }

    if (!token || !tokenValid) {
        return (
            <div className="min-h-dvh bg-background flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-hover p-6 md:p-8 animate-fade-in">
                    <div className="text-center">
                        <div className="inline-flex items-center justify-center w-14 h-14 bg-destructive/20 rounded-full mb-3">
                            <XCircle className="w-7 h-7 text-destructive" />
                        </div>
                        <h1 className="text-xl font-bold mb-2">{token ? 'Link Expired' : 'Invalid Link'}</h1>
                        <p className="text-sm text-muted-foreground mb-5">This password reset link is invalid or has expired.</p>
                        <button onClick={() => router.push('/login')} className="px-5 py-2 bg-primary text-primary-foreground rounded-xl font-semibold text-sm">Back to Login</button>
                    </div>
                </div>
            </div>
        )
    }

    if (success) {
        return (
            <div className="min-h-dvh bg-background flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-hover p-6 md:p-8 animate-fade-in">
                    <div className="text-center">
                        <div className="inline-flex items-center justify-center w-14 h-14 bg-verdigris/20 rounded-full mb-3">
                            <CheckCircle className="w-7 h-7 text-green-500" />
                        </div>
                        <h1 className="text-xl font-bold mb-2">Password Reset!</h1>
                        <p className="text-sm text-muted-foreground">Redirecting to login...</p>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-dvh bg-background flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-md relative z-10">
                <button onClick={() => router.push('/login')} className="flex items-center gap-1.5 text-foreground hover:text-foreground mb-4 transition-colors">
                    <ArrowLeft size={14} /> <span className="text-sm font-medium">Back to Login</span>
                </button>
                <div className="bg-card border border-border rounded-2xl shadow-hover p-6 md:p-8 animate-fade-in">
                    <div className="text-center mb-6">
                        <div className="inline-flex items-center justify-center w-12 h-12 bg-primary/20 border border-primary/30 rounded-xl mb-3">
                            <Lock className="w-5 h-5 text-primary" />
                        </div>
                        <h1 className="text-xl md:text-2xl font-bold text-foreground mb-1">Reset Password</h1>
                        <p className="text-sm text-muted-foreground">Create a new secure password</p>
                    </div>
                    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                        <div>
                            <label htmlFor="password" className="block text-sm font-semibold text-foreground mb-1.5">New Password</label>
                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Create a strong password"
                                    className={`w-full bg-muted border rounded-xl text-sm px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary pr-10 transition-colors ${
                                        error ? 'border-destructive focus:ring-destructive' : 'border-border'
                                    }`}
                                    aria-invalid={!!error}
                                    aria-describedby={error ? 'password-error' : 'password-hint'}
                                    disabled={loading}
                                    required
                                    autoComplete="new-password"
                                />
                                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                            {error && (
                                <p id="password-error" className="text-sm text-destructive mt-1.5" role="alert">{error}</p>
                            )}
                            {!error && (
                                <p id="password-hint" className="text-sm text-muted-foreground mt-1.5">Must be 8+ chars with upper, lower, number & special</p>
                            )}
                        </div>
                        <div>
                            <label htmlFor="confirmPassword" className="block text-sm font-semibold text-foreground mb-1.5">Confirm Password</label>
                            <input
                                id="confirmPassword"
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Confirm your password"
                                className={`w-full bg-muted border rounded-xl text-sm px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary transition-colors ${
                                    password && confirmPassword && password !== confirmPassword ? 'border-destructive focus:ring-destructive' : 'border-border'
                                }`}
                                aria-invalid={!!(password && confirmPassword && password !== confirmPassword)}
                                disabled={loading}
                                required
                                autoComplete="new-password"
                            />
                            {password && confirmPassword && password !== confirmPassword && (
                                <p className="text-sm text-destructive mt-1.5" role="alert">Passwords do not match</p>
                            )}
                        </div>
                        <div className="bg-muted/30 rounded-xl p-3 border border-border" role="region" aria-label="Password requirements">
                            <p className="text-sm font-semibold text-foreground mb-2">Password must have:</p>
                            <div className="grid grid-cols-2 gap-1.5 text-sm">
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
                        <button type="submit" disabled={loading || !allRequirementsMet || password !== confirmPassword}
                            className="w-full py-3 bg-primary hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground text-primary-foreground font-bold rounded-xl transition-[colors,transform] active:scale-95 disabled:cursor-not-allowed shadow-hover text-sm flex items-center justify-center gap-2">
                            {loading ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                                    <span>Resetting...</span>
                                </>
                            ) : 'Reset Password'}
                        </button>
                    </form>
                    <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mt-6 pt-4 border-t border-border">
                        <Shield size={14} aria-hidden="true" />
                        <span>Secure, encrypted process</span>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default function ResetPasswordPage() {
    return (
        <Suspense fallback={
            <div className="min-h-dvh bg-background flex items-center justify-center p-4">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">Loading...</p>
                </div>
            </div>
        }>
            <ResetPasswordContent />
        </Suspense>
    )
}