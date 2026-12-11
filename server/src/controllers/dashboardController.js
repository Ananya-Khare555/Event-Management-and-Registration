import { prisma } from "../config/prisma.js";

function formatEventSummary(event) {
  const categoryCapacity = event.ticketCategories.reduce(
    (sum, cat) => sum + cat.quantity,
    0
  );
  const totalCapacity = event.maxRegistrations ?? (categoryCapacity || null);

  return {
    id: event.id,
    title: event.title,
    slug: event.slug,
    category: event.category,
    date: event.date,
    startTime: event.startTime,
    endTime: event.endTime,
    mode: event.mode,
    venueOrLocation: event.venueOrLocation,
    bannerUrl: event.bannerUrl,
    logoUrl: event.logoUrl,
    status: event.status,
    registrationCount: event._count.registrations,
    totalCapacity,
    createdAt: event.createdAt,
  };
}

export async function getOrganizationDashboard(req, res, next) {
  try {
    const organizationId = req.organization.id;
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [events, recentRegistrations] = await Promise.all([
      prisma.event.findMany({
        where: { organizationId },
        orderBy: { date: "asc" },
        include: {
          ticketCategories: {
            select: { quantity: true },
          },
          _count: {
            select: { registrations: true },
          },
        },
      }),
      prisma.registration.findMany({
        where: {
          event: { organizationId },
        },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          registrationCode: true,
          participantName: true,
          participantEmail: true,
          createdAt: true,
          event: {
            select: {
              id: true,
              title: true,
              slug: true,
            },
          },
          ticketCategory: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
    ]);

    const totalEvents = events.length;
    const activeEvents = events.filter(
      (event) =>
        event.status === "PUBLISHED" && new Date(event.date) >= startOfToday
    ).length;
    const totalRegistrations = events.reduce(
      (sum, event) => sum + event._count.registrations,
      0
    );

    const upcomingEvents = events
      .filter((event) => new Date(event.date) >= startOfToday)
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .map(formatEventSummary);

    const pastEvents = events
      .filter((event) => new Date(event.date) < startOfToday)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .map(formatEventSummary);

    return res.json({
      stats: {
        totalEvents,
        activeEvents,
        totalRegistrations,
      },
      upcomingEvents,
      pastEvents,
      recentRegistrations,
    });
  } catch (error) {
    next(error);
  }
}
