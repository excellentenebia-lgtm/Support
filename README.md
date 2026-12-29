# Community Support Portal

Node.js/Express public programme website with an application form and an analytics-only administrator dashboard.

## Data separation
- Application submissions are stored in the restricted `applicants` table for application processing.
- No admin-dashboard API can list, search, view, export or edit applicant records.
- The administrator dashboard shows aggregate page views, broad device/browser categories, completed share actions and application-submission totals only.
- Analytics stores daily counters only. It does not store IP addresses, visitor IDs, names, email addresses, phone numbers or application contents.
- Page views are visits, not unique people. Share metrics count a successful browser share action or copy action; they cannot prove recipients opened the link.
- The current application form collects full name, state of origin, LGA, phone, email, bank name, account name, 10-digit account number and support explanation. No password is collected. It does not request passwords, PINs or OTPs.

## Deploy
1. Create a private MySQL 8 database and restricted database user.
2. Import `schema.sql`.
3. Deploy to a Node.js 20+ host. GitHub Pages cannot run this backend.
4. Set private environment variables: `NODE_ENV`, `PORT`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `SESSION_SECRET` (32+ random characters), `ADMIN_PASSWORD_HASH` (bcrypt hash), and `TRUST_PROXY` only if required by the trusted host.
5. Generate a fresh administrator password hash locally with `npm install` and `npm run set-admin-password`. Never commit the password or hash to this public repository.
6. Start with `npm start`; test HTTPS, `/api/health`, application submission, analytics and `/admin`.

## Launch requirements
- Do not accept real applications until the backend is deployed over HTTPS, database permissions are restricted and the full flow has been tested.
- Applicant details remain in a separate processing table, not in the analytics dashboard. For stronger isolation in production, use separate database users/services for application processing and analytics.
- Complete the privacy notice with the true programme operator, lawful basis, privacy contact, processors, retention period and data-rights process.
- AdSense placeholders are not live. Add real IDs only after approval. Ads must not affect application outcomes or sharing metrics.
- Publish accurate programme terms. Do not imply guaranteed awards or payments.
