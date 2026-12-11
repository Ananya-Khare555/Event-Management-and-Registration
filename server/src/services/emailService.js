import nodemailer from "nodemailer";
import { env } from "../config/env.js";

function createTransporter() {
  const { host, port, user, pass } = env.smtp;
  if (!host || !user || !pass) return null;

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendRegistrationConfirmationEmail({
  to,
  participantName,
  registrationCode,
  event,
  organization,
  ticketCategoryName,
}) {
  if (!to) {
    return { sent: false, reason: "No participant email provided" };
  }

  const transporter = createTransporter();
  if (!transporter) {
    console.log(
      `[Email Sandbox Info] SMTP not configured. Skipping email to ${to} for ${registrationCode}.`
    );
    return { sent: false, reason: "SMTP credentials not configured" };
  }

  const eventDate = new Date(event.date).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const subject = `Registration Confirmed: ${event.title} (${registrationCode})`;

  const text = [
    `Hi ${participantName},`,
    "",
    `Your registration for ${event.title} is confirmed!`,
    "",
    `Registration ID: ${registrationCode}`,
    `Ticket Category: ${ticketCategoryName} (Free)`,
    `Date: ${eventDate}`,
    `Time: ${event.startTime} - ${event.endTime}`,
    `${event.mode === "ONLINE" ? "Platform/Link" : "Venue"}: ${event.venueOrLocation}`,
    `Organized by: ${organization.name}`,
    "",
    "Please keep your Registration ID handy for check-in.",
  ].join("\n");

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #f8fafc; color: #0f172a;">
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px;">
        <p style="margin: 0 0 8px; font-size: 12px; font-weight: 700; color: #4f46e5; text-transform: uppercase; letter-spacing: 0.05em;">
          ${escapeHtml(organization.name)}
        </p>
        <h1 style="margin: 0 0 12px; font-size: 22px; color: #0f172a;">
          Registration Confirmed!
        </h1>
        <p style="margin: 0 0 20px; font-size: 14px; color: #475569; line-height: 1.6;">
          Hi ${escapeHtml(participantName)}, your spot for <strong>${escapeHtml(event.title)}</strong> is confirmed.
        </p>

        <div style="background: #eef2ff; border: 1px solid #c7d2fe; border-radius: 12px; padding: 16px; text-align: center; margin-bottom: 20px;">
          <div style="font-size: 11px; font-weight: 700; color: #4338ca; text-transform: uppercase;">Registration ID</div>
          <div style="margin-top: 4px; font-size: 20px; font-weight: 800; letter-spacing: 0.04em; color: #1e1b4b;">
            ${escapeHtml(registrationCode)}
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 13px; color: #334155;">
          <tr>
            <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: 600;">Ticket Pass</td>
            <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; text-align: right;">${escapeHtml(ticketCategoryName)} (Free)</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: 600;">Date</td>
            <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; text-align: right;">${escapeHtml(eventDate)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: 600;">Time</td>
            <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; text-align: right;">${escapeHtml(event.startTime)} - ${escapeHtml(event.endTime)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: 600;">${event.mode === "ONLINE" ? "Access / Link" : "Venue"}</td>
            <td style="padding: 8px 0; text-align: right;">${escapeHtml(event.venueOrLocation)}</td>
          </tr>
        </table>

        <p style="margin: 20px 0 0; font-size: 12px; color: #64748b;">
          Questions? Contact: ${escapeHtml(event.contactInfo)}
        </p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: env.smtp.from,
      to,
      subject,
      text,
      html,
    });
    return { sent: true };
  } catch (err) {
    console.error("Failed to send confirmation email:", err.message);
    return { sent: false, reason: err.message };
  }
}
