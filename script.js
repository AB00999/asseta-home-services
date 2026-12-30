const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector("#site-nav");
const contactDialog = document.querySelector("#contact-dialog");
const closeContactButton = contactDialog.querySelector(".contact-dialog-close");
const copyEmailButton = document.querySelector("#copy-email");
const copyEmailStatus = document.querySelector("#email-copy-status");
const EMAIL_ADDRESS = "asseta197800@gmail.com";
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

copyEmailButton.addEventListener("click", async () => {
  if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
    copyEmailStatus.textContent = "Copy isn't available here. Select the email address above to copy it.";
    return;
  }

  try {
    await navigator.clipboard.writeText(EMAIL_ADDRESS);
    copyEmailStatus.textContent = "Email address copied.";
  } catch (error) {
    console.error("Email address could not be copied.", error);
    copyEmailStatus.textContent = "Copy wasn't available. Select the email address above to copy it.";
  }
});
