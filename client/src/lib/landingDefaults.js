export const TEMPLATE_OPTIONS = [
  {
    id: "modern",
    name: "Modern Hero",
    description: "Bold gradient/banner header with floating highlights",
  },
  {
    id: "minimal",
    name: "Minimal Editorial",
    description: "Clean centered typography with framed banner card",
  },
];

export const FONT_OPTIONS = [
  { id: "sans", label: "Modern Sans", className: "font-sans" },
  { id: "serif", label: "Editorial Serif", className: "font-serif" },
  { id: "mono", label: "Tech Mono", className: "font-mono" },
];

export const COLOR_PRESETS = [
  { name: "Indigo", primary: "#4f46e5", accent: "#0ea5e9", background: "#f8fafc" },
  { name: "Emerald", primary: "#059669", accent: "#14b8a6", background: "#f0fdf4" },
  { name: "Rose", primary: "#e11d48", accent: "#f97316", background: "#fff1f2" },
  { name: "Violet", primary: "#7c3aed", accent: "#ec4899", background: "#faf5ff" },
  { name: "Slate", primary: "#0f172a", accent: "#3b82f6", background: "#f8fafc" },
];

export const SECTION_TYPE_META = [
  { type: "about", label: "About the Event" },
  { type: "schedule", label: "Event Schedule" },
  { type: "speakers", label: "Speakers & Guests" },
  { type: "sponsors", label: "Sponsors & Partners" },
  { type: "venue", label: "Venue Details" },
  { type: "faqs", label: "FAQs" },
  { type: "contact", label: "Contact Information" },
];

export function createSectionByType(type, event) {
  const id = `sec-${type}-${Date.now()}`;
  switch (type) {
    case "about":
      return {
        id,
        type,
        title: "About the Event",
        enabled: true,
        content: { body: event?.description || "Share what makes this event special." },
      };
    case "schedule":
      return {
        id,
        type,
        title: "Event Schedule",
        enabled: true,
        content: {
          items: [
            {
              time: event?.startTime || "10:00",
              title: "Opening Session",
              description: "Welcome and introductions.",
            },
          ],
        },
      };
    case "speakers":
      return {
        id,
        type,
        title: "Speakers & Guests",
        enabled: true,
        content: {
          items: [
            {
              name: "Guest Speaker",
              role: "Industry Leader",
              bio: "Keynote session speaker.",
              photoUrl: "",
            },
          ],
        },
      };
    case "sponsors":
      return {
        id,
        type,
        title: "Sponsors & Partners",
        enabled: true,
        content: {
          items: [
            {
              name: "Partner Organization",
              tier: "Gold Sponsor",
              logoUrl: "",
              website: "",
            },
          ],
        },
      };
    case "venue":
      return {
        id,
        type,
        title: "Venue Details",
        enabled: true,
        content: {
          mode: event?.mode || "OFFLINE",
          location: event?.venueOrLocation || "",
          notes: "Entry passes and directions.",
          mapLink: "",
        },
      };
    case "faqs":
      return {
        id,
        type,
        title: "Frequently Asked Questions",
        enabled: true,
        content: {
          items: [
            {
              question: "Who can attend this event?",
              answer: "Anyone interested can register for free while seats last.",
            },
          ],
        },
      };
    case "contact":
    default:
      return {
        id,
        type: "contact",
        title: "Contact Information",
        enabled: true,
        content: {
          organizer: event?.organizerDetails || "",
          contact: event?.contactInfo || "",
          note: "",
        },
      };
  }
}
