import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const COOKIE_NAME = "eventhub_token";
export const ADMIN_COOKIE_NAME = "eventhub_admin_token";

export function signAuthToken(payload) {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export function verifyAuthToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

export function getAuthCookieOptions() {
  const isProd = env.nodeEnv === "production";
  return {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: "/",
  };
}
