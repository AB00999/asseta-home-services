# Asseta Home Services

This folder is the standalone public website for Asseta Home Services. The homepage, services, contact details, and request form do not require customer registration, login, or a password. The four hairstyle areas are placeholders for approved photos.

## Booking request delivery

The form is intentionally not connected yet. Until `window.ASSETA_BOOKING_ENDPOINT` in `script.js` is set to a deployed endpoint, submitting the form displays a call/email fallback and does not claim that a request was sent.

The independent backend under `supabase/` sends the request to Asseta's business email through Resend. Customer details and the home address are not inserted into a public table; the only database record is a short-lived HMAC of the requester's Cloudflare-provided client IP for rate limiting. The function has no customer-auth requirement, validates requests, checks a honeypot, rate-limits to five per IP per 15 minutes, and only returns success after the email provider accepts the notification. Asseta reviews and responds to requests; no appointment is automatically accepted.

The form does not accept picture uploads. Customers who have a hairstyle reference picture are asked to share it with Asseta directly by phone or email.

## Payment information

The website lists Cash, Apple Pay, and Zelle as accepted payment methods. No payment links, handles, or account details are published.

Do not link this project to the Supabase project used by the separate studio portal. Before enabling online submission:

1. Create a dedicated Supabase project for Asseta Home Services and link this folder to that project.
2. Apply the migration with `supabase db push`.
3. Configure the Supabase function secrets `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `ASSETA_ALLOWED_ORIGIN`, and `RATE_LIMIT_PEPPER`. Use a verified Resend sender, the final public website origin, and a fresh random pepper. Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to the function; never put the service-role key in website files.
4. Deploy `home-service-requests` with `supabase functions deploy home-service-requests`.
5. Set `window.ASSETA_BOOKING_ENDPOINT` in `script.js` to `https://<project-ref>.supabase.co/functions/v1/home-service-requests`. The URL is public configuration, not a secret.
6. Submit a clearly identified test request and verify it arrives at `asseta197800@gmail.com` before announcing online booking as available.

The public site is available at <https://ab00999.github.io/asseta-home-services/>. No dedicated Asseta Supabase project was found in the connected project list, and no Resend sender, API key, or booking endpoint is configured in this workspace. A real end-to-end delivery test cannot be performed yet. The page deliberately does not show the success message while this configuration is missing.

## Local checks

Run the request-form tests with `node --test tests/booking.test.js` from this folder. Open `index.html` in a browser to preview the public page and responsive form layout.

## GitHub Pages

The Pages workflow publishes only `index.html`, `styles.css`, and `script.js`; it does not publish the Supabase setup, tests, or this README. The workflow deploys on pushes to `main` and can also be run manually. Keep online booking disabled until the dedicated backend and notification delivery have been configured and tested.
