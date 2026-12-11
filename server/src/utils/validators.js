const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d][\d\s()-]{6,18}\d$/;

export function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

export function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function isValidEmail(email) {
  return EMAIL_REGEX.test(cleanText(email));
}

export function isValidPhone(phone) {
  return PHONE_REGEX.test(cleanText(phone));
}
