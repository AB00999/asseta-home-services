'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const script = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const styles = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const workflow = fs.readFileSync(path.join(root, '.github', 'workflows', 'deploy-pages.yml'), 'utf8');

function createElement(tagName = 'DIV') {
  const listeners = {};
  const attributes = {};
  const classes = new Set();
  return {
    tagName,
    listeners,
    attributes,
    textContent: '',
    focused: false,
    addEventListener(name, callback) { listeners[name] = callback; },
    getAttribute(name) { return attributes[name] || null; },
    setAttribute(name, value) { attributes[name] = value; },
    focus() { this.focused = true; },
    classList: {
      toggle(name, force) {
        if (force) classes.add(name);
        else classes.delete(name);
      },
      remove(name) { classes.delete(name); },
      contains(name) { return classes.has(name); }
    },
    closest(selector) { return selector === 'a' && tagName === 'A' ? this : null; }
  };
}

function createPage(clipboard = { writeText: async () => {} }) {
  const elements = new Map();
  const getElement = (selector) => {
    if (!elements.has(selector)) elements.set(selector, createElement());
    return elements.get(selector);
  };

  const menuToggle = getElement('.menu-toggle');
  menuToggle.attributes['aria-expanded'] = 'false';
  const siteNav = getElement('#site-nav');
  const closeButton = getElement('.contact-dialog-close');
  const contactDialog = getElement('#contact-dialog');
  contactDialog.querySelector = (selector) => {
    assert.equal(selector, '.contact-dialog-close');
    return closeButton;
  };
  contactDialog.showModal = () => { contactDialog.isOpen = true; };
  contactDialog.close = () => {
    contactDialog.isOpen = false;
    contactDialog.listeners.close();
  };

  const phoneLink = createElement('A');
  const contactButton = createElement('BUTTON');
  const contactTriggers = [phoneLink, contactButton];
  const document = {
    querySelector: getElement,
    querySelectorAll: (selector) => selector === '[data-open-contact]' ? contactTriggers : []
  };
  const navigator = clipboard ? { clipboard } : {};
  vm.runInNewContext(script, { document, navigator, Date, console: { error() {} } });
  return { elements, menuToggle, siteNav, contactDialog, closeButton, phoneLink, contactButton };
}

test('appointment section embeds the published Tally form with a direct fallback', () => {
  const booking = html.match(/<section class="booking section-wrap"[\s\S]*?<\/section>/);
  assert.ok(booking);
  assert.match(booking[0], /<iframe[^>]+src="https:\/\/tally\.so\/embed\/2jLzJD\?hideTitle=1&amp;dynamicHeight=1"[^>]+title="Asseta Home Services appointment request form"[^>]+height="1100"/);
  assert.match(html, /<script src="https:\/\/tally\.so\/widgets\/embed\.js" defer onload="Tally\.loadEmbeds\(\)"><\/script>/);
  assert.match(booking[0], /href="https:\/\/tally\.so\/r\/2jLzJD"[^>]*>Open the appointment request form/);
  assert.doesNotMatch(html, /rDVpN2/);
  for (const price of ['Box Braids: \\$150', 'Knotless Braids: \\$150', 'Stitch Braids: Contact for Price', 'Cornrows: Prices Vary']) {
    assert.equal((booking[0].match(new RegExp(price, 'g')) || []).length, 1);
  }
  assert.equal((booking[0].match(/class="booking-card"/g) || []).length, 1);
  assert.equal((booking[0].match(/no account needed/gi) || []).length, 1);
  assert.match(booking[0], /Your information is used only to respond to your appointment request/i);
  assert.match(booking[0], /Asseta will request your service address privately/i);
  assert.match(booking[0], /href="tel:\+17189020680" data-open-contact>718-902-0680/);
  assert.match(booking[0], /href="mailto:asseta197800@gmail\.com\?subject=[^"]+"[^>]*>asseta197800@gmail\.com/);
  assert.doesNotMatch(html, /online appointment requests are not available|form preview below is disabled/i);
});

test('contact choices require an explicit action and offer the correct call and suggested text links', () => {
  assert.match(html, /HOW WOULD YOU LIKE TO CONTACT ASSETA\?/);
  assert.match(html, /href="tel:\+17189020680">CALL NOW/);
  const smsHref = html.match(/href="(sms:\+17189020680\?body=[^"]+)">SEND A TEXT/);
  assert.ok(smsHref, 'text button has an SMS link');
  const smsMessage = decodeURIComponent(smsHref[1].split('body=')[1]);
  assert.equal(smsMessage, "Hello Asseta! I'm interested in your home braiding services. I would like to ask about hairstyles, pricing, and appointment availability.");
  assert.match(script, /contactDialog\.showModal\(\)/);
});

test('email buttons open an editable inquiry composer without a private address in its URL', () => {
  const mailto = html.match(/href="(mailto:asseta197800@gmail\.com\?subject=[^"]+)"[^>]*>Email Asseta/);
  assert.ok(mailto, 'email button has a prefilled mailto link');
  const address = mailto[1].split('?')[0];
  const query = new URLSearchParams(mailto[1].split('?')[1].replaceAll('&amp;', '&'));
  assert.equal(address, 'mailto:asseta197800@gmail.com');
  assert.equal(query.get('subject'), 'Asseta Home Services - Appointment Inquiry');
  assert.match(query.get('body'), /Full name:/);
  assert.match(query.get('body'), /Braiding service:/);
  assert.match(query.get('body'), /Preferred date:/);
  assert.match(query.get('body'), /Preferred braid size:/);
  assert.match(query.get('body'), /Describe your preferred hairstyle:/);
  assert.match(query.get('body'), /Asseta will personally confirm availability and final pricing/);
  assert.doesNotMatch(query.get('body'), /service address/i);
  assert.match(html, /id="copy-email"/);
});

