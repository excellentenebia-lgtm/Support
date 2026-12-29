# Community Support Portal

A responsive community programme information website with a Node.js/Express API, MySQL application database and protected administrator dashboard.

## Hosting architecture

This project requires a Node.js host and a private MySQL 8 database. GitHub Pages is static hosting and cannot run the backend, server-side sessions or database. Do not publish applicant data, credentials, database exports or a real `.env` file to this public repository.

## Deploy

1. Create a MySQL 8 database and a database user restricted to that database.
2. Import `schema.sql` into the database.
3. Deploy this repository to a Node.js hosting provider (Node.js 20 or newer).
4. Configure these private environment variables in the host:
   - `NODE_ENV=production`
   - `PORT` (provided automatically by many hosts)
   - `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
   - `SESSION_SECRET` (at least 32 random characters)
   - `ADMIN_PASSWORD_HASH` (bcrypt hash; never the plain password)
   - `TRUST_PROXY=true` only when the host uses a trusted TLS reverse proxy.
5. Generate a fresh administrator hash locally with `npm install` then `npm run set-admin-password`. Use a new password, not one previously placed in public source code.
6. Start the service using `npm start`.
7. Configure a custom HTTPS domain if desired and test `/api/health`, `/api/public/content`, application submission and `/admin`.

## Features implemented in code

- Responsive public information site and dark-mode toggle.
- Public application endpoint with server-side validation, same-origin checking, rate limiting and a honeypot field.
- MySQL persistence for applicant submissions.
- Admin login using bcrypt hash, MySQL-backed sessions, HTTP-only cookies, session regeneration, CSRF checks and login rate limiting.
- Admin application list, details, status changes and internal notes.
- Admin content editor connected to public homepage content.
- No collection of passwords, bank PINs, OTPs or bank-account credentials.

## Important deployment and policy items

- A real public submission form becomes operational only after the Node.js app and MySQL database are deployed and configured. Do not collect real applicant information until this is live over HTTPS and tested.
- This repository is public. Never put secrets, passwords, applicant data or database credentials in it. Rotate any password previously committed in plain text.
- The programme owner must supply and publish accurate eligibility, selection, funding, privacy and contact details. The site must not imply guaranteed awards or payments.
- AdSense is not activated. Replace the publisher and ad-slot placeholders only after Google approves the site and provides real IDs. Ads do not count as shares or application progress and must not be presented as programme rewards.
- The administrator must establish a lawful privacy notice, retention schedule and process for applicant data requests before accepting real applications.
