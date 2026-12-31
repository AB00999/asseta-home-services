const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector("#site-nav");
const contactDialog = document.querySelector("#contact-dialog");
const closeContactButton = contactDialog.querySelector(".contact-dialog-close");
const copyEmailButton = document.querySelector("#copy-email");
const copyEmailStatus = document.querySelector("#email-copy-status");
const copyPhoneButton = document.querySelector("#copy-phone");
const copyPhoneStatus = document.querySelector("#phone-copy-status");
const EMAIL_ADDRESS = "asseta197800@gmail.com";
const PHONE_NUMBER = "718-902-0680";
let lastContactTrigger = null;

document.querySelector("#current-year").textContent = new Date().getFullYear();

menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Open main navigation" : "Close main navigation");
  siteNav.classList.toggle("is-open", !isOpen);
});

siteNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open main navigation");
    siteNav.classList.remove("is-open");
  }
});

document.querySelectorAll("[data-open-contact]").forEach((trigger) => {
  trigger.addEventListener("click", (event) => {
    if (typeof contactDialog.showModal !== "function") return;
    if (trigger.tagName === "A") event.preventDefault();
    lastContactTrigger = trigger;
    contactDialog.showModal();
    closeContactButton.focus();
  });
});

closeContactButton.addEventListener("click", () => contactDialog.close());

contactDialog.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    contactDialog.close();
  }
});

contactDialog.addEventListener("click", (event) => {
  if (event.target === contactDialog) contactDialog.close();
});

contactDialog.addEventListener("close", () => {
  if (lastContactTrigger) lastContactTrigger.focus();
});

async function copyContactDetail(value, status, description) {
  if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
    status.textContent = `Copy isn't available here. Select the ${description} above to copy it.`;
    return;
  }

  try {
    await navigator.clipboard.writeText(value);
    status.textContent = `${description[0].toUpperCase()}${description.slice(1)} copied.`;
  } catch (error) {
    console.error(`The ${description} could not be copied.`, error);
    status.textContent = `Copy wasn't available. Select the ${description} above to copy it.`;
  }
}

copyEmailButton.addEventListener("click", () => copyContactDetail(EMAIL_ADDRESS, copyEmailStatus, "email address"));
copyPhoneButton.addEventListener("click", () => copyContactDetail(PHONE_NUMBER, copyPhoneStatus, "phone number"));
