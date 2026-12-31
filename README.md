# Asseta Home Services

This folder is the standalone public website for Asseta Home Services. Customers can view the public site without registration, login, or a password. The four hairstyle areas are placeholders for approved photos; the Black Queen hero artwork is an original illustration, not a photograph of Asseta or her work.

## Appointment requests and privacy

The Home Appointments section embeds the published [Tally appointment request form](https://tally.so/r/rDVpN2), with a direct link as a fallback. Tally's widget adjusts the form height to its contents; if the widget cannot load, the form retains a fixed-height scrolling fallback. Tally hosts the form and handles submissions and notification settings; the website does not send requests through the Supabase code in this repository. Customers can also use the Call or Text choice, or open an editable email inquiry. Asseta personally confirms appointment availability and final pricing. Customers should share a private service address directly with Asseta only when she asks for it.

The independent backend source under `supabase/` is retained for possible future use and is not connected to the website. Do not connect this site to another business's project, database, or credentials. Any future replacement for Tally needs private request storage, access controls, duplicate prevention, secure delivery handling, and end-to-end testing before activation.

## Payment information

The website lists Cash, Apple Pay, and Zelle as accepted payment methods. No payment links, handles, or account details are published.

Box Braids and Knotless Braids are listed at $150; this is not a guaranteed final price for every style. Final pricing depends on the hairstyle, size, length, and design requested. Asseta will confirm the exact price. Stitch Braids are listed as Contact for Price, and Cornrows as Prices Vary.

The public site is available at <https://ab00999.github.io/asseta-home-services/>. The Tally form's owner manages its questions, confirmation, and notification recipient in Tally; changes there can affect the embedded form. Do not place customer details or private credentials in website files or public URLs.

## Separate business-card files

The front/back previews, print PDFs, and standalone QR image are kept in the ignored local `print/` folder. The back card includes all four service prices and a note that Asseta personally confirms final pricing. The PDFs include 0.125-inch bleed and crop marks for a 3.5-by-2-inch trimmed card. The QR code is only on the card back; the Pages workflow does not publish print files or QR assets. The QR destination is the public website above. A physical phone scan should still be tested before printing.

## Local checks

Run the contact and privacy tests with `node --test tests/booking.test.js` from this folder. Open `index.html` in a browser or run a local static server to preview the page and responsive layout. The mobile header scrolls with the page to keep appointment fields unobstructed; the desktop header remains sticky.

## GitHub Pages

The Pages workflow publishes `index.html`, `styles.css`, `script.js`, and the required website illustration/floral assets. It does not publish the Supabase setup, tests, print files, or this README. The workflow deploys on pushes to `main` and can also be run manually.
