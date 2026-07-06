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

// ── Palette from globals.css ──
const c = {
    cream:    '#F5EDE0', // --background: 40 33% 94%
    paper:    '#FEFCF8', // --card: 50 60% 99%
    ink:      '#1A1614', // --foreground: 25 7% 10%
    amber:    '#B85C1A', // --primary: 24 70% 42%
    amberDk:  '#9A4B15',
    warmGray: '#7A6E63', // --muted-foreground: 30 8% 45%
    rule:     '#C4B8A8', // notebook rule line color
    margin:   'rgba(220,38,38,0.18)', // notebook red margin
    dashed:   '#C8BDA9', // --border: 30 15% 85% approximate
    warnBg:   '#FEF3C7',
    warnBdr:  '#D97706',
    dangerBg: '#FEE2E2',
    dangerBdr: '#DC2626',
    okBg:     '#DCFCE7',
    okBdr:    '#16A34A',
}

// ── The notebook page ──
// Replicates globals.css: notebook-ruled-page + notebook-red-margin
// Blue horizontal rules at 28px intervals, red margin at 48px from left.
// Instrument Serif for headings (falls back to Georgia), system sans for body.
function notebookPage(bodyRows: string): string {
    const date = new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    })

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<meta name="color-scheme" content="light"/>
<meta name="supported-color-schemes" content="light"/>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet"/>
</head>
<body style="margin:0;padding:0;background:${c.cream};-webkit-font-smoothing:antialiased;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${c.cream};">
<tr><td align="center" style="padding:24px 16px;">
<table role="presentation" width="580" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;width:100%;">

  <!-- Date stamp -->
  <tr><td style="padding:0 0 6px 52px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:11px;color:${c.warmGray};text-transform:lowercase;letter-spacing:0.3px;">
    ${date}
  </td></tr>

  <!-- Notebook page -->
  <tr><td style="
    background: ${c.paper};
    border: 1.5px solid ${c.dashed};
    border-radius: 255px 15px 225px 15px / 15px 225px 15px 255px;
    position: relative;
    overflow: hidden;
  ">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="position:relative;">

      <!-- Red margin line -->
      <tr><td style="
        position: relative;
        padding: 0;
        height: 0;
        width: 100%;
      "><div style="
        position: absolute;
        top: 0; bottom: 0; left: 48px;
        width: 1.5px;
        background: ${c.margin};
        z-index: 2;
      "></div></td></tr>

      <!-- Content area — sits on the ruled lines -->
      <tr><td style="
        padding: 28px 28px 28px 60px;
        background:
          linear-gradient(to bottom, transparent 95%, rgba(100,149,237,0.08) 95%) 0 0 / 100% 28px repeat,
          ${c.paper};
      ">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          ${bodyRows}
        </table>
      </td></tr>

    </table>
  </td></tr>

  <!-- Footer — faint, below the page -->
  <tr><td style="padding:16px 0 0 52px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:11px;color:${c.warmGray};line-height:1.5;opacity:0.7;">
    sent by <span style="font-family:'Instrument Serif',Georgia,serif;font-style:italic;">Learning OS</span>
    &nbsp;·&nbsp;
    <a href="${APP_URL}/settings" style="color:${c.warmGray};text-decoration:underline;">email prefs</a>
  </td></tr>

</table>
</td></tr>
</table>
</body>
</html>`
}

// ── Building blocks ──

function heading(text: string): string {
    return `<tr><td style="
        font-family:'Instrument Serif',Georgia,serif;
        font-size: 26px;
        font-weight: 400;
        color: ${c.ink};
        line-height: 1.25;
        padding-bottom: 4px;
        letter-spacing: -0.3px;
    ">${text}</td></tr>`
}

function rule(): string {
    // A single notebook rule line — the dashed separator
    return `<tr><td style="padding: 10px 0;">
        <div style="border-bottom:1px dashed ${c.rule};"></div>
    </td></tr>`
}

function body(text: string, opts?: { size?: string; mb?: string; italic?: boolean }): string {
    const sz = opts?.size || '14'
    const mb = opts?.mb || '14'
    const italic = opts?.italic ? 'font-style:italic;' : ''
    return `<tr><td style="
        font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;
        font-size: ${sz}px;
        color: ${c.ink};
        line-height: 1.7;
        margin: 0;
        padding-bottom: ${mb}px;
        ${italic}
    ">${text}</td></tr>`
}

