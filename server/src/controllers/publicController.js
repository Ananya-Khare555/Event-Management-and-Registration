import crypto from "node:crypto";
import { prisma } from "../config/prisma.js";
import { sendRegistrationConfirmationEmail } from "../services/emailService.js";
import { saveDocumentFile } from "../services/uploadService.js";
import { computeRegistrationStatus } from "../utils/capacity.js";
import { validateDynamicResponses } from "../utils/defaultFormFields.js";
import { buildDefaultLandingPageData } from "../utils/defaultLandingPage.js";
import { cleanText } from "../utils/validators.js";

function generateRegistrationCode() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `REG-${year}-${suffix}`;
}

function extractParticipantMeta(formFields, cleanedResponses) {
  const emailField =
    formFields.find((f) => f.type === "EMAIL") ||
    formFields.find((f) => f.fieldKey.includes("email"));
  const phoneField =
    formFields.find((f) => f.type === "PHONE") ||
    formFields.find(
      (f) => f.fieldKey.includes("phone") || f.fieldKey.includes("mobile")
    );
  const nameField =
    formFields.find(
      (f) =>
        f.fieldKey === "full_name" ||
        f.fieldKey === "name" ||
        f.label.toLowerCase().includes("name")
    ) || formFields.find((f) => f.type === "SHORT_TEXT");

  const participantEmail = emailField
    ? String(cleanedResponses[emailField.fieldKey] || "").trim()
    : "";
  const participantPhone = phoneField
    ? String(cleanedResponses[phoneField.fieldKey] || "").trim() || null
    : null;
  const rawName = nameField
    ? String(cleanedResponses[nameField.fieldKey] || "").trim()
    : "";
  const participantName =
    rawName ||
    (participantEmail ? participantEmail.split("@")[0] : "Participant");

  return { participantName, participantEmail, participantPhone };
}

function buildSubmittedFields(formFields, responses) {
  const map = responses && typeof responses === "object" ? responses : {};
  const list = formFields.map((field) => ({
    fieldKey: field.fieldKey,
    label: field.label,
    type: field.type,
    value: map[field.fieldKey] ?? "",
  }));

  const knownKeys = new Set(formFields.map((f) => f.fieldKey));
  for (const [k, v] of Object.entries(map)) {
    if (!knownKeys.has(k)) {
      list.push({ fieldKey: k, label: k, type: "SHORT_TEXT", value: v });
    }
  }
  return list;
}

