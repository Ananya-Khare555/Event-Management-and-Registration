import { ADMIN_COOKIE_NAME, verifyAuthToken } from "../utils/jwt.js";

export function requireAdmin(req, res, next) {
  try {
    const bearerHeader = req.headers.authorization;
    const bearerToken =
      bearerHeader && bearerHeader.startsWith("Bearer ")
        ? bearerHeader.slice(7)
        : null;

    const token = req.cookies?.[ADMIN_COOKIE_NAME] || bearerToken;
    if (!token) {
      return res.status(401).json({ message: "Admin authentication required" });
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch {
      return res
        .status(401)
        .json({ message: "Admin session expired or invalid" });
    }

    if (decoded?.role !== "PLATFORM_ADMIN" || !decoded?.email) {
      return res.status(403).json({ message: "Admin privileges required" });
    }

    req.admin = { email: decoded.email, role: decoded.role };
    next();
  } catch (error) {
    next(error);
  }
}
