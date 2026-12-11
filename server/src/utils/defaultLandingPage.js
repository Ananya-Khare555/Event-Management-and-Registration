export function buildDefaultLandingPageData(event) {
  return {
    templateId: "modern",
    headline: event.title,
    subheadline: `${event.category} • ${event.mode === "ONLINE" ? "Online Event" : event.venueOrLocation}`,
    description: event.description,
    highlights: [
      "Free registration with instant confirmation",
      event.mode === "ONLINE"
        ? "Join live from anywhere"
        : `In-person experience at ${event.venueOrLocation}`,
    ],
    bannerUrl: event.bannerUrl || null,
    themeConfig: {
      primaryColor: "#4f46e5",
      accentColor: "#0ea5e9",
      backgroundColor: "#f8fafc",
      fontFamily: "sans",
      cardStyle: "shadow",
    },
    sections: [
      {
        id: "sec-about",
        type: "about",
        title: "About the Event",
        enabled: true,
        order: 0,
        content: {
          body: event.description,
        },
      },
      {
        id: "sec-schedule",
        type: "schedule",
        title: "Event Schedule",
        enabled: true,
        order: 1,
        content: {
          items: [
            {
              time: event.startTime,
              title: "Opening & Check-in",
              description: "Welcome session and event kickoff.",
            },
          ],
        },
      },
      {
        id: "sec-speakers",
        type: "speakers",
        title: "Speakers & Guests",
        enabled: false,
        order: 2,
        content: {
          items: [],
        },
      },
      {
        id: "sec-sponsors",
        type: "sponsors",
        title: "Sponsors & Partners",
        enabled: false,
        order: 3,
        content: {
          items: [],
        },
      },
      {
        id: "sec-venue",
        type: "venue",
        title: "Venue Details",
        enabled: true,
        order: 4,
        content: {
          mode: event.mode,
          location: event.venueOrLocation,
          notes:
            event.mode === "ONLINE"
              ? "Access link details will be shared with registered attendees."
              : "Please carry your registration confirmation ID at entry.",
          mapLink: "",
        },
      },
      {
        id: "sec-faqs",
        type: "faqs",
        title: "Frequently Asked Questions",
        enabled: true,
        order: 5,
        content: {
          items: [
            {
              question: "Is there any registration fee?",
              answer: "No, registration for this event is completely free.",
            },
          ],
        },
      },
      {
        id: "sec-contact",
        type: "contact",
        title: "Contact Information",
        enabled: true,
        order: 6,
        content: {
          organizer: event.organizerDetails,
          contact: event.contactInfo,
          note: "",
        },
      },
    ],
  };
}