export async function getPublicEventBySlug(req, res, next) {
  try {
    const slug = cleanText(req.params.slug).toLowerCase();
    if (!slug) {
      return res.status(404).json({ message: "Event not found" });
    }

    const event = await prisma.event.findUnique({
      where: { slug },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
            description: true,
            isActive: true,
          },
        },
        landingPage: true,
        formFields: {
          orderBy: { order: "asc" },
        },
        ticketCategories: {
          orderBy: { order: "asc" },
          include: {
            _count: { select: { registrations: true } },
          },
        },
      },
    });

    if (!event || event.status === "DRAFT" || !event.organization?.isActive) {
      return res.status(404).json({
        message: "Event not found or not published yet",
      });
    }

    const capacity = computeRegistrationStatus(event, event.ticketCategories);
    const landingPage = event.landingPage || buildDefaultLandingPageData(event);

    return res.json({
      event: {
        id: event.id,
        title: event.title,
        slug: event.slug,
        description: event.description,
        category: event.category,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        mode: event.mode,
        venueOrLocation: event.venueOrLocation,
        organizerDetails: event.organizerDetails,
        contactInfo: event.contactInfo,
        bannerUrl: event.bannerUrl,
        logoUrl: event.logoUrl,
        galleryImages: Array.isArray(event.galleryImages) ? event.galleryImages : [],
        promoVideoUrl: event.promoVideoUrl || null,
        status: event.status,
        registrationStart: event.registrationStart,
        registrationEnd: event.registrationEnd,
      },
      organization: {
        name: event.organization.name,
        logoUrl: event.organization.logoUrl,
        description: event.organization.description,
      },
      landingPage,
      formFields: event.formFields,
      ticketCategories: capacity.categories,
      registrationStatus: {
        isOpen: capacity.isOpen,
        closedReason: capacity.closedReason,
        notStarted: capacity.notStarted,
        ended: capacity.ended,
        soldOut: capacity.soldOut,
        totalRemainingSeats: capacity.totalRemainingSeats,
        effectiveTotalCapacity: capacity.effectiveTotalCapacity,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function registerForPublicEvent(req, res, next) {
  try {
    const slug = cleanText(req.params.slug).toLowerCase();
    const ticketCategoryId = cleanText(req.body.ticketCategoryId);
    const rawResponses = req.body.responses;

    if (!ticketCategoryId) {
      return res.status(400).json({
        message: "Please select a ticket category",
        errors: { _ticket: "Please select a ticket category" },
      });
    }

    const event = await prisma.event.findUnique({
      where: { slug },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
            isActive: true,
          },
        },
        formFields: {
          orderBy: { order: "asc" },
        },
        landingPage: {
          select: { themeConfig: true },
        },
      },
    });

    if (!event || event.status === "DRAFT" || !event.organization?.isActive) {
      return res.status(404).json({
        message: "Event not found or not accepting registrations",
      });
    }

    const { errors, cleanedResponses } = validateDynamicResponses(
      event.formFields,
      rawResponses
    );

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        message: "Please fix the highlighted form fields",
        errors,
      });
    }

    const { participantName, participantEmail, participantPhone } =
      extractParticipantMeta(event.formFields, cleanedResponses);

    const createdResult = await prisma.$transaction(
      async (tx) => {
        const freshEvent = await tx.event.findUnique({
          where: { id: event.id },
          include: {
            ticketCategories: {
              orderBy: { order: "asc" },
              include: {
                _count: { select: { registrations: true } },
              },
            },
          },
        });

        const capacity = computeRegistrationStatus(
          freshEvent,
          freshEvent.ticketCategories
        );

        if (!capacity.isOpen) {
          const err = new Error(
            capacity.closedReason || "Registrations are closed"
          );
          err.statusCode = 409;
          throw err;
        }

        const chosenCategory = capacity.categories.find(
          (cat) => cat.id === ticketCategoryId
        );
        if (!chosenCategory) {
          const err = new Error("Selected ticket category does not exist");
          err.statusCode = 400;
          throw err;
        }
        if (chosenCategory.remainingSeats <= 0) {
          const err = new Error(
            `"${chosenCategory.name}" tickets are sold out`
          );
          err.statusCode = 409;
          throw err;
        }

        const registration = await tx.registration.create({
          data: {
            registrationCode: generateRegistrationCode(),
            eventId: event.id,
            ticketCategoryId: chosenCategory.id,
            participantName,
            participantEmail,
            participantPhone,
            responses: cleanedResponses,
          },
        });

        return { registration, chosenCategory };
      },
      { maxWait: 10000, timeout: 15000 }
    );

    const emailResult = await sendRegistrationConfirmationEmail({
      to: participantEmail,
      participantName,
      registrationCode: createdResult.registration.registrationCode,
      event,
      organization: event.organization,
      ticketCategoryName: createdResult.chosenCategory.name,
    });

    return res.status(201).json({
      message: "Registration completed successfully",
      emailSent: emailResult.sent,
      registration: {
        id: createdResult.registration.id,
        registrationCode: createdResult.registration.registrationCode,
        participantName: createdResult.registration.participantName,
        participantEmail: createdResult.registration.participantEmail,
        participantPhone: createdResult.registration.participantPhone,
        createdAt: createdResult.registration.createdAt,
        ticketCategory: {
          id: createdResult.chosenCategory.id,
          name: createdResult.chosenCategory.name,
        },
        submittedFields: buildSubmittedFields(
          event.formFields,
          createdResult.registration.responses
        ),
        event: {
          title: event.title,
          slug: event.slug,
          date: event.date,
          startTime: event.startTime,
          endTime: event.endTime,
          mode: event.mode,
          venueOrLocation: event.venueOrLocation,
          contactInfo: event.contactInfo,
          primaryColor:
            event.landingPage?.themeConfig?.primaryColor || "#4f46e5",
        },
        organization: {
          name: event.organization.name,
          logoUrl: event.organization.logoUrl,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function uploadPublicParticipantFile(req, res, next) {
  try {
    const slug = cleanText(req.params.slug).toLowerCase();
    const event = await prisma.event.findUnique({
      where: { slug },
      select: {
        id: true,
        status: true,
        organization: { select: { isActive: true } },
      },
    });

    if (!event || event.status !== "PUBLISHED" || !event.organization?.isActive) {
      return res
        .status(404)
        .json({ message: "Event is not accepting file submissions" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "Please select a file to upload" });
    }

    const url = await saveDocumentFile(req.file, "submissions");
    return res.status(201).json({
      url,
      filename: req.file.originalname,
    });
  } catch (error) {
    next(error);
  }
}

export async function getRegistrationConfirmation(req, res, next) {
  try {
    const code = cleanText(req.params.code).toUpperCase();
    if (!code) {
      return res.status(404).json({ message: "Registration not found" });
    }

    const registration = await prisma.registration.findUnique({
      where: { registrationCode: code },
      include: {
        ticketCategory: {
          select: { id: true, name: true },
        },
        event: {
          include: {
            organization: {
              select: { name: true, logoUrl: true, isActive: true },
            },
            formFields: {
              orderBy: { order: "asc" },
            },
            landingPage: {
              select: { themeConfig: true },
            },
          },
        },
      },
    });

    if (
      !registration ||
      registration.event.status === "DRAFT" ||
      !registration.event.organization?.isActive
    ) {
      return res.status(404).json({ message: "Registration not found" });
    }

    const { event } = registration;
    return res.json({
      registration: {
        id: registration.id,
        registrationCode: registration.registrationCode,
        participantName: registration.participantName,
        participantEmail: registration.participantEmail,
        participantPhone: registration.participantPhone,
        createdAt: registration.createdAt,
        ticketCategory: registration.ticketCategory,
        submittedFields: buildSubmittedFields(
          event.formFields,
          registration.responses
        ),
        event: {
          title: event.title,
          slug: event.slug,
          date: event.date,
          startTime: event.startTime,
          endTime: event.endTime,
          mode: event.mode,
          venueOrLocation: event.venueOrLocation,
          contactInfo: event.contactInfo,
          primaryColor:
            event.landingPage?.themeConfig?.primaryColor || "#4f46e5",
        },
        organization: {
          name: event.organization.name,
          logoUrl: event.organization.logoUrl,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}
