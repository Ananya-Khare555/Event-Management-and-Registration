import bcrypt from "bcryptjs";
import { prisma } from "../src/config/prisma.js";
import { buildDefaultLandingPageData } from "../src/utils/defaultLandingPage.js";

async function main() {
  const demoEmail = "demo@eventhub.local";
  const passwordHash = await bcrypt.hash("Demo@12345", 10);

  const org = await prisma.organization.upsert({
    where: { email: demoEmail },
    update: {},
    create: {
      name: "Campus Tech Collective",
      email: demoEmail,
      phone: "+91 9876543210",
      passwordHash,
      description:
        "Student-run developer community hosting hackathons, workshops, and annual tech summits.",
      isActive: true,
    },
  });

  const slug = "techfest-demo-2027";
  const existingEvent = await prisma.event.findUnique({ where: { slug } });

  if (!existingEvent) {
    const eventDate = new Date();
    eventDate.setDate(eventDate.getDate() + 30);

    const created = await prisma.event.create({
      data: {
        organizationId: org.id,
        title: "TechFest Annual Summit 2027",
        slug,
        description:
          "Two days of engineering talks, hands-on workshops, and networking with builders across the campus.",
        category: "Tech & Hackathon",
        date: eventDate,
        startTime: "10:00",
        endTime: "17:00",
        mode: "OFFLINE",
        venueOrLocation: "Main Auditorium, Innovation Block",
        organizerDetails: "Campus Tech Collective",
        contactInfo: demoEmail,
        status: "PUBLISHED",
      },
    });

    await prisma.landingPage.create({
      data: {
        eventId: created.id,
        ...buildDefaultLandingPageData(created),
      },
    });

    await prisma.formField.createMany({
      data: [
        {
          eventId: created.id,
          label: "Full Name",
          fieldKey: "full_name",
          type: "SHORT_TEXT",
          placeholder: "Enter your full name",
          required: true,
          order: 0,
        },
        {
          eventId: created.id,
          label: "Email Address",
          fieldKey: "email",
          type: "EMAIL",
          placeholder: "you@example.com",
          required: true,
          order: 1,
        },
        {
          eventId: created.id,
          label: "Phone Number",
          fieldKey: "phone",
          type: "PHONE",
          placeholder: "+91 9876543210",
          required: true,
          order: 2,
        },
        {
          eventId: created.id,
          label: "College / Organization",
          fieldKey: "organization_name",
          type: "SHORT_TEXT",
          placeholder: "Your college or company",
          required: false,
          order: 3,
        },
      ],
    });

    await prisma.ticketCategory.createMany({
      data: [
        {
          eventId: created.id,
          name: "General Pass",
          description: "Full access to all keynote sessions and expo booths",
          quantity: 100,
          order: 0,
        },
        {
          eventId: created.id,
          name: "Student Pass",
          description: "Free student entry pass (bring valid college ID)",
          quantity: 50,
          order: 1,
        },
      ],
    });
  }

  console.log("Seed complete. Demo org:", demoEmail, "/ Demo@12345");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
