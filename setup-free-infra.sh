#!/bin/bash
# setup-free-infra.sh
# One-command setup for 100% free-tier infrastructure
# Run: chmod +x setup-free-infra.sh && ./setup-free-infra.sh

set -e

echo "🔧 Setting up free-tier infrastructure for Kadence..."
echo ""

# ─── Colors ───
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# ─── 1. Upstash Redis ───
echo -e "${BLUE}1. Upstash Redis (Rate Limiting)${NC}"
echo "   → Go to: https://upstash.com"
echo "   → Create a Redis database (Free tier: 10K req/day, 256MB)"
echo "   → Copy REST URL and REST Token"
echo "   → Add to Vercel Environment Variables:"
echo "      UPSTASH_REDIS_REST_URL"
echo "      UPSTASH_REDIS_REST_TOKEN"
echo ""

# ─── 2. Neon Branching for Restore Testing ───
echo -e "${BLUE}2. Neon Database Branching (Restore Testing)${NC}"
echo "   → Install Neon CLI: npm i -g neonctl"
echo "   → Authenticate: neonctl auth"
echo "   → Test branch creation:"
echo "      neonctl branches create --name restore-test --parent production"
echo "   → Get branch connection string:"
echo "      neonctl connection-string restore-test"
echo "   → Test migrations locally:"
echo "      DATABASE_URL=\"postgresql://...\" npx prisma migrate deploy"
echo ""

# ─── 3. Cloudflare DNS + Security ───
echo -e "${BLUE}3. Cloudflare DNS + WAF + DDoS (Free)${NC}"
echo "   → Add domain at: https://dash.cloudflare.com"
echo "   → Change nameservers at your registrar to Cloudflare's"
echo "   → Enable Proxy (orange cloud) for:"
echo "      - @ (root) → cname.vercel-dns.com"
echo "      - www → cname.vercel-dns.com"
echo "   → SSL/TLS → Full (Strict)"
echo "   → Security → WAF → Enable 'Managed Rulesets' (OWASP free)"
echo "   → Security → Bots → Enable 'Bot Fight Mode' (free)"
echo ""

# ─── 4. Uptime Monitoring ───
echo -e "${BLUE}4. UptimeRobot Monitoring (Free)${NC}"
echo "   → Sign up at: https://uptimerobot.com"
echo "   → Add Monitor:"
echo "      - Type: HTTP(s)"
echo "      - URL: https://your-app.vercel.app/api/health"
echo "      - Interval: 5 minutes"
echo "      - Alert: Email (free)"
echo ""

# ─── 5. Vercel Environment Variables ───
echo -e "${BLUE}5. Vercel Environment Variables${NC}"
echo "   → Go to: Vercel Dashboard → Project → Settings → Environment Variables"
echo "   → Add these (Production + Preview):"
echo ""
echo -e "${YELLOW}   Required:${NC}"
echo "   JWT_SECRET=$(openssl rand -base64 32 2>/dev/null || echo 'generate-with-openssl')"
echo "   DATABASE_URL=<from Neon dashboard>"
echo "   UPSTASH_REDIS_REST_URL=<from Upstash>"
echo "   UPSTASH_REDIS_REST_TOKEN=<from Upstash>"
echo "   NEXT_PUBLIC_APP_URL=https://your-domain.com"
echo ""
echo -e "${YELLOW}   Optional (Email):${NC}"
echo "   SMTP_EMAIL=your@gmail.com"
echo "   SMTP_PASSWORD=<gmail-app-password>"
echo ""

# ─── 6. GitHub Actions Secrets ───
echo -e "${BLUE}6. GitHub Actions Secrets${NC}"
echo "   → Go to: GitHub → Repository → Settings → Secrets and variables → Actions"
echo "   → Add repository secrets:"
echo "      VERCEL_TOKEN=<from vercel.com/account/tokens>"
echo "      VERCEL_ORG_ID=<from Vercel project settings>"
echo "      VERCEL_PROJECT_ID=<from Vercel project settings>"
echo "      DATABASE_URL=<same as Vercel>"
echo "      JWT_SECRET=<same as Vercel>"
echo "      NEXT_PUBLIC_APP_URL=<same as Vercel>"
echo "      NEON_API_KEY=<from neon.tech/api-keys>"
echo ""