test('opening a phone contact choice opens the dialog instead of immediately calling', () => {
  const page = createPage();
  let wasPrevented = false;
  page.phoneLink.listeners.click({ preventDefault() { wasPrevented = true; } });
  assert.equal(wasPrevented, true);
  assert.equal(page.contactDialog.isOpen, true);
  assert.equal(page.closeButton.focused, true);
});

test('closing contact choices returns focus to the opener', () => {
  const page = createPage();
  page.contactButton.listeners.click({ preventDefault() {} });
  page.closeButton.listeners.click();
  assert.equal(page.contactDialog.isOpen, false);
  assert.equal(page.contactButton.focused, true);
});

test('Escape closes contact choices and restores focus', () => {
  const page = createPage();
  page.phoneLink.listeners.click({ preventDefault() {} });
  let wasPrevented = false;
  page.contactDialog.listeners.keydown({ key: 'Escape', preventDefault() { wasPrevented = true; } });
  assert.equal(wasPrevented, true);
  assert.equal(page.contactDialog.isOpen, false);
  assert.equal(page.phoneLink.focused, true);
});

test('mobile navigation toggles accessibly and closes after selecting a link', () => {
  const page = createPage();
  page.menuToggle.listeners.click();
  assert.equal(page.menuToggle.getAttribute('aria-expanded'), 'true');
  assert.equal(page.menuToggle.getAttribute('aria-label'), 'Close main navigation');
  assert.equal(page.siteNav.classList.contains('is-open'), true);

  page.siteNav.listeners.click({ target: { closest: (selector) => selector === 'a' ? {} : null } });
  assert.equal(page.menuToggle.getAttribute('aria-expanded'), 'false');
  assert.equal(page.siteNav.classList.contains('is-open'), false);
});

test('mobile header scrolls with the page instead of covering appointment fields', () => {
  assert.match(styles, /@media \(max-width: 980px\) \{\s*\.site-header \{ position: relative; \}/);
});

test('email address copy control reports success or a usable manual fallback', async () => {
  const copied = [];
  const page = createPage({ writeText: async (value) => { copied.push(value); } });
  await page.elements.get('#copy-email').listeners.click();
  assert.deepEqual(copied, ['asseta197800@gmail.com']);
  assert.equal(page.elements.get('#email-copy-status').textContent, 'Email address copied.');

  const unavailablePage = createPage(null);
  await unavailablePage.elements.get('#copy-email').listeners.click();
  assert.match(unavailablePage.elements.get('#email-copy-status').textContent, /select the email address above/i);
});

test('phone copy control copies the business number or explains the manual fallback', async () => {
  const copied = [];
  const page = createPage({ writeText: async (value) => { copied.push(value); } });
  await page.elements.get('#copy-phone').listeners.click();
  assert.deepEqual(copied, ['718-902-0680']);
  assert.equal(page.elements.get('#phone-copy-status').textContent, 'Phone number copied.');

  const unavailablePage = createPage(null);
  await unavailablePage.elements.get('#copy-phone').listeners.click();
  assert.match(unavailablePage.elements.get('#phone-copy-status').textContent, /select the phone number above/i);

  const rejectedPage = createPage({ writeText: async () => { throw new Error('Clipboard permission denied'); } });
  await rejectedPage.elements.get('#copy-phone').listeners.click();
  assert.match(rejectedPage.elements.get('#phone-copy-status').textContent, /select the phone number above/i);
});

test('homepage uses the Black Queen illustration without the previous caption or artwork', () => {
  assert.match(html, /src="assets\/asseta-black-queen\.png"/);
  assert.match(html, /alt="Illustration of an adult Black woman facing right with long black box braids/);
  assert.doesNotMatch(html, /asseta-hero-illustration\.png|A little beauty inspiration/i);
});

test('services, prices, payment methods, and brand identity match the approved business details', () => {
  for (const service of ['Box Braids', 'Knotless Braids', 'Stitch Braids', 'Cornrows']) assert.match(html, new RegExp(service));
  assert.equal((html.match(/class="service-price">\$150<\/p>/g) || []).length, 2);
  assert.doesNotMatch(html, /\band\s+up\b/i);
  assert.match(html, /Pricing depends on your preferred box braid style, size, length, and design\. Contact Asseta for your exact price\./);
  assert.match(html, /Final pricing depends on the knotless braid style, size, length, and details requested\. Contact Asseta to discuss your preferred hairstyle and confirm the price\./);
  assert.match(html, /Final pricing depends on the hairstyle, size, length, and design requested\. Asseta will confirm your exact price\./i);
  assert.doesNotMatch(html, /\$200/);
  assert.match(html, /Contact for Price/);
  assert.match(html, /Prices Vary/);
  assert.match(html, /Cash<\/span><span>Apple Pay<\/span><span>Zelle<\/span>/);
  assert.match(html, /Instagram: Asseta Kabore/);
  assert.doesNotMatch(html, /Aisha Hair Salon|Asseta Hair Salon|Square|\bLocs\b|\bWigs\b|Natural Hair/i);
  assert.doesNotMatch(html, /SCAN TO BOOK|Asseta-Home-Services-QR/);
});

test('Pages deploys the illustration assets without publishing print files or the business-card QR', () => {
  assert.match(workflow, /mkdir -p _site\/assets/);
  assert.match(workflow, /cp assets\/asseta-black-queen\.png assets\/floral-sprig\.svg assets\/floral-accent\.svg _site\/assets\//);
  assert.doesNotMatch(workflow, /cp -R assets|print\/|Asseta-Home-Services-QR/);
});
