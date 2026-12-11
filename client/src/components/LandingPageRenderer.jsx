import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Globe,
  HelpCircle,
  Mail,
  MapPin,
  Sparkles,
  User,
} from "lucide-react";
import { useState } from "react";
import { formatEventDate } from "../lib/formatters";
import { resolveMediaUrl } from "../lib/media";

const FONT_CLASS_MAP = {
  sans: "font-sans",
  serif: "font-serif",
  mono: "font-mono",
};

function toEmbedVideoUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  try {
    const u = new URL(rawUrl);
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      return v ? `https://www.youtube.com/embed/${v}` : null;
    }
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes("vimeo.com")) {
      const id = u.pathname.split("/").filter(Boolean)[0];
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

function FaqAccordion({ items }) {
  const [openIndex, setOpenIndex] = useState(0);
  if (!items || items.length === 0) return null;

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={idx}
            className="rounded-xl border border-slate-200 bg-white overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold text-slate-900 hover:bg-slate-50"
            >
              <span className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-slate-400 shrink-0" />
                {item.question || "Question"}
              </span>
              <ChevronDown
                className={`h-4 w-4 text-slate-400 transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-slate-100 px-4 py-3 text-sm text-slate-600 leading-relaxed">
                {item.answer || "Answer"}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function renderSectionBody(section, primaryColor, accentColor) {
  const content = section.content || {};

  switch (section.type) {
    case "about":
      return (
        <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
          {content.body || "Event details coming soon."}
        </p>
      );

    case "schedule": {
      const items = Array.isArray(content.items) ? content.items : [];
      if (items.length === 0) {
        return <p className="text-sm text-slate-500">Schedule coming soon.</p>;
      }
      return (
        <div className="space-y-3">
          {items.map((slot, idx) => (
            <div
              key={idx}
              className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <span
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold text-white shrink-0 self-start"
                style={{ backgroundColor: primaryColor }}
              >
                <Clock className="h-3.5 w-3.5" />
                {slot.time || "TBA"}
              </span>
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-slate-900">
                  {slot.title || "Session"}
                </h4>
                {slot.description && (
                  <p className="mt-1 text-xs sm:text-sm text-slate-600">
                    {slot.description}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      );
    }

    case "speakers": {
      const items = Array.isArray(content.items) ? content.items : [];
      if (items.length === 0) {
        return (
          <p className="text-sm text-slate-500">
            Speaker lineup will be announced soon.
          </p>
        );
      }
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((sp, idx) => {
            const photo = resolveMediaUrl(sp.photoUrl);
            return (
              <div
                key={idx}
                className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-white p-4"
              >
                {photo ? (
                  <img
                    src={photo}
                    alt={sp.name}
                    className="h-14 w-14 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: accentColor }}
                  >
                    <User className="h-6 w-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-900">
                    {sp.name || "Speaker"}
                  </h4>
                  {sp.role && (
                    <p
                      className="text-xs font-semibold"
                      style={{ color: primaryColor }}
                    >
                      {sp.role}
                    </p>
                  )}
                  {sp.bio && (
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      {sp.bio}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    case "sponsors": {
      const items = Array.isArray(content.items) ? content.items : [];
      if (items.length === 0) {
        return (
          <p className="text-sm text-slate-500">
            Sponsors &amp; partners will appear here.
          </p>
        );
      }
      return (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {items.map((sp, idx) => {
            const logo = resolveMediaUrl(sp.logoUrl);
            return (
              <div
                key={idx}
                className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-4 text-center"
              >
                {logo && (
                  <img
                    src={logo}
                    alt={sp.name}
                    className="mb-2.5 h-12 max-w-[140px] object-contain"
                  />
                )}
                <p className="text-sm font-bold text-slate-900">
                  {sp.name || "Sponsor"}
                </p>
                {sp.tier && (
                  <span
                    className="mt-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                    style={{ backgroundColor: accentColor }}
                  >
                    {sp.tier}
                  </span>
                )}
                {sp.website && (
                  <a
                    href={sp.website}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-medium hover:underline"
                    style={{ color: primaryColor }}
                  >
                    Visit
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            );
          })}
        </div>
      );
    }

    case "venue":
      return (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            {content.mode === "ONLINE" ? (
              <Globe className="h-4 w-4" style={{ color: primaryColor }} />
            ) : (
              <MapPin className="h-4 w-4" style={{ color: primaryColor }} />
            )}
            <span>
              {content.mode === "ONLINE" ? "Online / Virtual" : "Venue"}:{" "}
              {content.location || "To be announced"}
            </span>
          </div>
          {content.notes && (
            <p className="text-sm text-slate-600">{content.notes}</p>
          )}
          {content.mapLink && (
            <a
              href={content.mapLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline pt-1"
              style={{ color: primaryColor }}
            >
              Open Directions / Link
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      );

    case "faqs":
      return <FaqAccordion items={content.items || []} />;

    case "contact":
      return (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5 text-sm text-slate-700">
          <p className="font-semibold text-slate-900">
            Organizer: {content.organizer || "Event Organizer"}
          </p>
          <p className="inline-flex items-center gap-2 text-slate-600">
            <Mail className="h-4 w-4" style={{ color: primaryColor }} />
            {content.contact || "Contact info unavailable"}
          </p>
          {content.note && (
            <p className="text-xs text-slate-500 pt-1">{content.note}</p>
          )}
        </div>
      );

    default:
      return null;
  }
}

export default function LandingPageRenderer({
  event,
  landingPage,
  children,
}) {
  if (!event || !landingPage) return null;

  const theme = landingPage.themeConfig || {};
  const primaryColor = theme.primaryColor || "#4f46e5";
  const accentColor = theme.accentColor || "#0ea5e9";
  const backgroundColor = theme.backgroundColor || "#f8fafc";
  const fontClass = FONT_CLASS_MAP[theme.fontFamily] || "font-sans";
  const cardSurface =
    theme.cardStyle === "bordered"
      ? "bg-white border-2 border-slate-200"
      : "bg-white border border-slate-200/80 shadow-soft";

  const bannerSrc = resolveMediaUrl(landingPage.bannerUrl || event.bannerUrl);
  const logoSrc = resolveMediaUrl(event.logoUrl);
  const highlights = Array.isArray(landingPage.highlights)
    ? landingPage.highlights
    : [];
  const sections = Array.isArray(landingPage.sections)
    ? [...landingPage.sections]
        .filter((s) => s.enabled !== false)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    : [];

  const isMinimal = landingPage.templateId === "minimal";

  return (
    <div
      className={`min-h-full w-full ${fontClass}`}
      style={{ backgroundColor }}
    >
      {/* Hero Section */}
      {isMinimal ? (
        <header className="mx-auto max-w-4xl px-4 pt-10 pb-6 sm:px-6 text-center">
          <div className="flex flex-col items-center">
            {logoSrc && (
              <img
                src={logoSrc}
                alt={event.title}
                className="mb-4 h-16 w-16 rounded-2xl object-cover border border-slate-200 shadow-sm"
              />
            )}
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-white"
              style={{ backgroundColor: primaryColor }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {event.category}
            </span>
            <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              {landingPage.headline || event.title}
            </h1>
            {landingPage.subheadline && (
              <p className="mt-2 text-base text-slate-600 max-w-2xl">
                {landingPage.subheadline}
              </p>
            )}
          </div>

          {bannerSrc && (
            <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
              <img
                src={bannerSrc}
                alt={landingPage.headline}
                className="max-h-80 w-full object-cover"
              />
            </div>
          )}
        </header>
      ) : (
        <header
          className="relative text-white overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${primaryColor}, ${accentColor})`,
          }}
        >
          {bannerSrc && (
            <img
              src={bannerSrc}
              alt={landingPage.headline}
              className="absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-overlay"
            />
          )}
          <div className="relative mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              {logoSrc && (
                <img
                  src={logoSrc}
                  alt={event.title}
                  className="h-20 w-20 rounded-2xl object-cover border-2 border-white/30 bg-white/10 shadow-md shrink-0"
                />
              )}
              <div>
                <span className="inline-flex items-center rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                  {event.category}
                </span>
                <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">
                  {landingPage.headline || event.title}
                </h1>
                {landingPage.subheadline && (
                  <p className="mt-2 text-sm sm:text-base text-white/90 max-w-2xl">
                    {landingPage.subheadline}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 text-xs sm:text-sm font-medium text-white/95">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/20 px-3 py-1.5 backdrop-blur-sm">
                <Calendar className="h-4 w-4" />
                {formatEventDate(event.date)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/20 px-3 py-1.5 backdrop-blur-sm">
                <Clock className="h-4 w-4" />
                {event.startTime} - {event.endTime}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/20 px-3 py-1.5 backdrop-blur-sm">
                {event.mode === "ONLINE" ? (
                  <Globe className="h-4 w-4" />
                ) : (
                  <MapPin className="h-4 w-4" />
                )}
                {event.venueOrLocation}
              </span>
            </div>
          </div>
        </header>
      )}

      {/* Main Page Content */}
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
        {/* Quick Metadata Strip for Minimal Template */}
        {isMinimal && (
          <div
            className={`${cardSurface} rounded-2xl p-4 flex flex-wrap items-center justify-center gap-4 text-xs sm:text-sm text-slate-700`}
          >
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Calendar className="h-4 w-4" style={{ color: primaryColor }} />
              {formatEventDate(event.date)}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Clock className="h-4 w-4" style={{ color: primaryColor }} />
              {event.startTime} - {event.endTime}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              {event.mode === "ONLINE" ? (
                <Globe className="h-4 w-4" style={{ color: primaryColor }} />
              ) : (
                <MapPin className="h-4 w-4" style={{ color: primaryColor }} />
              )}
              {event.venueOrLocation}
            </span>
          </div>
        )}

        {/* Overview + Highlights Card */}
        {(landingPage.description || highlights.length > 0) && (
          <section className={`${cardSurface} rounded-2xl p-6 space-y-4`}>
            {landingPage.description && (
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {landingPage.description}
              </p>
            )}
            {highlights.length > 0 && (
              <div className="grid gap-2.5 sm:grid-cols-2 pt-1">
                {highlights.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-800 border border-slate-100"
                  >
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 mt-0.5"
                      style={{ color: primaryColor }}
                    />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Dynamic Sections */}
        {sections.map((section) => (
          <section
            key={section.id}
            className={`${cardSurface} rounded-2xl p-6 space-y-4`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="h-5 w-1.5 rounded-full"
                style={{ backgroundColor: primaryColor }}
              />
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {section.title}
              </h2>
            </div>
            {renderSectionBody(section, primaryColor, accentColor)}
          </section>
        ))}

        {/* Promotional Video (if configured) */}
        {event.promoVideoUrl && (
          <section className={`${cardSurface} rounded-2xl p-6 space-y-4`}>
            <div className="flex items-center gap-2.5">
              <span
                className="h-5 w-1.5 rounded-full"
                style={{ backgroundColor: primaryColor }}
              />
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                Event Highlights Video
              </h2>
            </div>
            {toEmbedVideoUrl(event.promoVideoUrl) ? (
              <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-black">
                <iframe
                  src={toEmbedVideoUrl(event.promoVideoUrl)}
                  title="Event Promotional Video"
                  className="h-full w-full"
                  allowFullScreen
                />
              </div>
            ) : (
              <a
                href={event.promoVideoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold hover:underline"
                style={{ color: primaryColor }}
              >
                Watch Promotional Video
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </section>
        )}

        {/* Event Photo Gallery (if configured) */}
        {Array.isArray(event.galleryImages) && event.galleryImages.length > 0 && (
          <section className={`${cardSurface} rounded-2xl p-6 space-y-4`}>
            <div className="flex items-center gap-2.5">
              <span
                className="h-5 w-1.5 rounded-full"
                style={{ backgroundColor: primaryColor }}
              />
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                Event Gallery
              </h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {event.galleryImages.map((imgUrl, idx) => (
                <img
                  key={idx}
                  src={resolveMediaUrl(imgUrl)}
                  alt={`${event.title} gallery ${idx + 1}`}
                  className="h-44 w-full rounded-xl object-cover border border-slate-200"
                />
              ))}
            </div>
          </section>
        )}

        {/* Slot for Ticket Categories & Dynamic Registration Form (Phase 7) */}
        {children}
      </main>

      <footer className="border-t border-slate-200/70 bg-white/60 py-5 text-center text-xs text-slate-500">
        Hosted on <span className="font-semibold text-slate-700">EventHub</span>
      </footer>
    </div>
  );
}
