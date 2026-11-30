# The Tab

Receipt-first subscription tracking, built for India and usable globally. A local tab is free; account sign-in adds manually triggered cloud backup, and Tab Pro adds gated planning and export tools.

## Stack

- Next.js App Router + React 19 + TypeScript
- Tailwind CSS 4 with brand CSS tokens (`src/index.css`)
- Recharts for category breakdowns and snapshot history
- Auth.js / Google for sign-in; Postgres for account backups and entitlements
- Local-first subscriptions, renewal dates, monthly snapshots, usage and split counts

## Develop

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The receipt and free tools work without credentials. From the repository's `the-tab/` directory:

```bash
npm run lint
node --import tsx --test src/utils/tabCalculator.test.ts
npm run build
```

`npm run lint` performs TypeScript checking. The dependency lockfile should be committed whenever packages change; use `npm ci` in CI.

## Environment

Use `.env.local` locally (never commit secrets). `DATABASE_URL` is required for cloud backups, entitlements, billing and paid email reminders. Google sign-in requires `AUTH_SECRET`, `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`. Add a Google OAuth callback for `/api/auth/callback/google` on each deployment host.

Optional email reminders require `RESEND_API_KEY`, `REMINDER_FROM`, and `CRON_SECRET`. A scheduler must call `/api/cron/reminders` with the `Authorization: Bearer <CRON_SECRET>` header. The endpoint checks active entitlements immediately before sending.

Apply `db/schema.sql` to the configured database before enabling any backend-dependent features:

```bash
psql "$DATABASE_URL" -f db/schema.sql
```

The schema contains `tab_accounts`, `tab_reminders` and `tab_entitlements`. **Never grant a Pro entitlement from browser state.** Entitlement changes must come from a verified payment webhook and are not exposed in this build.

## What works

| Area | Availability |
| --- | --- |
| 67 service presets in 8 categories, price/cycle editing, custom subscriptions | Free |
| Receipt, print, share link, X post, PNG and text slip | Free |
| Savings Lab, rule-based audit, `.ics` calendar export | Free |
| Three-month history previews, local monthly snapshot | Free |
| Manual account backup/restore | Signed-in accounts + database |
| Full local history, premium receipt themes, CSV import suggestions | Pro entitlement |
| Cancellation guides, family UPI split links, usage taps | Pro entitlement |
| Email reminder scheduling and delivery | Pro entitlement + email configuration |

## Not enabled

- Paid checkout, seven-day trial activation, invoices, cancel billing: requires Razorpay/Stripe credentials, verified webhooks, and a migration/billing rollout. The pricing page is an honest preview and does not charge anyone.
- Gmail read-only scanning: requires Google sensitive-scope consent and verification.
- PDF statement parsing, push/WhatsApp reminders, provider-fed price monitoring, automated FX quotes: require integrations that are not configured.
- AI Audit: intentionally excluded at the owner's request. The free rule-based audit remains available.

All statement CSV processing occurs in the visitor's browser. Repeated merchant names are suggestions, not guarantees. No bank connection is required.

## Structure

- `app/page.tsx`: landing and integrated sign-in modal
- `src/App.tsx`: local-first workspace state and core flows
- `src/components/CatalogPanel.tsx`: catalog selection and custom items
- `src/components/ThermalReceipt.tsx`: receipt, slashes and sharing controls
- `src/components/SubscriptionInsights.tsx`: dashboard analytics
- `src/components/ProStudio.tsx`: local Pro tools and gates
- `src/components/ProGate.tsx`: client preview gate (server still enforces access)
- `src/components/UpgradeModal.tsx`: non-billing upgrade preview
- `app/api/plan`, `app/api/reminders`, `app/api/cron/reminders`: verified entitlements and email scheduling

## Design tokens

The visual design uses only the established black, surface, cream, paper, lime, red and muted tokens. Pro gold (`#F5C84C`) is limited to badges and decorative foil glints; it is not a primary CTA fill. Interaction, mobile navigation, animations, reduced-motion behavior and focus states live in `src/index.css`.
