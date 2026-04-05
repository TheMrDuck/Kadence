# Email Setup Guide - FREE with Resend

Your app now has email notifications for account deletion/recovery. Use **Resend** — it's completely free.

## ✅ What's Included

- ✅ Account deletion notification email
- ✅ Account recovery confirmation email
- ✅ Graceful degradation (mock emails if no API key)
- ✅ Already installed: `npm install resend` done

## 🚀 Quick Setup (2 minutes)

### Step 1: Get Free Resend API Key
1. Go to **https://resend.com** (no credit card needed)
2. Sign up with your email
3. Copy your API key from the dashboard

### Step 2: Add to Local Development
Create `.env.local` in project root:
```
RESEND_API_KEY=re_your_key_here
```

### Step 3: Test Locally
```bash
npm run dev
```

Delete an account → check terminal for `[EMAIL MOCK]` logs (if no API key set)

Or set API key and check your email inbox!

## 📊 Free Tier Details
- **Limit**: 100 emails/day (plenty for this app)
- **Cost**: $0
- **Setup time**: 2 minutes
- **No credit card needed**
- **Included**: Professional email templates

## 🌐 Production Deployment (Vercel)

### Step 1: Add Secret to Vercel
1. Go to **https://vercel.com**
2. Select your project
3. Settings → Environment Variables
4. Add: `RESEND_API_KEY` = `re_your_key`

### Step 2: Deploy
```bash
git push origin main
```
Vercel auto-deploys with your new environment variable.

### Step 3: Test in Production
- Delete account on deployed app
- Check email inbox (give it 30 seconds)

## 📧 Email Templates

**Two emails are automatically sent:**

1. **Account Deletion** (when you delete)
   - 30-day recovery period explained
   - Link to recover account
   - Timeline of what happens

2. **Account Recovered** (when you restore)
   - Confirmation that account is back
   - All data restored
   - Link back to dashboard

## 🔍 Troubleshooting

### Not receiving emails?
1. Check spam folder
2. Verify API key is correct in `.env` (local) or Vercel dashboard (production)
3. Check app logs for errors

### Want to test without email?
Leave `RESEND_API_KEY` unset. Emails log as `[EMAIL MOCK]` in console instead.

### How do I know it worked?
Terminal shows:
- ✅ `[EMAIL MOCK] Deletion email...` = No API key (development)
- ✅ `[EMAIL MOCK] Recovery email...` = No API key (development)
- ✅ Nothing logged = Email sent successfully (production with API key)

## 💬 Questions?

- Resend docs: https://resend.com/docs
- Your implementation: `lib/email-service.ts`
- API routes using it:
  - `app/api/users/delete/route.ts` (deletion)
  - `app/api/auth/login/route.ts` (recovery)
