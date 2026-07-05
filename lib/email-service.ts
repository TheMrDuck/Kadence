import nodemailer from 'nodemailer'

const SMTP_EMAIL = process.env.SMTP_EMAIL
const SMTP_PASSWORD = process.env.SMTP_PASSWORD
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

// Initialize SMTP transporter only if credentials are available
const transporter = SMTP_EMAIL && SMTP_PASSWORD
    ? nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: SMTP_EMAIL,
            pass: SMTP_PASSWORD,
        },
    })
    : null

// Log initialization status on server startup
if (typeof window === 'undefined') {
    if (transporter) {
        console.log('[EMAIL SERVICE] ✓ Gmail SMTP initialized')
    } else {
        console.warn('[EMAIL SERVICE] ⚠️  SMTP_EMAIL/SMTP_PASSWORD not set - emails will be mocked.')
    }
}

function getFromAddress(): string {
    return `"Learning OS" <${SMTP_EMAIL}>`
}

export async function sendAccountDeletionEmail(email: string, userName: string) {
    console.log('[EMAIL] sendAccountDeletionEmail called for:', email)

    const textContent = [
        `Hi ${userName},`,
        '',
        'Your account has been scheduled for deletion.',
        'You have a 30-day recovery period during which you can restore your account.',
        '',
        'Days 1-29: You can recover your account anytime by logging in',
        'Day 30: Your account and all data will be permanently deleted',
        '',
        'If you didn\'t intend to delete your account, simply log in to restore it:',
        `${APP_URL}/login`,
        '',
        'This is an automated message. Please do not reply to this email.',
    ].join('\n')

    const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                <h1 style="margin: 0; color: #1f2937; font-size: 24px;">Account Deletion Initiated</h1>
            </div>
            <p style="color: #4b5563; line-height: 1.6; margin: 0 0 16px 0;">Hi ${userName},</p>
            <p style="color: #4b5563; line-height: 1.6; margin: 0 0 16px 0;">
                Your account has been scheduled for deletion. However, you have a <strong>30-day recovery period</strong> during which you can restore your account.
            </p>
            <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 16px; margin: 20px 0; border-radius: 4px;">
                <p style="color: #92400e; margin: 0; font-weight: bold;">Recovery Period Active</p>
                <p style="color: #b45309; margin: 8px 0 0 0;">
                    You can log in with your email and password anytime within the next 30 days to recover your account.
                </p>
            </div>
            <h2 style="color: #1f2937; font-size: 16px; margin: 24px 0 12px 0;">What happens next?</h2>
            <ul style="color: #4b5563; line-height: 1.8; margin: 0 0 16px 0;">
                <li><strong>Days 1-29:</strong> You can recover your account anytime by logging in</li>
                <li><strong>Day 30:</strong> Your account and all data will be permanently deleted</li>
            </ul>
            <p style="margin: 24px 0;">
                <a href="${APP_URL}/login" style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                    Log In to Recover
                </a>
            </p>
            <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; margin-top: 20px;">
                <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                    This is an automated message. Please do not reply to this email.
                </p>
            </div>
        </div>
    `

    return sendEmail({
        to: email,
        subject: 'Your Account Deletion - 30-Day Recovery Period',
        text: textContent,
        html: htmlContent,
        functionName: 'sendAccountDeletionEmail',
    })
}

export async function sendAccountRecoveredEmail(email: string, userName: string) {
    console.log('[EMAIL] sendAccountRecoveredEmail called for:', email)

    const textContent = [
        `Hi ${userName},`,
        '',
        'Great! Your account has been successfully recovered.',
        'All your data, goals, and progress have been restored.',
        '',
        'You can now log in and access your account normally.',
        '',
        `${APP_URL}`,
        '',
        'This is an automated message. Please do not reply to this email.',
    ].join('\n')

    const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: #d1fae5; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                <h1 style="margin: 0; color: #065f46; font-size: 24px;">Account Restored</h1>
            </div>
            <p style="color: #4b5563; line-height: 1.6; margin: 0 0 16px 0;">Hi ${userName},</p>
            <p style="color: #4b5563; line-height: 1.6; margin: 0 0 16px 0;">
                Great! Your account has been successfully recovered. All your data, goals, and progress have been restored.
            </p>
            <p style="margin: 24px 0;">
                <a href="${APP_URL}" style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                    Go to Dashboard
                </a>
            </p>
            <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; margin-top: 20px;">
                <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                    This is an automated message. Please do not reply to this email.
                </p>
            </div>
        </div>
    `

    return sendEmail({
        to: email,
        subject: 'Your Account Has Been Recovered',
        text: textContent,
        html: htmlContent,
        functionName: 'sendAccountRecoveredEmail',
    })
}

export async function sendPasswordResetEmail(email: string, userName: string, resetToken: string) {
    console.log('[EMAIL] sendPasswordResetEmail called for:', email)

    const resetUrl = `${APP_URL}/reset-password?token=${resetToken}`

    const textContent = [
        `Hi ${userName},`,
        '',
        'We received a request to reset your password.',
        'Click the link below to create a new password:',
        '',
        resetUrl,
        '',
        'Important:',
        '- This link expires in 1 hour',
        '- If you didn\'t request this, please ignore this email',
        '- Never share this link with anyone',
        '',
        'This is an automated message. Please do not reply to this email.',
    ].join('\n')

    const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                <h1 style="margin: 0; color: #92400e; font-size: 24px;">Password Reset Request</h1>
            </div>
            <p style="color: #4b5563; line-height: 1.6; margin: 0 0 16px 0;">Hi ${userName},</p>
            <p style="color: #4b5563; line-height: 1.6; margin: 0 0 16px 0;">
                We received a request to reset your password. Click the button below to create a new password:
            </p>
            <p style="margin: 24px 0; text-align: center;">
                <a href="${resetUrl}" style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                    Reset Password
                </a>
            </p>
            <div style="background: #f3f4f6; border-left: 4px solid #ef4444; padding: 16px; margin: 20px 0; border-radius: 4px;">
                <p style="color: #92400e; margin: 0; font-weight: bold;">Important Security Notes</p>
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
    `

    return sendEmail({
        to: email,
        subject: 'Reset Your Password - Learning OS',
        text: textContent,
        html: htmlContent,
        functionName: 'sendPasswordResetEmail',
    })
}

// Shared email sending function
async function sendEmail(options: {
    to: string
    subject: string
    text: string
    html: string
    functionName: string
}) {
    const { to, subject, text, html, functionName } = options

    // Mock mode if SMTP not configured
    if (!transporter) {
        console.log(`[EMAIL MOCK] ${functionName} would be sent to ${to}`)
        console.log(`[EMAIL MOCK] Subject: ${subject}`)
        return { success: true, messageId: 'mock-' + Date.now() }
    }

    try {
        console.log(`[EMAIL] Sending ${functionName} via Gmail SMTP to:`, to)
        const result = await transporter.sendMail({
            from: getFromAddress(),
            to,
            subject,
            text,
            html,
        })

        console.log(`[EMAIL] ✓ ${functionName} sent successfully. Message ID:`, result.messageId)
        return { success: true, messageId: result.messageId }
    } catch (error) {
        console.error(`[EMAIL] ✗ ERROR sending ${functionName}:`, error instanceof Error ? error.message : error)
        return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
}
