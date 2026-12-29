# Support website preview

A responsive front-end preview with homepage, information, application-flow preview, sharing and confirmation pages. Each page includes a standard responsive Google AdSense ad-unit container.

## AdSense setup
1. Apply for AdSense and add your deployed website.
2. After approval, create responsive Display ad units in AdSense.
3. Replace the publisher ID and each slot ID in `app.js`.
4. Replace the placeholder `data-ad-client` and `data-ad-slot` values in `index.html` with the same approved values.
5. Add Google's site verification / ads.txt instructions exactly as provided in your AdSense account.

Ad placement does not guarantee ad serving. Google may withhold ads from pages with insufficient content or pages that violate its policies. Do not encourage clicks, reward ad interactions, or position ads so they can be mistaken for form or sharing controls.

## Important preview limitation
This repository is public and this is a front-end preview only. The forms do not submit or save applicant information. Do not collect real passwords, bank account details, phone numbers or other personal data through this static preview. A secure private backend, access-controlled admin dashboard, password hashing and appropriate privacy/security controls are required before accepting real applications.

## Preview
Enable GitHub Pages from the repository's Settings → Pages, selecting the `main` branch and `/(root)` folder.
