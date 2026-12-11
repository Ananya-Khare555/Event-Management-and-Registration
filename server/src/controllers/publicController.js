import { prisma } from "../config/prisma.js";
import { computeRegistrationStatus } from "../utils/capacity.js";
import { buildDefaultLandingPageData } from "../utils/defaultLandingPage.js";
import { cleanText } from "../utils/validators.js";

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
