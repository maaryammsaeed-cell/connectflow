export const CATEGORIES = [
  "Clinic / Healthcare",
  "Salon / Spa",
  "Retail Store",
  "Restaurant / Cafe",
  "Real Estate",
  "Education",
  "Other",
];

export const COUNTRIES = [
  "Pakistan",
  "India",
  "UAE",
  "Saudi Arabia",
  "United Kingdom",
  "United States",
];

export const TIMEZONES = [
  "Asia/Karachi",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Europe/London",
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* WhatsApp number hamesha 10-digit local form me rakhte hain (e.g. 3001234567) */
export function normalizeWhatsapp(value) {
  const digits = String(value || "").replace(/\D/g, "");
  const local = digits.replace(/^92/, "").replace(/^0+/, "");
  return local.slice(-10);
}

export function validateStep1(business = {}) {
  const errors = {};

  const name = String(business.name || "").trim();
  if (!name) errors.name = "Business name is required.";
  else if (name.length < 2) errors.name = "Business name is too short.";
  else if (name.length > 80) errors.name = "Business name must be under 80 characters.";

  if (!CATEGORIES.includes(business.category)) {
    errors.category = "Please select a valid category.";
  }

  if (!EMAIL_RE.test(String(business.email || "").trim().toLowerCase())) {
    errors.email = "Enter a valid email address.";
  }

  const phone = String(business.phone || "").replace(/\D/g, "");
  if (phone.length < 10 || phone.length > 15) {
    errors.phone = "Enter a valid phone number (10-15 digits).";
  }

  if (!String(business.address || "").trim()) {
    errors.address = "Business address is required.";
  }

  if (!String(business.city || "").trim()) errors.city = "City is required.";

  if (!COUNTRIES.includes(business.country)) {
    errors.country = "Please select a valid country.";
  }

  if (!TIMEZONES.includes(business.timezone)) {
    errors.timezone = "Please select a valid time zone.";
  }

  const website = String(business.website || "").trim();
  if (website && !/^https?:\/\/.+\..+/.test(website)) {
    errors.website = "Website must start with http:// or https://";
  }

  return errors;
}

export function validateStep2(business = {}) {
  const errors = {};

  if (!business.businessType) errors.businessType = "Please select a business type.";
  if (!business.employees) errors.employees = "Please select number of employees.";
  if (!business.branches) errors.branches = "Please select number of branches.";

  const year = String(business.yearEstablished || "").trim();
  if (year) {
    const parsed = Number(year);
    const currentYear = new Date().getFullYear();
    if (!Number.isInteger(parsed) || parsed < 1900 || parsed > currentYear) {
      errors.yearEstablished = `Enter a year between 1900 and ${currentYear}.`;
    }
  }

  const services = Array.isArray(business.services) ? business.services : [];
  if (services.length === 0) errors.services = "Add at least one primary service.";
  else if (services.length > 10) errors.services = "Maximum 10 services allowed.";
  else if (services.some((service) => String(service).trim().length < 2)) {
    errors.services = "Each service must be at least 2 characters.";
  }

  const workingDays = Array.isArray(business.workingDays) ? business.workingDays : [];
  if (workingDays.length === 0) errors.workingDays = "Select at least one working day.";

  if (!business.openTime || !business.closeTime) {
    errors.businessHours = "Set open and close time.";
  } else if (business.openTime >= business.closeTime) {
    errors.businessHours = "Closing time must be after opening time.";
  }

  if (String(business.description || "").length > 500) {
    errors.description = "Description must be under 500 characters.";
  }

  return errors;
}

export function validateStep3(business = {}) {
  const errors = {};
  const number = normalizeWhatsapp(business.whatsappNumber);

  if (!String(business.whatsappNumber || "").trim()) {
    errors.whatsappNumber = "WhatsApp number is required.";
  } else if (!/^3\d{9}$/.test(number)) {
    errors.whatsappNumber = "Enter a valid mobile number, e.g. 3001234567.";
  }

  return errors;
}

export function validateStep(step, business) {
  if (step === 1) return validateStep1(business);
  if (step === 2) return validateStep2(business);
  return validateStep3(business);
}
