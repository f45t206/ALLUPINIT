# ALLUPINIT

A website for playing and selling instrumentals.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run the site:
   ```bash
   npm start
   ```
3. Open the browser:
   ```bash
   http://localhost:3000
   ```

## Project structure

- `package.json` — project config and dependencies
- `src/index.js` — Express server that serves the site and API
- `public/index.html` — storefront UI
- `public/style.css` — site styles
- `public/app.js` — frontend logic for instrumentals and purchase flow
- `.vscode/tasks.json` — VS Code run task

## Next step
Add your own instrumental previews and connect a real payment processor like Stripe, PayPal, or Venmo for live sales.

## Preview and reviews
Customers must preview a beat before the purchase button becomes available. After purchase, the page unlocks a review form so customers can leave feedback on purchased instrumentals.

## Exclusive licensing
This site is built for exclusive beat purchases only — no leasing. After a successful purchase, an encrypted license is generated and sent to your registered email. The license is signed to establish the buyer as the sole licensed account.

## Email & license delivery
To send license emails, configure SMTP in your environment:

- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_SECURE` (true/false)
- `SMTP_USER`
- `SMTP_PASS`
- `EMAIL_FROM`
- `LICENSE_SECRET`
- `VENMO_USERNAME`

If SMTP is not configured, the generated license will be logged on the server as a fallback.

## Venmo support
This starter site now includes a Venmo checkout flow: clicking "Buy this beat" opens a Venmo payment link in a new tab. Set `VENMO_USERNAME` in the environment to use your Venmo handle.

## Deployment

- **Automatic deploy:** A GitHub Actions workflow (`.github/workflows/deploy.yml`) deploys the `public/` folder to GitHub Pages on every push to `main`.
- **Custom domain:** A `CNAME` file was added to `public/` with the domain `www.djdiskrathcin.com` — GitHub Pages will use this as the site's custom domain.
- **DNS setup:** In your DNS provider, create a `CNAME` record for the `www` subdomain pointing to `f45t206.github.io` (your GitHub Pages host). If you also want the apex domain (`djdiskrathcin.com`) to redirect to `www`, set the provider's forwarding or add the recommended A records to GitHub Pages IPs.

After pushing these changes, open the repository's Settings → Pages to verify the Pages deployment and confirm the custom domain. DNS propagation can take up to 24 hours.
