import { prisma } from "../config/prisma.js";
import { COOKIE_NAME, verifyAuthToken } from "../utils/jwt.js";

const SAFE_ORG_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  logoUrl: true,
  description: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

export async function requireAuth(req, res, next) {
  try {
    const bearerHeader = req.headers.authorization;
    const bearerToken =
      bearerHeader && bearerHeader.startsWith("Bearer ")
        ? bearerHeader.slice(7)
        : null;

    const token = req.cookies?.[COOKIE_NAME] || bearerToken;
    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch {
      return res.status(401).json({ message: "Session expired or invalid" });
    }

    if (!decoded?.organizationId) {
      return res.status(401).json({ message: "Invalid authentication token" });
    }

    const organization = await prisma.organization.findUnique({
      where: { id: decoded.organizationId },
      select: SAFE_ORG_SELECT,
    });

    if (!organization) {
      return res.status(401).json({ message: "Organization account not found" });
    }

    if (!organization.isActive) {
      return res
        .status(403)
        .json({ message: "This organization account has been deactivated" });
    }

    req.organization = organization;
    next();
  } catch (error) {
    next(error);
  }
}

export async function requireEventOwner(req, res, next) {
  try {
    const eventId = req.params.eventId || req.params.id;
    if (!eventId) {
      return res.status(400).json({ message: "Event ID is required" });
    }

    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.organizationId !== req.organization.id) {
      return res
        .status(403)
        .json({ message: "Access denied: you can only manage your own events" });
    }

    req.event = event;
    next();
  } catch (error) {
    next(error);
  }
}
