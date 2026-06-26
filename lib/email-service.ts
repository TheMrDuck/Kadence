import { Resend } from 'resend'

const RESEND_API_KEY = process.env.RESEND_API_KEY

// Initialize Resend only if API key is available
const resend = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null

// Log initialization status on server startup
if (typeof window === 'undefined') {
    if (resend) {
        console.log('[EMAIL SERVICE] ✓ Resend initialized with API key')
    } else {
        console.warn('[EMAIL SERVICE] ⚠️  RESEND_API_KEY not set - emails will be mocked. Set RESEND_API_KEY in Vercel environment variables for production.')
    }
}

export async function sendAccountDeletionEmail(email: string, userName: string) {
    console.log('[EMAIL] sendAccountDeletionEmail called for:', email)
    
    // Mock email if API key not configured (development mode)
    if (!resend) {
        console.log(`[EMAIL MOCK] Deletion email would be sent to ${email}`)
        return { success: true, messageId: 'mock-' + Date.now() }
    }

    try {
        console.log('[EMAIL] Sending deletion email via Resend to:', email)
        const result = await resend.emails.send({
            from: 'noreply@daily-schedule-app.vercel.app',
            to: email,
            subject: 'Your Account Deletion - 30-Day Recovery Period',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                    <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                        <h1 style="margin: 0; color: #1f2937; font-size: 24px;">Account Deletion Initiated</h1>
                    </div>
                    
                    <p style="color: #4b5563; line-height: 1.6; margin: 0 0 16px 0;">
                        Hi ${userName},
                    </p>
                    
                    <p style="color: #4b5563; line-height: 1.6; margin: 0 0 16px 0;">
                        Your account has been scheduled for deletion. However, you have a <strong>30-day recovery period</strong> during which you can restore your account.
                    </p>
                    
                    <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 16px; margin: 20px 0; border-radius: 4px;">
                        <p style="color: #92400e; margin: 0; font-weight: bold;">⏰ Recovery Period Active</p>
                        <p style="color: #b45309; margin: 8px 0 0 0;">
                            You can log in with your email and password anytime within the next 30 days to recover your account and all associated data.
                        </p>
                    </div>
                    
                    <h2 style="color: #1f2937; font-size: 16px; margin: 24px 0 12px 0;">What happens next?</h2>
                    <ul style="color: #4b5563; line-height: 1.8; margin: 0 0 16px 0;">
                        <li><strong>Days 1-29:</strong> You can recover your account anytime by logging in</li>
                        <li><strong>Day 30:</strong> Your account and all data will be permanently deleted</li>
                        <li>No email reminders will be sent during this period</li>
                    </ul>
                    
                    <h2 style="color: #1f2937; font-size: 16px; margin: 24px 0 12px 0;">Need Help?</h2>
                    <p style="color: #4b5563; line-height: 1.6; margin: 0 0 16px 0;">
                        If you didn't intend to delete your account, simply log in with your email and password to restore it immediately. Your account recovery is available at:
                    </p>
                    <p style="margin: 0 0 16px 0;">
                        <a href="https://dailyschedule-app.vercel.app/login" style="color: #6366f1; text-decoration: none; font-weight: bold;">
                            https://dailyschedule-app.vercel.app/login
                        </a>
                    </p>
                    
                    <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; margin-top: 20px;">
                        <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                            This is an automated message. Please do not reply to this email. If you have questions, contact support at your account's settings page.
                        </p>
                    </div>
                </div>
            `,
        })

        if (result.error) {
            console.error('[EMAIL] ✗ ERROR sending deletion email:', result.error)
            return { success: false, error: result.error }
        }

        console.log('[EMAIL] ✓ Deletion email sent successfully. Message ID:', result.data?.id)
        return { success: true, messageId: result.data?.id }
    } catch (error) {
        console.error('[EMAIL] ✗ Exception sending deletion email:', error instanceof Error ? error.message : error)
        return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
}

export async function sendAccountRecoveredEmail(email: string, userName: string) {
    console.log('[EMAIL] sendAccountRecoveredEmail called for:', email)
    
    // Mock email if API key not configured (development mode)
    if (!resend) {
        console.log(`[EMAIL MOCK] Recovery email would be sent to ${email}`)
        return { success: true, messageId: 'mock-' + Date.now() }
    }

    try {
        console.log('[EMAIL] Sending recovery email via Resend to:', email)
        const result = await resend.emails.send({
            from: 'noreply@daily-schedule-app.vercel.app',
            to: email,
            subject: 'Your Account Has Been Recovered',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                    <div style="background: #d1fae5; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                        <h1 style="margin: 0; color: #065f46; font-size: 24px;">✓ Account Restored</h1>
                    </div>
                    
                    <p style="color: #4b5563; line-height: 1.6; margin: 0 0 16px 0;">
                        Hi ${userName},
                    </p>
                    
                    <p style="color: #4b5563; line-height: 1.6; margin: 0 0 16px 0;">
                        Great! Your account has been successfully recovered. All your data, goals, and progress have been restored.
                    </p>
                    
                    <p style="color: #4b5563; line-height: 1.6; margin: 0 0 16px 0;">
                        You can now log in and access your account normally.
                    </p>
                    
                    <p style="margin: 24px 0;">
                        <a href="https://dailyschedule-app.vercel.app/" style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                            Go to Dashboard
                        </a>
                    </p>
                    
                    <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; margin-top: 20px;">
                        <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                            This is an automated message. Please do not reply to this email.
                        </p>
                    </div>
                </div>
            `,
        })

        if (result.error) {
            console.error('[EMAIL] ✗ ERROR sending recovery email:', result.error)
            return { success: false, error: result.error }
        }

        console.log('[EMAIL] ✓ Recovery email sent successfully. Message ID:', result.data?.id)
        return { success: true, messageId: result.data?.id }
    } catch (error) {
        console.error('[EMAIL] ✗ Exception sending recovery email:', error instanceof Error ? error.message : error)
        return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
}

export async function sendPasswordResetEmail(email: string, userName: string, resetToken: string) {
    console.log('[EMAIL] sendPasswordResetEmail called for:', email)
    
    const resetUrl = `https://dailyschedule-app.vercel.app/reset-password?token=${resetToken}`
    
    // Mock email if API key not configured
    if (!resend) {
        console.log(`[EMAIL MOCK] Password reset email would be sent to ${email}`)
        console.log(`[EMAIL MOCK] Reset URL: ${resetUrl}`)
        return { success: true, messageId: 'mock-' + Date.now() }
    }

    try {
        console.log('[EMAIL] Sending password reset email via Resend to:', email)
        const result = await resend.emails.send({
            from: 'noreply@daily-schedule-app.vercel.app',
            to: email,
            subject: 'Reset Your Password - Learning OS',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                    <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                        <h1 style="margin: 0; color: #92400e; font-size: 24px;">🔐 Password Reset Request</h1>
                    </div>
                    
                    <p style="color: #4b5563; line-height: 1.6; margin: 0 0 16px 0;">
                        Hi ${userName},
                    </p>
                    
                    <p style="color: #4b5563; line-height: 1.6; margin: 0 0 16px 0;">
                        We received a request to reset your password. Click the button below to create a new password:
                    </p>
                    
                    <p style="margin: 24px 0; text-align: center;">
                        <a href="${resetUrl}" style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                            Reset Password
                        </a>
                    </p>
                    
                    <div style="background: #f3f4f6; border-left: 4px solid #ef4444; padding: 16px; margin: 20px 0; border-radius: 4px;">
                        <p style="color: #92400e; margin: 0; font-weight: bold;">⚠️ Important Security Notes</p>
                        <ul style="color: #b45309; margin: 8px 0 0 0; padding-left: 20px;">
                            <li>This link expires in 1 hour</li>
                            <li>If you didn't request this, please ignore this email</li>
                            <li>Never share this link with anyone</li>
                        </ul>
                    </div>
                    
                    <p style="color: #9ca3af; font-size: 12px; margin: 24px 0 0 0;">
                        If the button doesn't work, copy and paste this link into your browser:<br/>
                        ${resetUrl}
                    </p>
                    
                    <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; margin-top: 20px;">
                        <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                            This is an automated message. Please do not reply to this email.
                        </p>
                    </div>
                </div>
            `,
        })

        if (result.error) {
            console.error('[EMAIL] ✗ ERROR sending password reset email:', result.error)
            return { success: false, error: result.error }
        }

        console.log('[EMAIL] ✓ Password reset email sent successfully. Message ID:', result.data?.id)
        return { success: true, messageId: result.data?.id }
    } catch (error) {
        console.error('[EMAIL] ✗ Exception sending password reset email:', error instanceof Error ? error.message : error)
        return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
}
