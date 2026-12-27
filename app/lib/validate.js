export const MIN_PASSWORD_LENGTH = 8;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OTP_RE = /^\d{6}$/;

export const PASSWORD_RULES = [
  {
    key: "length",
    label: `At least ${MIN_PASSWORD_LENGTH} characters`,
    test: (value) => value.length >= MIN_PASSWORD_LENGTH,
  },
  {
    key: "uppercase",
    label: "One uppercase letter (A-Z)",
    test: (value) => /[A-Z]/.test(value),
  },
  {
    key: "lowercase",
    label: "One lowercase letter (a-z)",
    test: (value) => /[a-z]/.test(value),
  },
  {
    key: "number",
    label: "One number (0-9)",
    test: (value) => /\d/.test(value),
  },
  {
    key: "special",
    label: "One special character (!@#$%^&*)",
    test: (value) => /[^A-Za-z0-9\s]/.test(value),
  },
  {
    key: "spaces",
    label: "No spaces",
    test: (value) => !/\s/.test(value),
  },
];

export function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

export function isValidEmail(value) {
  return EMAIL_RE.test(normalizeEmail(value));
}

export function validateEmail(value) {
  const email = normalizeEmail(value);
  if (!email) return "Work email is required.";
  if (email.length > 254) return "Email address is too long.";
  if (!isValidEmail(email)) return "Please enter a valid email address.";
  return "";
}

export function validateName(value) {
  const name = String(value || "").trim();
  if (!name) return "Full name is required.";
  if (name.length < 2) return "Full name must be at least 2 characters.";
  if (name.length > 80) return "Full name must be under 80 characters.";
  return "";
}

export function getPasswordChecks(value) {
  const password = String(value || "");
  return PASSWORD_RULES.map((rule) => ({
    key: rule.key,
    label: rule.label,
    passed: password.length > 0 && rule.test(password),
  }));
}

export function validatePassword(value) {
  const password = String(value || "");

  if (!password) return "Password is required.";
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must include at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must include at least one lowercase letter.";
  }
  if (!/\d/.test(password)) {
    return "Password must include at least one number.";
  }
  if (!/[^A-Za-z0-9\s]/.test(password)) {
    return "Password must include at least one special character.";
  }
  if (/\s/.test(password)) {
    return "Password must not contain spaces.";
  }
  return "";
}

export function isValidPassword(value) {
  return validatePassword(value) === "";
}

export function isValidOtp(value) {
  return OTP_RE.test(String(value || "").trim());
}
