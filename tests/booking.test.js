'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');

function createPage(endpoint, fetchRequest, submittedValues = {}) {
  const elements = new Map();
  const element = (selector) => {
    if (!elements.has(selector)) {
      elements.set(selector, {
        textContent: '',
        attributes: {},
        listeners: {},
        classList: { toggle() {}, remove() {} },
        addEventListener(event, callback) { this.listeners[event] = callback; },
        getAttribute(name) { return this.attributes[name] || null; },
        setAttribute(name, value) { this.attributes[name] = value; }
      });
    }
    return elements.get(selector);
  };

  const submitButton = { disabled: false };
  const appointmentDate = { min: '' };
  const serviceChoice = { value: '' };
  const serviceLinks = ['Box Braids', 'Knotless Braids'].map((service) => ({
    dataset: { bookingService: service },
    listeners: {},
    addEventListener(event, callback) { this.listeners[event] = callback; }
  }));
  const form = element('#booking-form');
  form.querySelector = (selector) => {
    if (selector === 'button[type="submit"]') return submitButton;
    if (selector === '#appointment-date') return appointmentDate;
    if (selector === '#service-choice') return serviceChoice;
    throw new Error(`Unexpected selector: ${selector}`);
  };
  form.reset = () => {};
  const document = {
    querySelector: element,
    querySelectorAll: (selector) => selector === '.service-card a[data-booking-service]' ? serviceLinks : []
  };
  class FormDataMock {
    get(name) { return submittedValues[name] || ''; }
  }
  const window = { ASSETA_BOOKING_ENDPOINT: endpoint };
  vm.runInNewContext(script, {
    window,
    document,
    FormData: FormDataMock,
    fetch: fetchRequest,
    Date,
    Intl,
    console: { error() {} }
  });

  return { form, formMessage: element('#form-message'), submitButton, serviceChoice, serviceLinks };
}

function submitEvent() {
  return { preventDefault() {} };
}

const testRequest = {
  name: 'Test Customer',
  phone: '718-555-0100',
  email: 'customer@example.com',
  service: 'Box Braids',
  appointmentDate: '2027-01-15',
  appointmentTime: '10:30',
  serviceAddress: '123 Test Street, Queens, NY 11432',
  desiredHairstyle: 'Medium box braids',
  braidSize: 'Medium',
  braidLength: 'Shoulder length',
  hasReferencePicture: 'No',
  customerQuestions: 'How long is the appointment?',
  notes: 'Test request only',
  website: ''
};

test('unconfigured form does not send data or display a success confirmation', async () => {
  let fetchCalls = 0;
  const page = createPage('', async () => {
    fetchCalls += 1;
    return { ok: true, status: 200, json: async () => ({ ok: true }) };
  }, testRequest);

  await page.form.listeners.submit(submitEvent());

  assert.equal(fetchCalls, 0);
  assert.match(page.formMessage.textContent, /not connected yet/i);
  assert.doesNotMatch(page.formMessage.textContent, /Thank you for choosing/);
});

test('successful delivery sends private fields and confirms only after the endpoint accepts', async () => {
  let resolveResponse;
  let sentPayload;
  const page = createPage('https://example.test/functions/v1/home-service-requests', async (_url, options) => {
    sentPayload = JSON.parse(options.body);
    return await new Promise((resolve) => { resolveResponse = resolve; });
  }, testRequest);

  const pendingSubmission = page.form.listeners.submit(submitEvent());
  assert.equal(page.submitButton.disabled, true);
  await page.form.listeners.submit(submitEvent());
  assert.equal(sentPayload.name, 'Test Customer');
  assert.equal(sentPayload.serviceAddress, testRequest.serviceAddress);
  assert.equal(sentPayload.desiredHairstyle, testRequest.desiredHairstyle);
  assert.equal(sentPayload.braidSize, testRequest.braidSize);
  assert.equal(sentPayload.braidLength, testRequest.braidLength);
  assert.equal(sentPayload.hasReferencePicture, testRequest.hasReferencePicture);
  assert.equal(sentPayload.customerQuestions, testRequest.customerQuestions);
  assert.equal(page.formMessage.textContent, 'Sending your request...');
  assert.doesNotMatch(page.formMessage.textContent, /Thank you for choosing/);

  resolveResponse({ ok: true, status: 200, json: async () => ({ ok: true }) });
  await pendingSubmission;
  assert.match(page.formMessage.textContent, /^Thank you for choosing Asseta Home Services!/);
  assert.equal(page.submitButton.disabled, false);
});

test('priced service card links select the requested service in the booking form', () => {
  const page = createPage('', async () => ({ ok: false, status: 503 }), testRequest);

  page.serviceLinks[0].listeners.click();
  assert.equal(page.serviceChoice.value, 'Box Braids');
  page.serviceLinks[1].listeners.click();
  assert.equal(page.serviceChoice.value, 'Knotless Braids');
});

test('failed delivery leaves the request unconfirmed and available for retry', async () => {
  const page = createPage('https://example.test/functions/v1/home-service-requests', async () => ({
    ok: false,
    status: 502,
    json: async () => ({ ok: false })
  }), testRequest);

  await page.form.listeners.submit(submitEvent());

  assert.match(page.formMessage.textContent, /couldn't send your request/i);
  assert.match(page.formMessage.textContent, /not confirmed/i);
  assert.equal(page.submitButton.disabled, false);
});
