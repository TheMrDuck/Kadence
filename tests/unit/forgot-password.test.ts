import { describe, it, expect } from 'vitest'
import { createHash } from 'crypto'
import { PASSWORD_REGEX, PASSWORD_ERROR, resetPasswordSchema, forgotPasswordSchema } from '../../lib/validations/auth'

describe('Password Validation', () => {
    it('should accept a valid password', () => {
        expect(PASSWORD_REGEX.test('MyP@ssw0rd')).toBe(true)
        expect(PASSWORD_REGEX.test('Strong1!Pass')).toBe(true)
        expect(PASSWORD_REGEX.test('Test123@abc')).toBe(true)
    })

    it('should reject passwords without uppercase', () => {
        expect(PASSWORD_REGEX.test('mypass@1word')).toBe(false)
    })

    it('should reject passwords without lowercase', () => {
        expect(PASSWORD_REGEX.test('MYPASS@1WORD')).toBe(false)
    })

    it('should reject passwords without number', () => {
        expect(PASSWORD_REGEX.test('MyPass@word')).toBe(false)
    })

    it('should reject passwords without special character', () => {
        expect(PASSWORD_REGEX.test('MyPass1word')).toBe(false)
    })

    it('should reject passwords shorter than 8 characters', () => {
        expect(PASSWORD_REGEX.test('My@1abc')).toBe(false)
    })

    it('should have a clear error message', () => {
        expect(PASSWORD_ERROR).toContain('8 characters')
        expect(PASSWORD_ERROR).toContain('uppercase')
        expect(PASSWORD_ERROR).toContain('lowercase')
        expect(PASSWORD_ERROR).toContain('number')
        expect(PASSWORD_ERROR).toContain('special character')
    })
})

describe('Token Hashing', () => {
    it('should produce consistent hash for same input', () => {
        const token = 'abc123def456'
        const hash1 = createHash('sha256').update(token).digest('hex')
        const hash2 = createHash('sha256').update(token).digest('hex')
        expect(hash1).toBe(hash2)
    })

    it('should produce different hashes for different inputs', () => {
        const hash1 = createHash('sha256').update('token1').digest('hex')
        const hash2 = createHash('sha256').update('token2').digest('hex')
        expect(hash1).not.toBe(hash2)
    })

    it('should produce a 64-character hex string', () => {
        const hash = createHash('sha256').update('test-token').digest('hex')
        expect(hash).toHaveLength(64)
        expect(/^[a-f0-9]+$/.test(hash)).toBe(true)
    })
})

describe('Forgot Password Schema', () => {
    it('should accept valid email', () => {
        const result = forgotPasswordSchema.safeParse({ email: 'test@example.com' })
        expect(result.success).toBe(true)
    })

    it('should reject invalid email', () => {
        const result = forgotPasswordSchema.safeParse({ email: 'not-an-email' })
        expect(result.success).toBe(false)
    })

    it('should reject empty email', () => {
        const result = forgotPasswordSchema.safeParse({ email: '' })
        expect(result.success).toBe(false)
    })
})

describe('Reset Password Schema', () => {
    it('should accept valid token and password', () => {
        const result = resetPasswordSchema.safeParse({
            token: 'valid-token',
            password: 'MyP@ssw0rd',
        })
        expect(result.success).toBe(true)
    })

    it('should reject weak password', () => {
        const result = resetPasswordSchema.safeParse({
            token: 'valid-token',
            password: 'weak',
        })
        expect(result.success).toBe(false)
    })

    it('should reject empty token', () => {
        const result = resetPasswordSchema.safeParse({
            token: '',
            password: 'MyP@ssw0rd',
        })
        expect(result.success).toBe(false)
    })

    it('should reject password without special character', () => {
        const result = resetPasswordSchema.safeParse({
            token: 'valid-token',
            password: 'StrongPass1',
        })
        expect(result.success).toBe(false)
    })
})
