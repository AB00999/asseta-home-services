const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector("#site-nav");
const bookingForm = document.querySelector("#booking-form");
const formMessage = document.querySelector("#form-message");
const submitButton = bookingForm.querySelector('button[type="submit"]');
const appointmentDate = bookingForm.querySelector("#appointment-date");
const serviceChoice = bookingForm.querySelector("#service-choice");
const BOOKING_ENDPOINT = window.ASSETA_BOOKING_ENDPOINT || "";
const SUCCESS_MESSAGE = "Thank you for choosing Asseta Home Services! Your appointment request has been received. We will contact you to confirm availability.";
let isSubmitting = false;

document.querySelector("#current-year").textContent = new Date().getFullYear();
appointmentDate.min = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
}).format(new Date());

menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  siteNav.classList.toggle("is-open", !isOpen);
});

siteNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    menuToggle.setAttribute("aria-expanded", "false");
    siteNav.classList.remove("is-open");
  }
});

document.querySelectorAll(".service-card a[data-booking-service]").forEach((link) => {
  link.addEventListener("click", () => {
    serviceChoice.value = link.dataset.bookingService;
  });
});

bookingForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (isSubmitting) return;

  if (!BOOKING_ENDPOINT) {
    formMessage.textContent = "Online requests are not connected yet. Please call 718-902-0680 or email asseta197800@gmail.com.";
    return;
  }

  isSubmitting = true;
  submitButton.disabled = true;
  formMessage.textContent = "Sending your request...";
  const formData = new FormData(bookingForm);
  const payload = {
    name: formData.get("name"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    service: formData.get("service"),
    appointmentDate: formData.get("appointmentDate"),
    appointmentTime: formData.get("appointmentTime"),
    serviceAddress: formData.get("serviceAddress"),
    desiredHairstyle: formData.get("desiredHairstyle"),
    braidSize: formData.get("braidSize"),
    braidLength: formData.get("braidLength"),
    hasReferencePicture: formData.get("hasReferencePicture"),
    customerQuestions: formData.get("customerQuestions"),
    notes: formData.get("notes"),
    website: formData.get("website")
  };

  try {
    const response = await fetch(BOOKING_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || result?.ok !== true) {
      throw new Error(`Request endpoint returned ${response.status}`);
    }

    formMessage.textContent = SUCCESS_MESSAGE;
    bookingForm.reset();
    appointmentDate.min = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/New_York",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date());
  } catch (error) {
    console.error("Home service request could not be delivered.", error);
    formMessage.textContent = "We couldn't send your request. Please try again or call 718-902-0680. Your appointment is not confirmed.";
  } finally {
    isSubmitting = false;
    submitButton.disabled = false;
  }
});
