import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import {
  ADMIN_COOKIE_NAME,
  getAuthCookieOptions,
  signAuthToken,
} from "../utils/jwt.js";
import { normalizeEmail } from "../utils/validators.js";

export function adminLogin(req, res) {
  const email = normalizeEmail(req.body.email);
  const password = typeof req.body.password === "string" ? req.body.password : "";

  if (!email || !password) {
    return res
      .status(400)
      .json({ message: "Admin email and password are required" });
  }

  if (
    email !== normalizeEmail(env.admin.email) ||
    password !== env.admin.password
  ) {
    return res.status(401).json({ message: "Invalid admin credentials" });
  }

  const token = signAuthToken({
    role: "PLATFORM_ADMIN",
    email,
  });

  res.cookie(ADMIN_COOKIE_NAME, token, getAuthCookieOptions());

  return res.json({
    message: "Admin logged in successfully",
    admin: { email, role: "PLATFORM_ADMIN" },
  });
}

export function adminLogout(_req, res) {
  const cookieOpts = getAuthCookieOptions();
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: cookieOpts.httpOnly,
    sameSite: cookieOpts.sameSite,
    secure: cookieOpts.secure,
    path: cookieOpts.path,
  });
  return res.json({ message: "Admin logged out successfully" });
}

export function getAdminMe(req, res) {
  return res.json({ admin: req.admin });
}

export async function getAdminOverview(_req, res, next) {
  try {
    const [organizations, events, totalRegistrations] = await Promise.all([
      prisma.organization.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          logoUrl: true,
          isActive: true,
          createdAt: true,
          _count: { select: { events: true } },
        },
      }),
      prisma.event.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          organization: {
            select: { id: true, name: true, email: true, isActive: true },
          },
          _count: { select: { registrations: true } },
        },
      }),
      prisma.registration.count(),
    ]);

    const activeOrganizations = organizations.filter((o) => o.isActive).length;
    const publishedEvents = events.filter((e) => e.status === "PUBLISHED").length;

    return res.json({
      stats: {
        totalOrganizations: organizations.length,
        activeOrganizations,
        totalEvents: events.length,
        publishedEvents,
        totalRegistrations,
      },
      organizations,
      events: events.map((ev) => ({
        id: ev.id,
        title: ev.title,
        slug: ev.slug,
        category: ev.category,
        date: ev.date,
        status: ev.status,
        organization: ev.organization,
        registrationCount: ev._count.registrations,
        createdAt: ev.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function toggleOrganizationActive(req, res, next) {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res
        .status(400)
        .json({ message: "isActive boolean field is required" });
    }

    const updated = await prisma.organization.update({
      where: { id },
      data: { isActive },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
      },
    });

    return res.json({
      message: isActive
        ? `Organization "${updated.name}" activated`
        : `Organization "${updated.name}" deactivated`,
      organization: updated,
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ message: "Organization not found" });
    }
    next(error);
  }
}

export async function adminTakeDownEvent(req, res, next) {
  try {
    const { id } = req.params;
    const nextStatus =
      req.body.status === "DRAFT" || req.body.status === "CANCELLED"
        ? req.body.status
        : "CANCELLED";

    const updated = await prisma.event.update({
      where: { id },
      data: { status: nextStatus },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
      },
    });

    return res.json({
      message:
        nextStatus === "CANCELLED"
          ? `Event "${updated.title}" has been taken down`
          : `Event "${updated.title}" restored to Draft`,
      event: updated,
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ message: "Event not found" });
    }
    next(error);
  }
}
