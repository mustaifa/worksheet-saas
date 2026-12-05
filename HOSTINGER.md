# Deploying aethelsystems.com on Hostinger

The app runs unchanged on Hostinger's Node.js web app hosting (Business or Cloud plans).
The database stays on Neon; nothing about Prisma changes.

## 1. Create the Node.js web app
hPanel → Websites → Add website → **Node.js Apps** → **Import Git repository** → connect GitHub →
pick `mustaifa/worksheet-saas`, branch `main`.

Framework: **Next.js** (auto-detected). Settings:

| Setting | Value |
|---|---|
| Node version | 20.x |
| Install command | `npm install` |
| Build command | `npm run build` |
| Start command | `npm start` |

## 2. Environment variables (add BEFORE the first build)
Copy every value from Vercel → Project → Settings → Environment Variables.
`NEXT_PUBLIC_*` values are baked in at build time, so redeploy after changing them.

```
DATABASE_URL
NEXTAUTH_SECRET
NEXTAUTH_URL=https://aethelsystems.com
NEXT_PUBLIC_APP_URL=https://aethelsystems.com
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
STRIPE_PRICE_MONTHLY
STRIPE_PRICE_YEARLY
TRIAL_DAYS
NEXT_PUBLIC_FREE_MODE
RESEND_API_KEY
EMAIL_FROM
CRON_SECRET
```
(Anthropic variables are optional — the tutor is hidden.)

## 3. Point the domain
Attach `aethelsystems.com` (and `www`) to the new app in hPanel. If the domain's DNS is
elsewhere, replace the Vercel records (A `76.76.21.21`, CNAME `cname.vercel-dns.com`) with
the records hPanel shows. Remove the domain from the Vercel project afterwards.
SSL is issued automatically.

## 4. External services
- **Stripe** → Developers → Webhooks: endpoint stays `https://aethelsystems.com/api/stripe/webhook`
  (same domain, so usually nothing to change — just confirm recent deliveries succeed).
- **Google OAuth**: redirect URI `https://aethelsystems.com/api/auth/callback/google` — unchanged.
- **Neon**: make sure the project is active (free projects suspend when idle and wake on connect).

## 5. Daily trial-email job (replaces Vercel Cron)
hPanel → Advanced → **Cron Jobs** → custom command, once a day:
```
curl -fsS "https://aethelsystems.com/api/cron/trial-emails?key=YOUR_CRON_SECRET" > /dev/null
```

## 6. Check
- Home page, a worksheet page, PDF export
- Sign in (email + Google), sign up
- Chess `/chess`
- Stripe checkout in test mode if paid plans are on

## 6. Bloom Child Screening Centre (Phase 1)
Nothing here shows a questionnaire to parents: every instrument stays hidden until its
licence is granted and a clinician approval is recorded in `/admin/screening`.

1. Neon → SQL Editor → run `prisma/sql/2026-12-screening-phase1.sql` (additive, safe to re-run).
2. Add one environment variable, then redeploy:
   ```
   SCREENING_ENC_KEY   # 32 random bytes, base64:
                       # node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```
   Keep a copy somewhere safe. Losing it makes stored screening answers unreadable.
   (Phase 1 does not store answers yet; the key is needed from Phase 2.)
3. Tests: `npm test` (unit tests for the release gate, scoring engine, wording guard,
   encryption and teacher-invite tokens).

## 7. Bloom preview features (admin only until you switch them on)
Screening, Development Passport, tracker, Growth Plans, Bloom Guide and Expert Support.
Every feature starts as **admin only**; change who sees each one at `/admin/bloom`.

1. Neon → SQL Editor → run, in this order (both additive and safe to re-run):
   `prisma/sql/2026-12-screening-phase1.sql`, then `prisma/sql/2026-12-bloom-preview.sql`.
2. Environment variables, then redeploy:
   ```
   SCREENING_ENC_KEY    # required: encrypts questionnaire answers and uploaded reports (see section 6)
   ANTHROPIC_API_KEY    # needed only for Bloom Guide answers
   BLOOM_GUIDE_MODEL    # optional, defaults to ANTHROPIC_MODEL or claude-haiku-4-5-20251001
   ```
3. Sign in with your admin account → `/admin/bloom` → open each feature.
   In `/admin/screening`, press "Create sample questionnaires" to test the screening flow.
4. While previewing, use test children with made-up names only.
