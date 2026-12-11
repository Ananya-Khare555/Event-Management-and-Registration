import { prisma } from "../config/prisma.js";
import { saveImageFile } from "../services/uploadService.js";
import { buildDefaultLandingPageData } from "../utils/defaultLandingPage.js";
import { buildDefaultFormFields } from "../utils/defaultFormFields.js";
import { generateUniqueSlug, toSlug } from "../utils/slugify.js";
import { cleanText } from "../utils/validators.js";

const VALID_MODES = new Set(["ONLINE", "OFFLINE"]);
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

function validateEventInput(body) {
  const title = cleanText(body.title);
  const description = cleanText(body.description);
  const category = cleanText(body.category);
  const dateRaw = cleanText(body.date);
  const startTime = cleanText(body.startTime);
  const endTime = cleanText(body.endTime);
  const mode = cleanText(body.mode).toUpperCase();
  const venueOrLocation = cleanText(body.venueOrLocation);
  const organizerDetails = cleanText(body.organizerDetails);
  const contactInfo = cleanText(body.contactInfo);
  const customSlug = cleanText(body.slug);
  const promoVideoUrl = cleanText(body.promoVideoUrl) || null;

  const errors = {};

  if (title.length < 3) {
    errors.title = "Event name must be at least 3 characters";
  }
  if (description.length < 15) {
    errors.description = "Description must be at least 15 characters";
  }
  if (!category) {
    errors.category = "Please select or enter a category";
  }

  const parsedDate = dateRaw ? new Date(`${dateRaw}T00:00:00.000Z`) : null;
  if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
    errors.date = "Please choose a valid event date";
  }

  if (!TIME_REGEX.test(startTime)) {
    errors.startTime = "Enter a valid start time (HH:MM)";
  }
  if (!TIME_REGEX.test(endTime)) {
    errors.endTime = "Enter a valid end time (HH:MM)";
  }
  if (
    TIME_REGEX.test(startTime) &&
    TIME_REGEX.test(endTime) &&
    endTime <= startTime
  ) {
    errors.endTime = "End time must be after start time";
  }

  if (!VALID_MODES.has(mode)) {
    errors.mode = "Mode must be ONLINE or OFFLINE";
  }
  if (venueOrLocation.length < 3) {
    errors.venueOrLocation =
      mode === "ONLINE"
        ? "Please enter a meeting link or platform details"
        : "Please enter the venue or location";
  }
  if (organizerDetails.length < 3) {
    errors.organizerDetails = "Organizer details are required";
  }
  if (contactInfo.length < 3) {
    errors.contactInfo = "Contact information is required";
  }

  return {
    errors,
    data: {
      title,
      description,
      category,
      date: parsedDate,
      startTime,
      endTime,
      mode,
      venueOrLocation,
      organizerDetails,
      contactInfo,
      customSlug,
      promoVideoUrl,
    },
  };
}

export async function createEvent(req, res, next) {
  try {
    const { errors, data } = validateEventInput(req.body);
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        message: "Please fix the highlighted event fields",
        errors,
      });
    }

    let finalSlug;
    if (data.customSlug) {
      const normalized = toSlug(data.customSlug);
      const existing = await prisma.event.findUnique({
        where: { slug: normalized },
        select: { id: true },
      });
      if (existing) {
        return res.status(409).json({
          message: "This public URL slug is already taken",
          errors: { slug: "This URL slug is already taken" },
        });
      }
      finalSlug = normalized;
    } else {
      finalSlug = await generateUniqueSlug(prisma, data.title);
    }

    const bannerFile = req.files?.banner?.[0] || null;
    const logoFile = req.files?.logo?.[0] || null;
    const galleryFiles = Array.isArray(req.files?.gallery)
      ? req.files.gallery
      : [];

    const [bannerUrl, logoUrl, galleryUrls] = await Promise.all([
      bannerFile ? saveImageFile(bannerFile, "events/banners") : null,
      logoFile ? saveImageFile(logoFile, "events/logos") : null,
      Promise.all(galleryFiles.map((f) => saveImageFile(f, "events/gallery"))),
    ]);

    const landingData = buildDefaultLandingPageData({
      title: data.title,
      description: data.description,
      category: data.category,
      startTime: data.startTime,
      mode: data.mode,
      venueOrLocation: data.venueOrLocation,
      organizerDetails: data.organizerDetails,
      contactInfo: data.contactInfo,
      bannerUrl,
    });
    const defaultFields = buildDefaultFormFields();

    const createdEvent = await prisma.event.create({
      data: {
        organizationId: req.organization.id,
        title: data.title,
        slug: finalSlug,
        description: data.description,
        category: data.category,
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
        mode: data.mode,
        venueOrLocation: data.venueOrLocation,
        organizerDetails: data.organizerDetails,
        contactInfo: data.contactInfo,
        bannerUrl,
        logoUrl,
        galleryImages: galleryUrls.length > 0 ? galleryUrls : null,
        promoVideoUrl: data.promoVideoUrl,
        status: "DRAFT",
        landingPage: {
          create: landingData,
        },
        formFields: {
          create: defaultFields,
        },
        ticketCategories: {
          create: [
            {
              name: "General Admission",
              description: "Free standard entry pass",
              quantity: 100,
              order: 0,
            },
          ],
        },
      },
    });

    return res.status(201).json({
      message: "Event created successfully",
      event: createdEvent,
    });
  } catch (error) {
    next(error);
  }
}

