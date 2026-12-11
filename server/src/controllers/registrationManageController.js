import { prisma } from "../config/prisma.js";
import { computeRegistrationStatus } from "../utils/capacity.js";
import { cleanText } from "../utils/validators.js";

function buildRegistrationWhere(eventId, query = {}) {
  const where = { eventId };

  const search = cleanText(query.search);
  if (search) {
    where.OR = [
      { participantName: { contains: search, mode: "insensitive" } },
      { participantEmail: { contains: search, mode: "insensitive" } },
      { participantPhone: { contains: search, mode: "insensitive" } },
      { registrationCode: { contains: search, mode: "insensitive" } },
    ];
  }

  const ticketCategoryId = cleanText(query.ticketCategoryId);
  if (ticketCategoryId) {
    where.ticketCategoryId = ticketCategoryId;
  }

  const startDate = cleanText(query.startDate);
  const endDate = cleanText(query.endDate);
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) {
      const start = new Date(`${startDate}T00:00:00.000Z`);
      if (!Number.isNaN(start.getTime())) {
        where.createdAt.gte = start;
      }
    }
    if (endDate) {
      const end = new Date(`${endDate}T23:59:59.999Z`);
      if (!Number.isNaN(end.getTime())) {
        where.createdAt.lte = end;
      }
    }
    if (Object.keys(where.createdAt).length === 0) {
      delete where.createdAt;
    }
  }

  return where;
}

function escapeCsvCell(value) {
  let str;
  if (Array.isArray(value)) {
    str = value.join("; ");
  } else if (value === null || value === undefined) {
    str = "";
  } else {
    str = String(value);
  }

  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function getEventRegistrations(req, res, next) {
  try {
    const where = buildRegistrationWhere(req.event.id, req.query);

    const [categories, formFields, registrations, allRegDates] = await Promise.all([
      prisma.ticketCategory.findMany({
        where: { eventId: req.event.id },
        orderBy: { order: "asc" },
        include: {
          _count: { select: { registrations: true } },
        },
      }),
      prisma.formField.findMany({
        where: { eventId: req.event.id },
        orderBy: { order: "asc" },
      }),
      prisma.registration.findMany({
        where,
        orderBy: { createdAt: "desc" },
        include: {
          ticketCategory: {
            select: { id: true, name: true },
          },
        },
      }),
      prisma.registration.findMany({
        where: { eventId: req.event.id },
        orderBy: { createdAt: "asc" },
        select: { createdAt: true },
      }),
    ]);

    const dailyCounts = new Map();
    for (const r of allRegDates) {
      const day = new Date(r.createdAt).toISOString().slice(0, 10);
      dailyCounts.set(day, (dailyCounts.get(day) || 0) + 1);
    }
    const registrationsOverTime = Array.from(dailyCounts.entries()).map(
      ([date, count]) => ({ date, count })
    );

    const stats = computeRegistrationStatus(req.event, categories);

    return res.json({
      event: {
        id: req.event.id,
        title: req.event.title,
        slug: req.event.slug,
        status: req.event.status,
      },
      stats,
      registrationsOverTime,
      formFields,
      registrations,
    });
  } catch (error) {
    next(error);
  }
}

export async function exportEventRegistrationsCsv(req, res, next) {
  try {
    const where = buildRegistrationWhere(req.event.id, req.query);

    const [formFields, registrations] = await Promise.all([
      prisma.formField.findMany({
        where: { eventId: req.event.id },
        orderBy: { order: "asc" },
      }),
      prisma.registration.findMany({
        where,
        orderBy: { createdAt: "desc" },
        include: {
          ticketCategory: {
            select: { name: true },
          },
        },
      }),
    ]);

    const headers = [
      "Registration ID",
      "Participant Name",
      "Email",
      "Phone",
      "Ticket Category",
      "Registered At",
      ...formFields.map((f) => f.label),
    ];

    const rows = registrations.map((reg) => {
      const responses =
        reg.responses && typeof reg.responses === "object" ? reg.responses : {};
      const dynamicCols = formFields.map((f) => responses[f.fieldKey] ?? "");

      return [
        reg.registrationCode,
        reg.participantName,
        reg.participantEmail,
        reg.participantPhone || "",
        reg.ticketCategory?.name || "",
        new Date(reg.createdAt).toISOString(),
        ...dynamicCols,
      ]
        .map(escapeCsvCell)
        .join(",");
    });

    const csvContent = [headers.map(escapeCsvCell).join(","), ...rows].join(
      "\r\n"
    );

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${req.event.slug}-participants.csv"`
    );

    return res.send(`\uFEFF${csvContent}`);
  } catch (error) {
    next(error);
  }
}
