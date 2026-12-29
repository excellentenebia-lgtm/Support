# Community Support Portal

Public community-support website with a two-step application form, shareable programme link, and an analytics-only administrator dashboard.

## Live deployment
- Website: https://community-support-portal.vercel.app
- Admin analytics: https://community-support-portal.vercel.app/admin
- Hosting: Vercel Hobby (static public site)
- API: Supabase Edge Function `support-api`
- Production deployment is linked to the GitHub `main` branch.

## What the form collects
Step 1: full name, state of origin, LGA, phone number and email.
Step 2: bank name, account name, 10-digit account number and explanation of how support would help.
It does not ask for a password, card PIN, OTP or online banking credentials.

## Data separation
- Submitted applications are held in a restricted backend table for application processing.
- The administrator dashboard cannot list, search, read, export or edit applicant records.
- The dashboard displays aggregate daily page views, broad device/browser categories, completed share actions and application-submission counts only.
- Analytics does not save visitor names, email addresses, phone numbers, IP addresses or persistent visitor identifiers.
- Page views are visits, not unique people. A completed share action means the browser completed a share or copy action; it cannot prove recipients opened the link.
- The database tables are protected by Row Level Security and have no direct `anon` or `authenticated` grants. Backend access is restricted to the Edge Function.

## Deployment architecture
- Vercel serves the static website and rewrites `/api/*` requests to the `support-api` Edge Function.
- Supabase Postgres stores application submissions and aggregate metrics in dedicated `support_*` tables.
- The Edge Function performs validation, application submission, admin authentication and analytics aggregation.
- Do not put database secret keys, admin passwords or session secrets in browser code or GitHub.

## Important launch note
Complete `privacy.html` with the true programme operator, privacy contact, lawful basis, processors and retention period before accepting real applications. The site does not claim that submitting an application guarantees selection or payment. Do not imply government endorsement unless authorised.

## Local validation
Run `npm install` then `npm run check` to syntax-check the legacy Node.js fallback and front-end scripts. The live Vercel deployment uses the static site and Supabase Edge Function architecture described above.
