# Asseta Home Services

This folder is the standalone public website for Asseta Home Services. Customers can view the public site without registration, login, or a password. The four hairstyle areas are placeholders for approved photos; the Black Queen hero artwork is an original illustration, not a photograph of Asseta or her work.

## Appointment requests and privacy

Online appointment requests are intentionally unavailable until a dedicated Asseta backend is configured and tested. The public page shows a disabled form preview outside any submitting form; its controls cannot accept information, and it has no service-address field. Customers can use the Call or Text choice, or open an editable email inquiry. Asseta personally confirms appointment availability and final pricing. Customers should share a private service address directly with Asseta only when she asks for it.

The independent backend source under `supabase/` is retained for future setup. It is designed to send requests through Resend, but it does not persist booking requests or prevent duplicate notifications and therefore does not meet the requirements for activation. Its migration stores only a short-lived HMAC of the requester's client IP for rate limiting. No backend, email sender, or notification delivery is currently configured for this site.

Before enabling online requests, configure a completely separate Asseta Supabase project. Do not connect this site to another business's project, database, or credentials. Implement private storage, duplicate prevention, secure delivery handling, and a working form submission path; verify appointment privacy and real notification delivery before claiming that online booking works.

## Payment information

The website lists Cash, Apple Pay, and Zelle as accepted payment methods. No payment links, handles, or account details are published.

Box Braids and Knotless Braids are listed at $150; this is not a guaranteed final price for every style. Final pricing depends on the hairstyle, size, length, and design requested. Asseta will confirm the exact price. Stitch Braids are listed as Contact for Price, and Cornrows as Prices Vary.

Before enabling online submission:

1. Create a dedicated Supabase project for Asseta Home Services and link this folder only to that project.
2. Implement and review private request storage, access controls, duplicate prevention, validation, spam protection, and delivery error handling. The existing email-only function is not sufficient.
3. Configure a verified email sender and server-side secrets; never put private keys or customer details in website files or public URLs.
4. Implement a public form that submits only to the dedicated secure endpoint.
5. Test private storage, failure paths, duplicate prevention, and a real notification delivered to `asseta197800@gmail.com` before enabling submission.

The public site is available at <https://ab00999.github.io/asseta-home-services/>. No dedicated Asseta Supabase project, Resend sender, API key, or booking endpoint is configured in this workspace. A real end-to-end delivery test cannot be performed yet, so the public site keeps online booking disabled and offers direct contact alternatives.

## Separate business-card files

The front/back previews, print PDFs, and standalone QR image are kept in the ignored local `print/` folder. The back card includes all four service prices and a note that Asseta personally confirms final pricing. The PDFs include 0.125-inch bleed and crop marks for a 3.5-by-2-inch trimmed card. The QR code is only on the card back; the Pages workflow does not publish print files or QR assets. The QR destination is the public website above. A physical phone scan should still be tested before printing.

## Local checks

Run the contact and privacy tests with `node --test tests/booking.test.js` from this folder. Open `index.html` in a browser or run a local static server to preview the page and responsive layout.

## GitHub Pages

The Pages workflow publishes `index.html`, `styles.css`, `script.js`, and the required website illustration/floral assets. It does not publish the Supabase setup, tests, print files, or this README. The workflow deploys on pushes to `main` and can also be run manually. Keep online booking disabled until the dedicated backend and notification delivery have been configured and tested.
