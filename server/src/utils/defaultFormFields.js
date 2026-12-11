import { cleanText, isValidEmail, isValidPhone } from "./validators.js";

export const VALID_FIELD_TYPES = new Set([
  "SHORT_TEXT",
  "LONG_TEXT",
  "EMAIL",
  "PHONE",
  "NUMBER",
  "DROPDOWN",
  "RADIO",
  "CHECKBOX",
  "DATE",
  "FILE",
]);

export const OPTION_FIELD_TYPES = new Set(["DROPDOWN", "RADIO", "CHECKBOX"]);

export function toFieldKey(label, usedKeys = new Set()) {
  const base =
    cleanText(label)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "field";

  let candidate = base;
  let counter = 2;
  while (usedKeys.has(candidate)) {
    candidate = `${base}_${counter}`;
    counter += 1;
  }
  usedKeys.add(candidate);
  return candidate;
}

export function buildDefaultFormFields() {
  return [
    {
      label: "Full Name",
      fieldKey: "full_name",
      type: "SHORT_TEXT",
      placeholder: "Enter your full name",
      required: true,
      options: null,
      validationRules: null,
      order: 0,
    },
    {
      label: "Email Address",
      fieldKey: "email",
      type: "EMAIL",
      placeholder: "you@example.com",
      required: true,
      options: null,
      validationRules: null,
      order: 1,
    },
    {
      label: "Phone Number",
      fieldKey: "phone",
      type: "PHONE",
      placeholder: "+91 98765 43210",
      required: false,
      options: null,
      validationRules: null,
      order: 2,
    },
  ];
}

export function validateDynamicResponses(formFields, rawResponses = {}) {
  const errors = {};
  const cleanedResponses = {};

  for (const field of formFields) {
    const rawValue = rawResponses?.[field.fieldKey];
    const rules = field.validationRules || {};

    if (field.type === "CHECKBOX") {
      const selected = Array.isArray(rawValue)
        ? rawValue.map((v) => cleanText(String(v))).filter(Boolean)
        : [];
      const allowed = new Set(Array.isArray(field.options) ? field.options : []);

      if (field.required && selected.length === 0) {
        errors[field.fieldKey] = `${field.label} is required`;
        continue;
      }

      const invalidOption = selected.find((item) => !allowed.has(item));
      if (invalidOption) {
        errors[field.fieldKey] = `Invalid selection for ${field.label}`;
        continue;
      }

      cleanedResponses[field.fieldKey] = selected;
      continue;
    }

    const strVal =
      rawValue === undefined || rawValue === null ? "" : String(rawValue).trim();

    if (field.required && !strVal) {
      errors[field.fieldKey] = `${field.label} is required`;
      continue;
    }

    if (!strVal) {
      cleanedResponses[field.fieldKey] = "";
      continue;
    }

    if (field.type === "EMAIL" && !isValidEmail(strVal)) {
      errors[field.fieldKey] = "Please enter a valid email address";
      continue;
    }

    if (field.type === "PHONE" && !isValidPhone(strVal)) {
      errors[field.fieldKey] = "Please enter a valid phone number";
      continue;
    }

    if (field.type === "NUMBER") {
      const num = Number(strVal);
      if (Number.isNaN(num)) {
        errors[field.fieldKey] = `${field.label} must be a valid number`;
        continue;
      }
      if (typeof rules.min === "number" && num < rules.min) {
        errors[field.fieldKey] = `${field.label} must be at least ${rules.min}`;
        continue;
      }
      if (typeof rules.max === "number" && num > rules.max) {
        errors[field.fieldKey] = `${field.label} must be at most ${rules.max}`;
        continue;
      }
      cleanedResponses[field.fieldKey] = num;
      continue;
    }

    if (field.type === "DATE") {
      const parsed = new Date(strVal);
      if (Number.isNaN(parsed.getTime())) {
        errors[field.fieldKey] = `Please enter a valid date for ${field.label}`;
        continue;
      }
    }

    if (field.type === "DROPDOWN" || field.type === "RADIO") {
      const allowed = new Set(Array.isArray(field.options) ? field.options : []);
      if (!allowed.has(strVal)) {
        errors[field.fieldKey] = `Please select a valid option for ${field.label}`;
        continue;
      }
    }

    if (field.type === "SHORT_TEXT" || field.type === "LONG_TEXT") {
      if (typeof rules.minLength === "number" && strVal.length < rules.minLength) {
        errors[field.fieldKey] = `${field.label} must be at least ${rules.minLength} characters`;
        continue;
      }
      if (typeof rules.maxLength === "number" && strVal.length > rules.maxLength) {
        errors[field.fieldKey] = `${field.label} must be at most ${rules.maxLength} characters`;
        continue;
      }
    }

    if (field.type === "FILE") {
      const isSafeUrl =
        strVal.startsWith("/uploads/") ||
        strVal.startsWith("https://") ||
        strVal.startsWith("http://");
      if (!isSafeUrl) {
        errors[field.fieldKey] = `Please upload a valid file for ${field.label}`;
        continue;
      }
    }

    cleanedResponses[field.fieldKey] = strVal;
  }

  return { errors, cleanedResponses };
}
