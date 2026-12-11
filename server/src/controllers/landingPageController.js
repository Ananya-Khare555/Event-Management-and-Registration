import { prisma } from "../config/prisma.js";
import { saveImageFile } from "../services/uploadService.js";
import { buildDefaultLandingPageData } from "../utils/defaultLandingPage.js";
import { cleanText } from "../utils/validators.js";

const VALID_TEMPLATES = new Set(["modern", "minimal"]);
const VALID_FONTS = new Set(["sans", "serif", "mono"]);
const VALID_CARD_STYLES = new Set(["shadow", "bordered"]);
const VALID_SECTION_TYPES = new Set([
  "about",
  "schedule",
  "speakers",
  "sponsors",
  "venue",
  "faqs",
  "contact",
]);
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

function sanitizeThemeConfig(raw = {}) {
  return {
    primaryColor: HEX_COLOR_REGEX.test(raw.primaryColor)
      ? raw.primaryColor
      : "#4f46e5",
    accentColor: HEX_COLOR_REGEX.test(raw.accentColor)
      ? raw.accentColor
      : "#0ea5e9",
    backgroundColor: HEX_COLOR_REGEX.test(raw.backgroundColor)
      ? raw.backgroundColor
      : "#f8fafc",
    fontFamily: VALID_FONTS.has(raw.fontFamily) ? raw.fontFamily : "sans",
    cardStyle: VALID_CARD_STYLES.has(raw.cardStyle)
      ? raw.cardStyle
      : "shadow",
  };
}

function sanitizeSections(sections) {
  if (!Array.isArray(sections)) return null;

  return sections
    .filter((sec) => sec && VALID_SECTION_TYPES.has(sec.type))
    .map((sec, idx) => ({
      id: cleanText(sec.id) || `sec-${sec.type}-${idx}`,
      type: sec.type,
      title: cleanText(sec.title) || "Section",
      enabled: sec.enabled !== false,
      order: idx,
      content:
        sec.content && typeof sec.content === "object" ? sec.content : {},
    }));
}

export async function getLandingPage(req, res, next) {
  try {
    let landingPage = await prisma.landingPage.findUnique({
      where: { eventId: req.event.id },
    });

    if (!landingPage) {
      const defaults = buildDefaultLandingPageData(req.event);
      landingPage = await prisma.landingPage.create({
        data: {
          eventId: req.event.id,
          ...defaults,
        },
      });
    }

    return res.json({
      event: req.event,
      landingPage,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateLandingPage(req, res, next) {
  try {
    const headline = cleanText(req.body.headline);
    if (headline.length < 2) {
      return res.status(400).json({
        message: "Page headline must be at least 2 characters",
      });
    }

    const templateId = VALID_TEMPLATES.has(req.body.templateId)
      ? req.body.templateId
      : "modern";
    const subheadline = cleanText(req.body.subheadline) || null;
    const description = cleanText(req.body.description) || null;
    const bannerUrl =
      typeof req.body.bannerUrl === "string" && req.body.bannerUrl.trim()
        ? req.body.bannerUrl.trim()
        : null;

    const highlights = Array.isArray(req.body.highlights)
      ? req.body.highlights.map((h) => cleanText(h)).filter(Boolean)
      : [];

    const themeConfig = sanitizeThemeConfig(req.body.themeConfig);
    const sections = sanitizeSections(req.body.sections);
    if (!sections) {
      return res.status(400).json({
        message: "Sections must be a valid array",
      });
    }

    const landingPage = await prisma.landingPage.upsert({
      where: { eventId: req.event.id },
      update: {
        templateId,
        headline,
        subheadline,
        description,
        highlights,
        bannerUrl,
        themeConfig,
        sections,
      },
      create: {
        eventId: req.event.id,
        templateId,
        headline,
        subheadline,
        description,
        highlights,
        bannerUrl,
        themeConfig,
        sections,
      },
    });

    return res.json({
      message: "Landing page saved successfully",
      landingPage,
    });
  } catch (error) {
    next(error);
  }
}

export async function uploadLandingMedia(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Please select an image file" });
    }

    const url = await saveImageFile(req.file, "events/landing");
    return res.status(201).json({ url });
  } catch (error) {
    next(error);
  }
}
