# Asseta Home Services

This folder is the standalone public website for Asseta Home Services. Customers can view the public site without registration, login, or a password. The four hairstyle areas are placeholders for approved photos; the Black Queen hero artwork is an original illustration, not a photograph of Asseta or her work.

## Appointment requests and privacy

Online appointment requests are intentionally unavailable until a dedicated Asseta backend is configured and tested. The public page has no appointment form, does not collect customer information or home addresses, and does not claim that a request was submitted. Customers can use the Call or Text choice, or open an editable email inquiry. Asseta personally confirms appointment availability and final pricing. Customers should share a private service address directly with Asseta only when she asks for it.

The independent backend source under `supabase/` is retained for future setup. It sends requests to Asseta's business email through Resend. Customer details and home addresses are not inserted into a public table; the only database record is a short-lived HMAC of the requester's Cloudflare-provided client IP for rate limiting. The function validates requests, checks a honeypot, rate-limits to five per IP per 15 minutes, and only returns success after the email provider accepts the notification. No backend, email sender, or notification delivery is currently configured for this site.

Before restoring an online request form, configure a completely separate Asseta Supabase project. Do not connect this site to another business's project, database, or credentials. Test real notification delivery and appointment privacy before claiming that online booking works.

## Payment information

The website lists Cash, Apple Pay, and Zelle as accepted payment methods. No payment links, handles, or account details are published.

Box Braids and Knotless Braids are listed at $150; this is not a guaranteed final price for every style. Box braid pricing depends on the preferred style, size, length, and design; some styles may cost $150, while others may cost $200 or a different amount. Knotless braid pricing depends on the style, size, length, and requested details. Asseta personally confirms the exact final price. Stitch Braids are listed as Contact for Price, and Cornrows as Prices Vary.

Before enabling online submission:

1. Create a dedicated Supabase project for Asseta Home Services and link this folder only to that project.
2. Apply the migration with `supabase db push`.
3. Configure the Supabase function secrets `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `ASSETA_ALLOWED_ORIGIN`, and `RATE_LIMIT_PEPPER`. Use a verified Resend sender, the final public website origin, and a fresh random pepper. Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to the function; never put the service-role key in website files.
4. Deploy `home-service-requests` with `supabase functions deploy home-service-requests`.
5. Implement a public form that sends details only to the dedicated endpoint, and ensure customer data is not placed in a public URL or public database table.
6. Submit a clearly identified test request and verify it arrives at `asseta197800@gmail.com` before announcing online booking as available.

The public site is available at <https://ab00999.github.io/asseta-home-services/>. No dedicated Asseta Supabase project, Resend sender, API key, or booking endpoint is configured in this workspace. A real end-to-end delivery test cannot be performed yet, so the public site keeps online booking disabled and offers direct contact alternatives.

## Separate business-card files

The front/back previews, print PDFs, and standalone QR image are kept in the ignored local `print/` folder. The back card includes all four service prices and a note that Asseta personally confirms final pricing. The PDFs include 0.125-inch bleed and crop marks for a 3.5-by-2-inch trimmed card. The QR code is only on the card back; the Pages workflow does not publish print files or QR assets. The QR destination is the public website above. A physical phone scan should still be tested before printing.

## Local checks

Run the contact and privacy tests with `node --test tests/booking.test.js` from this folder. Open `index.html` in a browser or run a local static server to preview the page and responsive layout.

## GitHub Pages

The Pages workflow publishes `index.html`, `styles.css`, `script.js`, and the required website illustration/floral assets. It does not publish the Supabase setup, tests, print files, or this README. The workflow deploys on pushes to `main` and can also be run manually. Keep online booking disabled until the dedicated backend and notification delivery have been configured and tested.