export async function checkEventSlug(req, res, next) {
  try {
    const rawSlug = cleanText(req.query.slug);
    const excludeId = cleanText(req.query.excludeId) || null;
    if (!rawSlug) {
      return res.status(400).json({ message: "Slug is required", available: false });
    }

    const normalized = toSlug(rawSlug);
    const existing = await prisma.event.findUnique({
      where: { slug: normalized },
      select: { id: true },
    });

    const available = !existing || existing.id === excludeId;
    return res.json({ slug: normalized, available });
  } catch (error) {
    next(error);
  }
}

export async function listMyEvents(req, res, next) {
  try {
    const events = await prisma.event.findMany({
      where: { organizationId: req.organization.id },
      orderBy: { createdAt: "desc" },
      include: {
        ticketCategories: {
          select: { quantity: true },
        },
        _count: {
          select: {
            registrations: true,
            formFields: true,
            ticketCategories: true,
          },
        },
      },
    });

    return res.json({ events });
  } catch (error) {
    next(error);
  }
}

export async function getMyEventById(req, res, next) {
  try {
    const event = await prisma.event.findUnique({
      where: { id: req.event.id },
      include: {
        landingPage: true,
        ticketCategories: { orderBy: { order: "asc" } },
        formFields: { orderBy: { order: "asc" } },
        _count: {
          select: {
            registrations: true,
          },
        },
      },
    });

    return res.json({ event });
  } catch (error) {
    next(error);
  }
}

export async function updateMyEvent(req, res, next) {
  try {
    const { errors, data } = validateEventInput(req.body);
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        message: "Please fix the highlighted event fields",
        errors,
      });
    }

    let nextSlug = req.event.slug;
    if (data.customSlug) {
      const normalized = toSlug(data.customSlug);
      const existing = await prisma.event.findUnique({
        where: { slug: normalized },
        select: { id: true },
      });
      if (existing && existing.id !== req.event.id) {
        return res.status(409).json({
          message: "This public URL slug is already taken",
          errors: { slug: "This URL slug is already taken" },
        });
      }
      nextSlug = normalized;
    }

    const bannerFile = req.files?.banner?.[0] || null;
    const logoFile = req.files?.logo?.[0] || null;
    const galleryFiles = Array.isArray(req.files?.gallery)
      ? req.files.gallery
      : [];

    const [uploadedBanner, uploadedLogo, uploadedGallery] = await Promise.all([
      bannerFile ? saveImageFile(bannerFile, "events/banners") : null,
      logoFile ? saveImageFile(logoFile, "events/logos") : null,
      Promise.all(galleryFiles.map((f) => saveImageFile(f, "events/gallery"))),
    ]);

    const removeBanner = req.body.removeBanner === "true";
    const removeLogo = req.body.removeLogo === "true";

    const bannerUrl = uploadedBanner ?? (removeBanner ? null : req.event.bannerUrl);
    const logoUrl = uploadedLogo ?? (removeLogo ? null : req.event.logoUrl);

    let keptGallery = Array.isArray(req.event.galleryImages)
      ? req.event.galleryImages
      : [];
    if (typeof req.body.existingGalleryImages === "string") {
      try {
        const parsed = JSON.parse(req.body.existingGalleryImages);
        if (Array.isArray(parsed)) {
          keptGallery = parsed.filter((u) => typeof u === "string" && u.trim());
        }
      } catch {
        // Keep existing gallery if invalid JSON
      }
    }
    const nextGallery = [...keptGallery, ...uploadedGallery].slice(0, 8);

    const updated = await prisma.event.update({
      where: { id: req.event.id },
      data: {
        title: data.title,
        slug: nextSlug,
        description: data.description,
        category: data.category,
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
        mode: data.mode,
        venueOrLocation: data.venueOrLocation,
        organizerDetails: data.organizerDetails,
        contactInfo: data.contactInfo,
        bannerUrl,
        logoUrl,
        galleryImages: nextGallery.length > 0 ? nextGallery : null,
        promoVideoUrl: data.promoVideoUrl,
      },
    });

    return res.json({
      message: "Event details updated successfully",
      event: updated,
    });
  } catch (error) {
    next(error);
  }
}

const VALID_STATUSES = new Set(["DRAFT", "PUBLISHED", "CLOSED", "CANCELLED"]);

export async function updateEventStatus(req, res, next) {
  try {
    const nextStatus = cleanText(req.body.status).toUpperCase();
    if (!VALID_STATUSES.has(nextStatus)) {
      return res.status(400).json({
        message: "Status must be DRAFT, PUBLISHED, CLOSED, or CANCELLED",
      });
    }

    if (nextStatus === "PUBLISHED") {
      const [formCount, ticketCount] = await Promise.all([
        prisma.formField.count({ where: { eventId: req.event.id } }),
        prisma.ticketCategory.count({ where: { eventId: req.event.id } }),
      ]);

      if (formCount === 0) {
        return res.status(400).json({
          message: "Configure at least one registration form field before publishing",
        });
      }
      if (ticketCount === 0) {
        return res.status(400).json({
          message: "Configure at least one ticket category before publishing",
        });
      }
    }

    const updated = await prisma.event.update({
      where: { id: req.event.id },
      data: { status: nextStatus },
    });

    return res.json({
      message: `Event status updated to ${nextStatus}`,
      event: updated,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteMyEvent(req, res, next) {
  try {
    await prisma.$transaction(
      [
        prisma.registration.deleteMany({
          where: { eventId: req.event.id },
        }),
        prisma.event.delete({
          where: { id: req.event.id },
        }),
      ],
      { maxWait: 10000, timeout: 15000 }
    );

    return res.json({ message: "Event deleted successfully" });
  } catch (error) {
    next(error);
  }
}
