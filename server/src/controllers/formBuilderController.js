import { prisma } from "../config/prisma.js";
import {
  OPTION_FIELD_TYPES,
  VALID_FIELD_TYPES,
  buildDefaultFormFields,
  toFieldKey,
} from "../utils/defaultFormFields.js";
import { cleanText } from "../utils/validators.js";

function sanitizeValidationRules(type, rawRules) {
  if (!rawRules || typeof rawRules !== "object") return null;
  const rules = {};

  if (type === "SHORT_TEXT" || type === "LONG_TEXT") {
    const minLen = Number(rawRules.minLength);
    const maxLen = Number(rawRules.maxLength);
    if (!Number.isNaN(minLen) && minLen > 0) rules.minLength = Math.floor(minLen);
    if (!Number.isNaN(maxLen) && maxLen > 0) rules.maxLength = Math.floor(maxLen);
  }

  if (type === "NUMBER") {
    if (rawRules.min !== "" && rawRules.min !== undefined && rawRules.min !== null) {
      const minVal = Number(rawRules.min);
      if (!Number.isNaN(minVal)) rules.min = minVal;
    }
    if (rawRules.max !== "" && rawRules.max !== undefined && rawRules.max !== null) {
      const maxVal = Number(rawRules.max);
      if (!Number.isNaN(maxVal)) rules.max = maxVal;
    }
  }

  return Object.keys(rules).length > 0 ? rules : null;
}

export async function getEventFormFields(req, res, next) {
  try {
    let fields = await prisma.formField.findMany({
      where: { eventId: req.event.id },
      orderBy: { order: "asc" },
    });

    if (fields.length === 0) {
      const defaults = buildDefaultFormFields();
      await prisma.formField.createMany({
        data: defaults.map((f) => ({ ...f, eventId: req.event.id })),
      });
      fields = await prisma.formField.findMany({
        where: { eventId: req.event.id },
        orderBy: { order: "asc" },
      });
    }

    return res.json({
      event: req.event,
      fields,
    });
  } catch (error) {
    next(error);
  }
}

export async function saveEventFormFields(req, res, next) {
  try {
    const rawFields = req.body.fields;
    if (!Array.isArray(rawFields) || rawFields.length === 0) {
      return res.status(400).json({
        message: "Registration form must include at least one field",
      });
    }

    const usedKeys = new Set();
    const sanitized = [];

    for (let i = 0; i < rawFields.length; i += 1) {
      const item = rawFields[i];
      if (!item || typeof item !== "object") {
        return res.status(400).json({ message: "Invalid field definition" });
      }

      const label = cleanText(item.label);
      if (!label) {
        return res.status(400).json({
          message: `Field #${i + 1} must have a label`,
        });
      }

      const type = cleanText(item.type).toUpperCase();
      if (!VALID_FIELD_TYPES.has(type)) {
        return res.status(400).json({
          message: `Unsupported field type "${item.type}" for "${label}"`,
        });
      }

      let options = null;
      if (OPTION_FIELD_TYPES.has(type)) {
        options = Array.isArray(item.options)
          ? item.options.map((o) => cleanText(String(o))).filter(Boolean)
          : [];
        if (options.length === 0) {
          return res.status(400).json({
            message: `Field "${label}" requires at least one option`,
          });
        }
      }

      const preferredKey = cleanText(item.fieldKey);
      const fieldKey =
        preferredKey &&
        /^[a-z0-9_]+$/.test(preferredKey) &&
        !usedKeys.has(preferredKey)
          ? (usedKeys.add(preferredKey), preferredKey)
          : toFieldKey(label, usedKeys);

      sanitized.push({
        eventId: req.event.id,
        label,
        fieldKey,
        type,
        placeholder: cleanText(item.placeholder) || null,
        required: Boolean(item.required),
        options,
        validationRules: sanitizeValidationRules(type, item.validationRules),
        order: i,
      });
    }

    const savedFields = await prisma.$transaction(
      async (tx) => {
        await tx.formField.deleteMany({
          where: { eventId: req.event.id },
        });

        await tx.formField.createMany({
          data: sanitized,
        });

        return tx.formField.findMany({
          where: { eventId: req.event.id },
          orderBy: { order: "asc" },
        });
      },
      { maxWait: 10000, timeout: 15000 }
    );

    return res.json({
      message: "Registration form saved successfully",
      fields: savedFields,
    });
  } catch (error) {
    next(error);
  }
}