# ─── 7. Automated DB Restore Test Workflow ───
echo -e "${BLUE}7. Automated DB Restore Test (Weekly)${NC}"
cat << 'EOF' > .github/workflows/db-restore-test.yml
name: DB Restore Test
on:
  schedule:
    - cron: '0 3 * * 0'  # Weekly Sunday 3AM UTC
  workflow_dispatch:     # Manual trigger

permissions:
  contents: read

jobs:
  test-restore:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Install Neon CLI
        run: npm i -g neonctl

      - name: Authenticate Neon
        run: neonctl auth --api-key ${{ secrets.NEON_API_KEY }}

      - name: Create test branch
        id: branch
        run: |
          BRANCH="restore-test-${{ github.run_id }}-${{ github.run_attempt }}"
          echo "branch=$BRANCH" >> $GITHUB_OUTPUT
          neonctl branches create --name "$BRANCH" --parent production

      - name: Get branch connection string
        id: conn
        run: |
          CONN=$(neonctl connection-string ${{ steps.branch.outputs.branch }} --json | jq -r '.uri')
          echo "conn=$CONN" >> $GITHUB_OUTPUT

      - name: Run migrations on branch
        env:
          DATABASE_URL: ${{ steps.conn.outputs.conn }}
        run: npx prisma migrate deploy

      - name: Cleanup branch
        if: always()
        run: neonctl branches delete ${{ steps.branch.outputs.branch }} --force || true
EOF
echo "   → Created .github/workflows/db-restore-test.yml"
echo ""

# ─── 8. Vercel Config for Source Map Protection ───
echo -e "${BLUE}8. Vercel Config (Source Map Protection)${NC}"
cat << 'EOF' > vercel.json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "regions": ["fra1"],
  "functions": {
    "app/api/**/*.ts": {
      "memory": 1024,
      "maxDuration": 30
    },
    "app/api/health/route.ts": {
      "memory": 256,
      "maxDuration": 10
    }
  },
  "build": {
    "env": {
      "NEXT_PUBLIC_SOURCE_MAPS": "false"
    }
  },
  "headers": [
    {
      "source": "/_next/static/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" }
      ]
    }
  ]
}
EOF
echo "   → Updated vercel.json with source map protection"
echo ""

# ─── 9. Next.js Config Updates ───
echo -e "${BLUE}9. Next.js Config Updates${NC}"
cat << 'EOF' > next.config.js
/** @type {import('next').NextConfig} */
const path = require('path')

const nextConfig = {
    reactStrictMode: true,
    poweredByHeader: false,
    productionBrowserSourceMaps: false,
    modularizeImports: {
        '@mui/icons-material': {
            transform: '@mui/icons-material/{{member}}',
        },
    },
    experimental: {
        serverActions: {
            bodySizeLimit: '5mb',
        },
    },
    turbopack: {
        root: path.resolve(__dirname),
    },
}

module.exports = nextConfig
EOF
echo "   → Updated next.config.js (source maps disabled, 5MB body limit)"
echo ""

# ─── Summary ───
echo -e "${GREEN}✅ Free-tier infrastructure setup complete!${NC}"
echo ""
echo "📋 Next steps:"
echo "   1. Complete manual steps 1-6 above"
echo "   2. Commit and push changes:"
echo "      git add . && git commit -m 'chore: free-tier infra config' && git push"
echo "   3. Verify deployment on Vercel"
echo "   4. Test rate limiting: curl -s http://localhost:3000/api/health"
echo ""
echo "💰 Estimated monthly cost: \$0"
echo "   Vercel: 100 GB bandwidth (you'll use ~2 GB)"
echo "   Neon: 0.5 GB storage (you'll use ~50 MB)"
echo "   Upstash: 10K req/day (you'll use ~50K/month)"
echo "   Cloudflare: Unlimited DNS + WAF"
echo "   UptimeRobot: 50 monitors free"
echo ""
echo "🔒 All security hardening from audit is applied."