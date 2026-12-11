import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { saveImageFile } from "../services/uploadService.js";
import {
  COOKIE_NAME,
  getAuthCookieOptions,
  signAuthToken,
} from "../utils/jwt.js";
import {
  cleanText,
  isValidEmail,
  isValidPhone,
  normalizeEmail,
} from "../utils/validators.js";

function toSafeOrganization(org) {
  return {
    id: org.id,
    name: org.name,
    email: org.email,
    phone: org.phone,
    logoUrl: org.logoUrl,
    description: org.description,
    isActive: org.isActive,
    createdAt: org.createdAt,
    updatedAt: org.updatedAt,
  };
}

export async function registerOrganization(req, res, next) {
  try {
    const name = cleanText(req.body.name);
    const email = normalizeEmail(req.body.email);
    const phone = cleanText(req.body.phone);
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const description = cleanText(req.body.description);

    const fieldErrors = {};
    if (name.length < 2) {
      fieldErrors.name = "Organization name must be at least 2 characters";
    }
    if (!isValidEmail(email)) {
      fieldErrors.email = "Please enter a valid email address";
    }
    if (!isValidPhone(phone)) {
      fieldErrors.phone = "Please enter a valid phone number";
    }
    if (password.length < 6) {
      fieldErrors.password = "Password must be at least 6 characters";
    }
    if (!description || description.length < 10) {
      fieldErrors.description =
        "Please provide a short description (at least 10 characters)";
    }

    if (Object.keys(fieldErrors).length > 0) {
      return res.status(400).json({
        message: "Please fix the highlighted fields",
        errors: fieldErrors,
      });
    }

    const existing = await prisma.organization.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      return res.status(409).json({
        message: "An organization with this email is already registered",
      });
    }

    const logoUrl = req.file
      ? await saveImageFile(req.file, "organizations")
      : null;

    const passwordHash = await bcrypt.hash(password, 10);

    const organization = await prisma.organization.create({
      data: {
        name,
        email,
        phone,
        passwordHash,
        logoUrl,
        description,
      },
    });

    const token = signAuthToken({ organizationId: organization.id });
    res.cookie(COOKIE_NAME, token, getAuthCookieOptions());

    return res.status(201).json({
      message: "Organization registered successfully",
      organization: toSafeOrganization(organization),
    });
  } catch (error) {
    next(error);
  }
}

export async function loginOrganization(req, res, next) {
  try {
    const email = normalizeEmail(req.body.email);
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!isValidEmail(email) || !password) {
      return res
        .status(400)
        .json({ message: "Valid email and password are required" });
    }

    const organization = await prisma.organization.findUnique({
      where: { email },
    });

    if (!organization) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      organization.passwordHash
    );
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (!organization.isActive) {
      return res
        .status(403)
        .json({ message: "This organization account has been deactivated" });
    }

    const token = signAuthToken({ organizationId: organization.id });
    res.cookie(COOKIE_NAME, token, getAuthCookieOptions());

    return res.json({
      message: "Logged in successfully",
      organization: toSafeOrganization(organization),
    });
  } catch (error) {
    next(error);
  }
}

export function logoutOrganization(_req, res) {
  const cookieOpts = getAuthCookieOptions();
  res.clearCookie(COOKIE_NAME, {
    httpOnly: cookieOpts.httpOnly,
    sameSite: cookieOpts.sameSite,
    secure: cookieOpts.secure,
    path: cookieOpts.path,
  });

  return res.json({ message: "Logged out successfully" });
}

export function getCurrentOrganization(req, res) {
  return res.json({ organization: req.organization });
}
