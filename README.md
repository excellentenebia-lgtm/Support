# Community Support Portal

This repository contains the public information website and a Node.js/Express + MySQL admin backend.

## Important hosting requirement

GitHub Pages only serves static files. It cannot run `server.js`, Node.js sessions, or a MySQL database. Deploy the Node.js application to a Node-capable host and attach a private MySQL database. The live site and `/admin` dashboard must be served by that Node.js deployment. Do not use GitHub Pages as the production host for the admin system.

## Backend setup

Requirements: Node.js 20+, a MySQL 8 database, and a Node.js hosting provider that supports persistent environment variables and HTTPS.

1. Create a MySQL database and user with access limited to that database.
2. Run `schema.sql` against the database.
3. Deploy this repository to your Node.js host.
4. Set the environment variables listed in `.env.example` in the host's private environment/secrets settings. Never commit a real `.env` file.
5. Generate a bcrypt password hash locally:
   ```bash
   npm install
   npm run set-admin-password
   ```
   Enter the admin password when prompted. Copy only the generated hash into the hosting provider's `ADMIN_PASSWORD_HASH` secret. The password is not saved in the repository.
6. Set `SESSION_SECRET` to a cryptographically random secret of at least 32 characters. Keep database credentials and all secrets out of GitHub.
7. Set `NODE_ENV=production`, configure HTTPS, and set `TRUST_PROXY=true` only when the hosting provider terminates TLS through a trusted proxy.
8. Start the service with `npm start`.
9. Open `https://YOUR-DEPLOYED-DOMAIN/admin`.

The admin dashboard uses server-side sessions stored in MySQL, HTTP-only cookies, password hashing, login rate limiting, and a per-session CSRF token. Admin API routes are protected by server-side authentication.

## Current backend scope and limitations

- The backend contains the admin login, overview, applicant review/status endpoints, and editable content storage.
- The database schema creates applicant and website-content tables.
- The current public application forms remain preview-only and do not create applicant records. Do not accept or enter real applicant data until a secure public application submission flow has been implemented and tested.
- The content editor currently stores values in MySQL; the public homepage has not yet been wired to display those database values.
- No bank account information or applicant passwords are collected or stored by this backend.
- Do not use sample or preview data to imply that a real support grant, payment, or award is guaranteed.

## AdSense

1. Apply for AdSense and add the deployed website.
2. After approval, create responsive Display ad units.
3. Replace the publisher ID and slot IDs in `app.js` and `index.html` with the values supplied by AdSense.
4. Follow the site verification and `ads.txt` instructions in your AdSense account.

Ad placement does not guarantee ad serving. Do not encourage clicks, reward ad interactions, or position ads so they can be mistaken for form or sharing controls.