function inkButton(href: string, label: string): string {
    // The button looks hand-stamped: solid amber fill, no rounded corners,
    // slight rotation like it was pressed at an angle.
    return `<tr><td style="padding: 8px 0 4px 0;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0">
        <tr><td style="
            background: ${c.amber};
            border-radius: 255px 15px 225px 15px / 15px 225px 15px 255px;
            transform: rotate(-0.5deg);
        "><a href="${href}" style="
            display: inline-block;
            padding: 12px 26px;
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            font-size: 13px;
            font-weight: 700;
            color: ${c.paper};
            text-decoration: none;
            letter-spacing: 0.4px;
            text-transform: uppercase;
        ">${label}</a></td></tr>
        </table>
    </td></tr>`
}

function noteBox(opts: { accent: string; bg: string; label?: string; text: string }): string {
    // Looks like a sticky-note or margin annotation
    return `<tr><td style="padding: 6px 0 4px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td style="
            background: ${opts.bg};
            border-left: 2.5px solid ${opts.accent};
            padding: 12px 16px;
            border-radius: 0 2px 2px 0;
        ">
            ${opts.label ? `<p style="margin:0 0 3px 0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;color:${c.ink};text-transform:uppercase;letter-spacing:0.8px;">${opts.label}</p>` : ''}
            <p style="margin:0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:13px;color:${c.warmGray};line-height:1.6;">${opts.text}</p>
        </td></tr>
        </table>
    </td></tr>`
}

function checklist(items: { done?: boolean; text: string }[]): string {
    // Ink checkbox style — matches the ink-checkbox-fill / ink-strike-line from globals.css
    const rows = items.map(i => {
        const box = i.done
            ? `<span style="display:inline-block;width:14px;height:14px;border:1.5px solid ${c.amber};border-radius:2px;vertical-align:middle;margin-right:8px;position:relative;background:${c.amber};"><span style="position:absolute;left:3px;top:1px;color:${c.paper};font-size:10px;font-weight:bold;">✓</span></span>`
            : `<span style="display:inline-block;width:14px;height:14px;border:1.5px dashed ${c.dashed};border-radius:2px;vertical-align:middle;margin-right:8px;"></span>`
        const strike = i.done
            ? `text-decoration:line-through;color:${c.warmGray};`
            : ''
        return `<tr><td style="
            padding: 5px 0;
            font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;
            font-size: 14px;
            color: ${c.ink};
            line-height: 1.6;
            ${strike}
        ">${box}${i.text}</td></tr>`
    }).join('')
    return `<tr><td><table role="presentation" cellpadding="0" cellspacing="0" border="0">${rows}</table></td></tr>`
}

function faintLink(url: string): string {
    return `<tr><td style="
        padding: 8px 0 0 0;
        font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;
        font-size: 11px;
        color: ${c.warmGray};
        word-break: break-all;
        line-height: 1.5;
        opacity: 0.8;
    ">${url}</td></tr>`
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

    const html = notebookPage(
        heading('password reset') +
        rule() +
        body(`<strong>${userName}</strong>, we received a request to reset your password.`) +
        body('Tap the button below to set a new one.') +
        inkButton(resetUrl, 'Reset Password') +
        rule() +
        noteBox({
            accent: c.warnBdr,
            bg: c.warnBg,
            label: 'Keep in mind',
            text: 'This link expires in <strong>1 hour</strong>. If you didn\'t ask for this, just ignore this email — nothing will change.',
        }) +
        faintLink(resetUrl)
    )

    return sendEmail({
        to: email,
        subject: 'Password Reset — Learning OS',
        text: textContent,
        html,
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

    const html = notebookPage(
        heading('account deletion') +
        rule() +
        body(`<strong>${userName}</strong>, your account has been scheduled for deletion.`) +
        body('You have a 30-day window to change your mind.') +
        noteBox({
            accent: c.dangerBdr,
            bg: c.dangerBg,
            label: 'Recovery period',
            text: 'Log in anytime within the next 30 days to restore your account. After that, everything is gone.',
        }) +
        rule() +
        checklist([
            { text: 'Days 1–29: recover by logging in' },
            { text: 'Day 30: account and all data permanently deleted' },
        ]) +
        inkButton(`${APP_URL}/login`, 'Log In to Recover')
    )

    return sendEmail({
        to: email,
        subject: 'Account Deletion — 30 Days to Recover',
        text: textContent,
        html,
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

    const html = notebookPage(
        heading('welcome back') +
        rule() +
        body(`<strong>${userName}</strong>, your account is restored.`) +
        body('All your data, goals, and progress are exactly as you left them.') +
        noteBox({
            accent: c.okBdr,
            bg: c.okBg,
            text: 'Everything is intact. Pick up right where you stopped.',
        }) +
        inkButton(APP_URL, 'Go to Dashboard')
    )

    return sendEmail({
        to: email,
        subject: 'Welcome Back — Learning OS',
        text: textContent,
        html,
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
