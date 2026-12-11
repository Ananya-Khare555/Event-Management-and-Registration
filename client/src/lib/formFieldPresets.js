export const FIELD_TYPES = [
  { value: "SHORT_TEXT", label: "Short Text" },
  { value: "LONG_TEXT", label: "Long Text" },
  { value: "EMAIL", label: "Email" },
  { value: "PHONE", label: "Phone" },
  { value: "NUMBER", label: "Number" },
  { value: "DROPDOWN", label: "Dropdown" },
  { value: "RADIO", label: "Radio Buttons" },
  { value: "CHECKBOX", label: "Checkboxes" },
  { value: "DATE", label: "Date" },
  { value: "FILE", label: "File Upload (PDF / Image)" },
];

export const OPTION_TYPES = new Set(["DROPDOWN", "RADIO", "CHECKBOX"]);

export const QUICK_ADD_PRESETS = [
  {
    label: "Full Name",
    type: "SHORT_TEXT",
    placeholder: "Enter your full name",
    required: true,
  },
  {
    label: "Email Address",
    type: "EMAIL",
    placeholder: "you@example.com",
    required: true,
  },
  {
    label: "Phone Number",
    type: "PHONE",
    placeholder: "+91 98765 43210",
    required: true,
  },
  {
    label: "College / University",
    type: "SHORT_TEXT",
    placeholder: "e.g. Pune Institute of Computer Technology",
    required: false,
  },
  {
    label: "Course / Branch",
    type: "SHORT_TEXT",
    placeholder: "e.g. B.E. Computer Science",
    required: false,
  },
  {
    label: "Year of Study",
    type: "DROPDOWN",
    placeholder: "Select your year",
    required: false,
    options: ["1st Year", "2nd Year", "3rd Year", "4th Year", "Postgraduate", "Other"],
  },
  {
    label: "Company",
    type: "SHORT_TEXT",
    placeholder: "Current organization or company",
    required: false,
  },
  {
    label: "Designation",
    type: "SHORT_TEXT",
    placeholder: "e.g. Software Engineer, Student",
    required: false,
  },
  {
    label: "Age",
    type: "NUMBER",
    placeholder: "Enter your age",
    required: false,
    validationRules: { min: 10, max: 100 },
  },
  {
    label: "Gender",
    type: "RADIO",
    placeholder: "",
    required: false,
    options: ["Female", "Male", "Non-binary", "Prefer not to say"],
  },
  {
    label: "Address",
    type: "LONG_TEXT",
    placeholder: "Street, city, state",
    required: false,
  },
  {
    label: "Resume / ID Document",
    type: "FILE",
    placeholder: "PDF or Image (max 5 MB)",
    required: false,
  },
];

export function toClientFieldKey(label) {
  return (
    String(label || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || `field_${Date.now()}`
  );
}

export function validateClientFormResponses(fields, values = {}) {
  const errors = {};
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^[+\d][\d\s()-]{6,18}\d$/;

  for (const field of fields) {
    const val = values[field.fieldKey];
    const rules = field.validationRules || {};

    if (field.type === "CHECKBOX") {
      const selected = Array.isArray(val) ? val : [];
      if (field.required && selected.length === 0) {
        errors[field.fieldKey] = `${field.label} is required`;
      }
      continue;
    }

    const strVal = val === undefined || val === null ? "" : String(val).trim();
    if (field.required && !strVal) {
      errors[field.fieldKey] = `${field.label} is required`;
      continue;
    }

    if (!strVal) continue;

    if (field.type === "EMAIL" && !emailRegex.test(strVal)) {
      errors[field.fieldKey] = "Enter a valid email address";
    } else if (field.type === "PHONE" && !phoneRegex.test(strVal)) {
      errors[field.fieldKey] = "Enter a valid phone number";
    } else if (field.type === "NUMBER") {
      const num = Number(strVal);
      if (Number.isNaN(num)) {
        errors[field.fieldKey] = `${field.label} must be a valid number`;
      } else {
        if (typeof rules.min === "number" && num < rules.min) {
          errors[field.fieldKey] = `Must be at least ${rules.min}`;
        }
        if (typeof rules.max === "number" && num > rules.max) {
          errors[field.fieldKey] = `Must be at most ${rules.max}`;
        }
      }
    } else if (field.type === "SHORT_TEXT" || field.type === "LONG_TEXT") {
      if (typeof rules.minLength === "number" && strVal.length < rules.minLength) {
        errors[field.fieldKey] = `Minimum ${rules.minLength} characters required`;
      }
      if (typeof rules.maxLength === "number" && strVal.length > rules.maxLength) {
        errors[field.fieldKey] = `Maximum ${rules.maxLength} characters allowed`;
      }
    }
  }

  return errors;
}
