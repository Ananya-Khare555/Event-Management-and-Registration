import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { prisma } from "../src/config/prisma.js";
import { validateDynamicResponses } from "../src/utils/defaultFormFields.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_ROOT = path.resolve(__dirname, "../uploads");

function extractCookieHeader(response) {
  const setCookie = response.headers.getSetCookie
    ? response.headers.getSetCookie()
    : [];
  if (setCookie.length === 0) return "";
  return setCookie.map((c) => c.split(";")[0]).join("; ");
}

describe("EventHub Platform API & Core Flows", () => {
  let server;
  let baseUrl = "";
  const createdOrgIds = [];
  const createdEventIds = [];
  const localUploadedFiles = [];

  const uniqueSuffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const orgAEmail = `orga-${uniqueSuffix}@example.com`;
  const orgBEmail = `orgb-${uniqueSuffix}@example.com`;
  const password = "Password123!";
  const eventSlug = `test-summit-${uniqueSuffix}`;

  let orgACookie = "";
  let orgBCookie = "";
  let adminCookie = "";
  let orgAId = "";
  let eventId = "";
  let ticketCategoryId = "";
  let registrationCode = "";

  before(async () => {
    await prisma.$connect();
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    try {
      if (createdEventIds.length > 0) {
        await prisma.registration.deleteMany({
          where: { eventId: { in: createdEventIds } },
        });
        await prisma.event.deleteMany({
          where: { id: { in: createdEventIds } },
        });
      }
      if (createdOrgIds.length > 0) {
        await prisma.organization.deleteMany({
          where: { id: { in: createdOrgIds } },
        });
      }
      for (const relPath of localUploadedFiles) {
        const cleanRel = relPath.replace(/^\/uploads\//, "");
        const abs = path.join(UPLOADS_ROOT, cleanRel);
        await fs.unlink(abs).catch(() => {});
      }
    } finally {
      if (server) {
        await new Promise((resolve) => server.close(resolve));
      }
      await prisma.$disconnect();
    }
  });

  it("returns 200 on /api/health", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, "ok");
  });

  it("validates dynamic form responses including FILE URLs and text rules", () => {
    const fields = [
      {
        fieldKey: "full_name",
        label: "Full Name",
        type: "SHORT_TEXT",
        isRequired: true,
        validationRules: { minLength: 3 },
      },
      {
        fieldKey: "email",
        label: "Email",
        type: "EMAIL",
        isRequired: true,
      },
      {
        fieldKey: "resume",
        label: "Resume",
        type: "FILE",
        isRequired: true,
      },
    ];

    const invalid = validateDynamicResponses(fields, {
      full_name: "Al",
      email: "bad-email",
      resume: "not-a-url",
    });
    assert.ok(invalid.errors.full_name);
    assert.ok(invalid.errors.email);
    assert.ok(invalid.errors.resume);

    const valid = validateDynamicResponses(fields, {
      full_name: "Alice Johnson",
      email: "alice@example.com",
      resume: "/uploads/submissions/resume.pdf",
    });
    assert.deepEqual(valid.errors, {});
    assert.equal(valid.cleanedResponses.full_name, "Alice Johnson");
  });

  it("enforces authentication and multi-tenant organization isolation", async () => {
    const unauthRes = await fetch(`${baseUrl}/api/events`);
    assert.equal(unauthRes.status, 401);

    const regARes = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Org Alpha",
        email: orgAEmail,
        phone: "+919876543210",
        password,
        description: "Alpha organizer for automated tests",
      }),
    });
    assert.equal(regARes.status, 201);
    const regAData = await regARes.json();
    orgAId = regAData.organization.id;
    createdOrgIds.push(orgAId);
    orgACookie = extractCookieHeader(regARes);
    assert.ok(orgACookie);

    const regBRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Org Beta",
        email: orgBEmail,
        phone: "+919876543211",
        password,
        description: "Beta organizer for isolation tests",
      }),
    });
    assert.equal(regBRes.status, 201);
    const regBData = await regBRes.json();
    createdOrgIds.push(regBData.organization.id);
    orgBCookie = extractCookieHeader(regBRes);
    assert.ok(orgBCookie);

    const futureDate = new Date(Date.now() + 7 * 86400000)
      .toISOString()
      .slice(0, 10);

    const createEventRes = await fetch(`${baseUrl}/api/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: orgACookie,
      },
      body: JSON.stringify({
        title: "Automated Test Summit",
        slug: eventSlug,
        description:
          "An automated test event verifying multi-tenancy, capacity, and uploads.",
        category: "Tech & Hackathon",
        date: futureDate,
        startTime: "10:00",
        endTime: "17:00",
        mode: "ONLINE",
        venueOrLocation: "https://meet.example.com/test",
        organizerDetails: "Org Alpha Team",
        contactInfo: orgAEmail,
        promoVideoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        totalCapacity: 1,
      }),
    });
    assert.equal(createEventRes.status, 201);
    const createdEvent = await createEventRes.json();
    eventId = createdEvent.event.id;
    createdEventIds.push(eventId);
    assert.equal(
      createdEvent.event.promoVideoUrl,
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
    );

    const crossOrgRes = await fetch(`${baseUrl}/api/events/${eventId}`, {
      headers: { Cookie: orgBCookie },
    });
    assert.equal(crossOrgRes.status, 403);
  });

  it("supports FILE upload, dynamic registration, atomic sold-out 409, chart data, and CSV export", async () => {
    const formRes = await fetch(`${baseUrl}/api/events/${eventId}/form-fields`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Cookie: orgACookie,
      },
      body: JSON.stringify({
        fields: [
          {
            fieldKey: "full_name",
            label: "Full Name",
            type: "SHORT_TEXT",
            isRequired: true,
          },
          {
            fieldKey: "email",
            label: "Email Address",
            type: "EMAIL",
            isRequired: true,
          },
          {
            fieldKey: "resume",
            label: "Resume PDF",
            type: "FILE",
            isRequired: true,
          },
        ],
      }),
    });
    assert.equal(formRes.status, 200);

    const ticketsRes = await fetch(`${baseUrl}/api/events/${eventId}/tickets`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Cookie: orgACookie,
      },
      body: JSON.stringify({
        categories: [
          {
            name: "General Pass",
            description: "Single test pass",
            quantity: 1,
          },
        ],
      }),
    });
    assert.equal(ticketsRes.status, 200);
    const ticketsData = await ticketsRes.json();
    ticketCategoryId = ticketsData.categories[0].id;

    const publishRes = await fetch(`${baseUrl}/api/events/${eventId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: orgACookie,
      },
      body: JSON.stringify({ status: "PUBLISHED" }),
    });
    assert.equal(publishRes.status, 200);

    const formData = new FormData();
    formData.append(
      "file",
      new Blob(["%PDF-1.4\n%Test Resume"], { type: "application/pdf" }),
      "test-resume.pdf"
    );

    const uploadRes = await fetch(
      `${baseUrl}/api/public/events/${eventSlug}/upload`,
      {
        method: "POST",
        body: formData,
      }
    );
    assert.equal(uploadRes.status, 201);
    const uploadData = await uploadRes.json();
    assert.ok(uploadData.url);
    if (uploadData.url.startsWith("/uploads/")) {
      localUploadedFiles.push(uploadData.url);
    }

    const firstRegRes = await fetch(
      `${baseUrl}/api/public/events/${eventSlug}/register`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketCategoryId,
          responses: {
            full_name: "Jane Doe",
            email: `jane-${uniqueSuffix}@example.com`,
            resume: uploadData.url,
          },
        }),
      }
    );
    assert.equal(firstRegRes.status, 201);
    const firstRegData = await firstRegRes.json();
    registrationCode = firstRegData.registration.registrationCode;
    assert.match(registrationCode, /^REG-\d{4}-[A-F0-9]+$/);

    const secondRegRes = await fetch(
      `${baseUrl}/api/public/events/${eventSlug}/register`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketCategoryId,
          responses: {
            full_name: "John Smith",
            email: `john-${uniqueSuffix}@example.com`,
            resume: uploadData.url,
          },
        }),
      }
    );
    assert.equal(secondRegRes.status, 409);

    const manageRes = await fetch(
      `${baseUrl}/api/events/${eventId}/registrations`,
      {
        headers: { Cookie: orgACookie },
      }
    );
    assert.equal(manageRes.status, 200);
    const manageData = await manageRes.json();
    assert.equal(manageData.registrations.length, 1);
    assert.equal(manageData.stats.totalRegistered, 1);
    assert.ok(Array.isArray(manageData.registrationsOverTime));
    assert.equal(manageData.registrationsOverTime.length, 1);
    assert.equal(manageData.registrationsOverTime[0].count, 1);

    const csvRes = await fetch(
      `${baseUrl}/api/events/${eventId}/registrations/export`,
      {
        headers: { Cookie: orgACookie },
      }
    );
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.ok(csvText.includes(registrationCode));
    assert.ok(csvText.includes("General Pass"));
  });

  it("supports Platform Admin overview, organization deactivation, and event takedown", async () => {
    const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: env.admin.email,
        password: env.admin.password,
      }),
    });
    assert.equal(loginRes.status, 200);
    adminCookie = extractCookieHeader(loginRes);
    assert.ok(adminCookie);

    const overviewRes = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(overviewRes.status, 200);
    const overviewData = await overviewRes.json();
    assert.ok(overviewData.organizations.some((o) => o.id === orgAId));
    assert.ok(overviewData.events.some((e) => e.id === eventId));

    const deactivateRes = await fetch(
      `${baseUrl}/api/admin/organizations/${orgAId}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: adminCookie,
        },
        body: JSON.stringify({ isActive: false }),
      }
    );
    assert.equal(deactivateRes.status, 200);

    const blockedLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: orgAEmail, password }),
    });
    assert.equal(blockedLoginRes.status, 403);

    const hiddenPublicRes = await fetch(
      `${baseUrl}/api/public/events/${eventSlug}`
    );
    assert.equal(hiddenPublicRes.status, 404);

    const reactivateRes = await fetch(
      `${baseUrl}/api/admin/organizations/${orgAId}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: adminCookie,
        },
        body: JSON.stringify({ isActive: true }),
      }
    );
    assert.equal(reactivateRes.status, 200);

    const takedownRes = await fetch(
      `${baseUrl}/api/admin/events/${eventId}/takedown`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: adminCookie,
        },
        body: JSON.stringify({ status: "CANCELLED" }),
      }
    );
    assert.equal(takedownRes.status, 200);
    const takedownData = await takedownRes.json();
    assert.equal(takedownData.event.status, "CANCELLED");
  });
});
