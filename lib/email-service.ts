import nodemailer from 'nodemailer'

const SMTP_EMAIL = process.env.SMTP_EMAIL
const SMTP_PASSWORD = process.env.SMTP_PASSWORD
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

const transporter = SMTP_EMAIL && SMTP_PASSWORD
    ? nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: SMTP_EMAIL,
            pass: SMTP_PASSWORD,
        },
    })
    : null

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

// Design tokens — warm charcoal/amber palette matching the website
const theme = {
    bg:        '#F5EDE0',
    card:      '#FEFCF8',
    primary:   '#B85C1A',
    primaryDark: '#9A4B15',
    accent:    '#F2DFC8',
    border:    '#DDD5C9',
    text:      '#1A1614',
    textMuted: '#7A6E63',
    muted:     '#E8E2D9',
    warning:   '#D97706',
    warningBg: '#FEF3C7',
    danger:    '#DC2626',
    dangerBg:  '#FEE2E2',
    success:   '#16A34A',
    successBg: '#DCFCE7',
}

function emailShell(content: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<meta name="color-scheme" content="light"/>
<meta name="supported-color-schemes" content="light"/>
</head>
<body style="margin:0;padding:0;background:${theme.bg};font-family:Georgia,'Times New Roman',serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${theme.bg};">
<tr><td align="center" style="padding:32px 16px;">

<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;">

  <!-- Logo bar -->
  <tr><td style="padding:0 0 24px 0;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
    <tr>
      <td style="font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:${theme.primary};letter-spacing:-0.5px;">
        Learning&nbsp;OS
      </td>
      <td align="right" style="font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:11px;color:${theme.textMuted};text-transform:uppercase;letter-spacing:1.5px;">
        ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
      </td>
    </tr>
    </table>
  </td></tr>

  <!-- Main card -->
  <tr><td style="background:${theme.card};border:1px solid ${theme.border};border-radius:12px;overflow:hidden;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      ${content}
    </table>
  </td></tr>

  <!-- Footer -->
  <tr><td style="padding:24px 0 0 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr><td style="border-top:1px solid ${theme.border};padding-top:20px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:11px;color:${theme.textMuted};line-height:1.6;text-align:center;">
      This is an automated message from Learning&nbsp;OS. Please do not reply.<br/>
      <a href="${APP_URL}/settings" style="color:${theme.textMuted};text-decoration:underline;">Email preferences</a>
    </td></tr>
    </table>
  </td></tr>

</table>
</td></tr>
</table>
</body>
</html>`
}

function cardHeader(title: string, subtitle?: string): string {
    return `
    <tr><td style="background:${theme.primary};padding:28px 32px 24px 32px;">
      <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:700;color:${theme.card};line-height:1.3;letter-spacing:-0.3px;">${title}</h1>
      ${subtitle ? `<p style="margin:6px 0 0 0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:13px;color:rgba(254,252,248,0.7);font-weight:400;">${subtitle}</p>` : ''}
    </td></tr>`
}

function cardBody(rows: string): string {
    return `
    <tr><td style="padding:28px 32px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        ${rows}
      </table>
    </td></tr>`
}

function paragraph(text: string, opts?: { size?: string; color?: string; mb?: string }): string {
    const size = opts?.size || '15'
    const color = opts?.color || theme.text
    const mb = opts?.mb || '16'
    return `<p style="margin:0 0 ${mb}px 0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:${size}px;color:${color};line-height:1.65;">${text}</p>`
}

function spacer(px = '12'): string {
    return `<tr><td style="height:${px}px;font-size:0;line-height:0;">&nbsp;</td></tr>`
}

function ctaButton(href: string, label: string): string {
    return `
    <tr><td style="padding:4px 0 0 0;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0">
      <tr>
        <td style="background:${theme.primary};border-radius:8px;">
          <a href="${href}" style="display:inline-block;padding:13px 28px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:14px;font-weight:700;color:${theme.card};text-decoration:none;letter-spacing:0.2px;">${label}</a>
        </td>
      </tr>
      </table>
    </td></tr>`
}

function calloutBox(opts: { bg: string; border: string; text?: string; title?: string; items?: string[] }): string {
    return `
    <tr><td style="padding:8px 0 0 0;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      <tr><td style="background:${opts.bg};border-left:3px solid ${opts.border};border-radius:0 8px 8px 0;padding:16px 20px;">
        ${opts.title ? `<p style="margin:0 0 ${opts.items ? '6' : '0'}px 0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:13px;font-weight:700;color:${theme.text};">${opts.title}</p>` : ''}
        ${opts.items ? `<ul style="margin:0;padding:0 0 0 18px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:13px;color:${theme.textMuted};line-height:1.8;">${opts.items.map(i => `<li>${i}</li>`).join('')}</ul>` : `<p style="margin:0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:13px;color:${theme.textMuted};line-height:1.6;">${opts.text}</p>`}
      </td></tr>
      </table>
    </td></tr>`
}

function linkRow(label: string, url: string): string {
    return `<p style="margin:0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:12px;color:${theme.textMuted};line-height:1.6;word-break:break-all;"><span style="font-weight:600;color:${theme.text};">${label}</span> ${url}</p>`
}

// ─── Public API ─────────────────────────────────────────────────────────────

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

    const content = cardHeader('Password Reset', `Request for ${userName}`) +
        cardBody(
            paragraph(`Hi <strong style="color:${theme.primary}">${userName}</strong>,`) +
            paragraph('We received a request to reset your password. Click the button below to create a new password.') +
            `<tr><td style="padding:8px 0;">${ctaButton(resetUrl, 'Reset Password')}</td></tr>` +
            spacer('8') +
            calloutBox({
                bg: theme.warningBg,
                border: theme.warning,
                title: 'Security Notes',
                items: [
                    'This link expires in <strong>1 hour</strong>',
                    'If you didn\'t request this, ignore this email',
                    'Never share this link with anyone',
                ],
            }) +
            spacer('12') +
            linkRow('Or paste this link:', resetUrl)
        )

    return sendEmail({
        to: email,
        subject: 'Reset Your Password — Learning OS',
        text: textContent,
        html: emailShell(content),
        functionName: 'sendPasswordResetEmail',
    })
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

    const content = cardHeader('Account Deletion Initiated', '30-day recovery period') +
        cardBody(
            paragraph(`Hi <strong style="color:${theme.primary}">${userName}</strong>,`) +
            paragraph('Your account has been scheduled for deletion. You have a <strong>30-day recovery period</strong> to restore it.') +
            calloutBox({
                bg: theme.dangerBg,
                border: theme.danger,
                title: 'Recovery Period Active',
                text: 'Log in with your email and password anytime within the next 30 days to recover your account.',
            }) +
            spacer('4') +
            paragraph('What happens next:', { size: '13' }) +
            calloutBox({
                bg: theme.muted,
                border: theme.border,
                items: [
                    '<strong>Days 1–29:</strong> Recover your account anytime by logging in',
                    '<strong>Day 30:</strong> Account and all data permanently deleted',
                ],
            }) +
            spacer('8') +
            `<tr><td style="padding:4px 0 0 0;">${ctaButton(`${APP_URL}/login`, 'Log In to Recover')}</td></tr>`
        )

    return sendEmail({
        to: email,
        subject: 'Your Account Deletion — 30-Day Recovery Period',
        text: textContent,
        html: emailShell(content),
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

    const content = cardHeader('Account Restored', 'Welcome back') +
        cardBody(
            paragraph(`Hi <strong style="color:${theme.primary}">${userName}</strong>,`) +
            paragraph('Your account has been successfully recovered. All your data, goals, and progress have been restored.') +
            calloutBox({
                bg: theme.successBg,
                border: theme.success,
                title: 'Welcome Back',
                text: 'You\'re all set. Everything is exactly as you left it.',
            }) +
            spacer('8') +
            `<tr><td style="padding:4px 0 0 0;">${ctaButton(APP_URL, 'Go to Dashboard')}</td></tr>`
        )

    return sendEmail({
        to: email,
        subject: 'Your Account Has Been Recovered',
        text: textContent,
        html: emailShell(content),
        functionName: 'sendAccountRecoveredEmail',
    })
}

// ─── Internal sender ────────────────────────────────────────────────────────

async function sendEmail(options: {
    to: string
    subject: string
    text: string
    html: string
    functionName: string
}) {
    const { to, subject, text, html, functionName } = options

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
