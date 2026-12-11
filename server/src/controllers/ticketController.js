import { prisma } from "../config/prisma.js";
import { computeRegistrationStatus } from "../utils/capacity.js";
import { cleanText } from "../utils/validators.js";

function parseOptionalDate(value) {
  if (value === null || value === undefined || value === "") return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "INVALID";
  return date;
}

export async function getEventTickets(req, res, next) {
  try {
    let categories = await prisma.ticketCategory.findMany({
      where: { eventId: req.event.id },
      orderBy: { order: "asc" },
      include: {
        _count: { select: { registrations: true } },
      },
    });

    if (categories.length === 0) {
      await prisma.ticketCategory.create({
        data: {
          eventId: req.event.id,
          name: "General Admission",
          description: "Free standard entry pass",
          quantity: 100,
          order: 0,
        },
      });
      categories = await prisma.ticketCategory.findMany({
        where: { eventId: req.event.id },
        orderBy: { order: "asc" },
        include: {
          _count: { select: { registrations: true } },
        },
      });
    }

    const summary = computeRegistrationStatus(req.event, categories);

    return res.json({
      event: {
        id: req.event.id,
        title: req.event.title,
        status: req.event.status,
        registrationStart: req.event.registrationStart,
        registrationEnd: req.event.registrationEnd,
        maxRegistrations: req.event.maxRegistrations,
      },
      categories: summary.categories,
      capacitySummary: summary,
    });
  } catch (error) {
    next(error);
  }
}

export async function saveEventTickets(req, res, next) {
  try {
    const rawCategories = req.body.categories;
    if (!Array.isArray(rawCategories) || rawCategories.length === 0) {
      return res.status(400).json({
        message: "At least one ticket category is required",
      });
    }

    const registrationStart = parseOptionalDate(req.body.registrationStart);
    const registrationEnd = parseOptionalDate(req.body.registrationEnd);
    if (registrationStart === "INVALID" || registrationEnd === "INVALID") {
      return res.status(400).json({
        message: "Please provide valid registration start/end dates",
      });
    }
    if (
      registrationStart &&
      registrationEnd &&
      registrationEnd <= registrationStart
    ) {
      return res.status(400).json({
        message: "Registration end date must be after the start date",
      });
    }

    let maxRegistrations = null;
    if (
      req.body.maxRegistrations !== null &&
      req.body.maxRegistrations !== undefined &&
      req.body.maxRegistrations !== ""
    ) {
      const parsedMax = Number(req.body.maxRegistrations);
      if (!Number.isInteger(parsedMax) || parsedMax < 1) {
        return res.status(400).json({
          message: "Maximum registration limit must be a positive whole number",
        });
      }
      maxRegistrations = parsedMax;
    }

    const parsedCategories = [];
    for (let i = 0; i < rawCategories.length; i += 1) {
      const cat = rawCategories[i];
      const name = cleanText(cat?.name);
      const description = cleanText(cat?.description) || null;
      const quantity = Number(cat?.quantity);

      if (!name) {
        return res.status(400).json({
          message: `Ticket category #${i + 1} must have a name`,
        });
      }
      if (!Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({
          message: `Seat quantity for "${name}" must be at least 1`,
        });
      }

      parsedCategories.push({
        id: cleanText(cat?.id) || null,
        name,
        description,
        quantity,
        order: i,
      });
    }

    const existing = await prisma.ticketCategory.findMany({
      where: { eventId: req.event.id },
      include: {
        _count: { select: { registrations: true } },
      },
    });

    const existingById = new Map(existing.map((c) => [c.id, c]));
    const incomingIds = new Set(
      parsedCategories.map((c) => c.id).filter((id) => id && existingById.has(id))
    );

    const totalExistingRegistrations = existing.reduce(
      (sum, c) => sum + c._count.registrations,
      0
    );
    if (
      maxRegistrations !== null &&
      maxRegistrations < totalExistingRegistrations
    ) {
      return res.status(400).json({
        message: `Maximum registration limit cannot be less than existing registrations (${totalExistingRegistrations})`,
      });
    }

    for (const oldCat of existing) {
      if (
        !incomingIds.has(oldCat.id) &&
        oldCat._count.registrations > 0
      ) {
        return res.status(400).json({
          message: `Cannot remove "${oldCat.name}" because it already has ${oldCat._count.registrations} registration(s)`,
        });
      }
    }

    for (const nextCat of parsedCategories) {
      if (nextCat.id && existingById.has(nextCat.id)) {
        const regCount = existingById.get(nextCat.id)._count.registrations;
        if (nextCat.quantity < regCount) {
          return res.status(400).json({
            message: `Quantity for "${nextCat.name}" cannot be less than its ${regCount} existing registration(s)`,
          });
        }
      }
    }

    const result = await prisma.$transaction(
      async (tx) => {
        const updatedEvent = await tx.event.update({
          where: { id: req.event.id },
          data: {
            registrationStart,
            registrationEnd,
            maxRegistrations,
          },
        });

        const toDeleteIds = existing
          .filter((oldCat) => !incomingIds.has(oldCat.id))
          .map((oldCat) => oldCat.id);

        if (toDeleteIds.length > 0) {
          await tx.ticketCategory.deleteMany({
            where: {
              id: { in: toDeleteIds },
              eventId: req.event.id,
            },
          });
        }

        for (const cat of parsedCategories) {
          if (cat.id && existingById.has(cat.id)) {
            await tx.ticketCategory.update({
              where: { id: cat.id },
              data: {
                name: cat.name,
                description: cat.description,
                quantity: cat.quantity,
                order: cat.order,
              },
            });
          } else {
            await tx.ticketCategory.create({
              data: {
                eventId: req.event.id,
                name: cat.name,
                description: cat.description,
                quantity: cat.quantity,
                order: cat.order,
              },
            });
          }
        }

        const updatedCategories = await tx.ticketCategory.findMany({
          where: { eventId: req.event.id },
          orderBy: { order: "asc" },
          include: {
            _count: { select: { registrations: true } },
          },
        });

        return { updatedEvent, updatedCategories };
      },
      { maxWait: 10000, timeout: 15000 }
    );

    const capacitySummary = computeRegistrationStatus(
      result.updatedEvent,
      result.updatedCategories
    );

    return res.json({
      message: "Ticket categories and capacity settings saved",
      event: {
        id: result.updatedEvent.id,
        title: result.updatedEvent.title,
        status: result.updatedEvent.status,
        registrationStart: result.updatedEvent.registrationStart,
        registrationEnd: result.updatedEvent.registrationEnd,
        maxRegistrations: result.updatedEvent.maxRegistrations,
      },
      categories: capacitySummary.categories,
      capacitySummary,
    });
  } catch (error) {
    next(error);
  }
}
