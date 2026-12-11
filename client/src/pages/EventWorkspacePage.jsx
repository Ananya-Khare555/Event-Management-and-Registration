import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  Globe,
  ImagePlus,
  LayoutTemplate,
  Loader2,
  MapPin,
  Ticket,
  Trash2,
  Users,
} from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { apiRequest } from "../lib/api";
import { EVENT_STATUS_STYLES, formatEventDate } from "../lib/formatters";
import { resolveMediaUrl } from "../lib/media";

const CATEGORIES = [
  "Tech & Hackathon",
  "Workshop",
  "Conference",
  "Meetup",
  "Cultural & Fest",
  "Business & Startup",
  "Sports",
  "Other",
];

function toDateInputValue(isoDate) {
  if (!isoDate) return "";
  return new Date(isoDate).toISOString().slice(0, 10);
}

export default function EventWorkspacePage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);

  const [form, setForm] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState("");
  const [removeBanner, setRemoveBanner] = useState(false);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [removeLogo, setRemoveLogo] = useState(false);

  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const loadEvent = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest(`/events/${id}`);
      const ev = data.event;
      setEvent(ev);
      setForm({
        title: ev.title,
        slug: ev.slug,
        category: ev.category,
        description: ev.description,
        date: toDateInputValue(ev.date),
        startTime: ev.startTime,
        endTime: ev.endTime,
        mode: ev.mode,
        venueOrLocation: ev.venueOrLocation,
        organizerDetails: ev.organizerDetails,
        contactInfo: ev.contactInfo,
      });
      setBannerPreview(resolveMediaUrl(ev.bannerUrl));
      setLogoPreview(resolveMediaUrl(ev.logoUrl));
      setBannerFile(null);
      setLogoFile(null);
      setRemoveBanner(false);
      setRemoveLogo(false);
    } catch (err) {
      setError(err.message || "Could not load event");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setSaveError("");
    setSaveSuccess("");
  }

  function handleImageSelect(type, e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      setSaveError("Images must be JPG/PNG/WebP/GIF and 5 MB or smaller");
      return;
    }

    const url = URL.createObjectURL(file);
    if (type === "banner") {
      setBannerFile(file);
      setBannerPreview(url);
      setRemoveBanner(false);
    } else {
      setLogoFile(file);
      setLogoPreview(url);
      setRemoveLogo(false);
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setSaveError("");
    setSaveSuccess("");
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, val]) => payload.append(key, val));
      if (bannerFile) payload.append("banner", bannerFile);
      if (logoFile) payload.append("logo", logoFile);
      if (removeBanner) payload.append("removeBanner", "true");
      if (removeLogo) payload.append("removeLogo", "true");

      await apiRequest(`/events/${id}`, {
        method: "PUT",
        body: payload,
      });
      await loadEvent();
      setEditing(false);
      setSaveSuccess("Event details updated.");
    } catch (err) {
      setSaveError(err.message || "Failed to update event");
    } finally {
      setSaving(false);
    }
  }

  const setupModules = [
    {
      title: "1. Event Details & Media",
      description: "Basic info, date, venue/mode, banner and logo.",
      icon: CalendarDays,
      status: "Ready",
      active: true,
    },
    {
      title: "2. Landing Page Builder",
      description: "Customize sections, colors, fonts, and preview.",
      icon: LayoutTemplate,
      status: "Phase 4",
      active: false,
    },
    {
      title: "3. Dynamic Registration Form",
      description: "Choose participant fields & validation rules.",
      icon: ClipboardList,
      status: "Phase 5",
      active: false,
    },
    {
      title: "4. Ticket Categories & Limits",
      description: "Configure free ticket passes & seat capacity.",
      icon: Ticket,
      status: "Phase 6",
      active: false,
    },
    {
      title: "5. Publish & Participants",
      description: "Go live, view attendees, and export CSV.",
      icon: Users,
      status: "Phases 7–9",
      active: false,
    },
  ];

  if (loading) {
    return (
      <DashboardLayout>
        <div className="h-64 rounded-2xl border border-slate-200 bg-white animate-pulse" />
      </DashboardLayout>
    );
  }

  if (error || !event) {
    return (
      <DashboardLayout>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700 space-y-3">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-5 w-5" />
            <span>{error || "Event not found"}</span>
          </div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-semibold underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const statusStyle =
    EVENT_STATUS_STYLES[event.status] || EVENT_STATUS_STYLES.DRAFT;
  const currentBanner = resolveMediaUrl(event.bannerUrl);
  const currentLogo = resolveMediaUrl(event.logoUrl);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All Events
            </Link>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">
                {event.title}
              </h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${statusStyle.classes}`}
              >
                {statusStyle.label}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Public link (after publish):{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
                /event/{event.slug}
              </code>
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditing((prev) => !prev);
              setSaveError("");
              setSaveSuccess("");
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition shrink-0"
          >
            <Edit3 className="h-4 w-4" />
            {editing ? "Cancel Editing" : "Edit Details & Media"}
          </button>
        </div>

        {saveSuccess && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{saveSuccess}</span>
          </div>
        )}

        {/* Event Banner & Details Summary */}
        {!editing ? (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {currentBanner && (
              <img
                src={currentBanner}
                alt={event.title}
                className="h-48 sm:h-60 w-full object-cover border-b border-slate-200"
              />
            )}
            <div className="p-6 flex flex-col sm:flex-row gap-5 items-start">
              {currentLogo && (
                <img
                  src={currentLogo}
                  alt="Event logo"
                  className="h-16 w-16 rounded-xl object-cover border border-slate-200 shrink-0"
                />
              )}
              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap gap-2 text-xs font-medium text-indigo-700">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5">
                    {event.category}
                  </span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {event.description}
                </p>
                <div className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    {formatEventDate(event.date)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-slate-400" />
                    {event.startTime} - {event.endTime}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    {event.mode === "ONLINE" ? (
                      <Globe className="h-4 w-4 text-slate-400" />
                    ) : (
                      <MapPin className="h-4 w-4 text-slate-400" />
                    )}
                    {event.venueOrLocation}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-6 text-xs text-slate-500">
                  <span>
                    <strong className="text-slate-700">Organizer:</strong>{" "}
                    {event.organizerDetails}
                  </span>
                  <span>
                    <strong className="text-slate-700">Contact:</strong>{" "}
                    {event.contactInfo}
                  </span>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <form
            onSubmit={handleSave}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
          >
            <h2 className="text-base font-bold text-slate-900">
              Edit Event Details &amp; Media
            </h2>

            {saveError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{saveError}</span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Event Name *
                </label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  URL Slug *
                </label>
                <input
                  name="slug"
                  value={form.slug}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Category *
                </label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Date *
                </label>
                <input
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Start Time *
                </label>
                <input
                  type="time"
                  name="startTime"
                  value={form.startTime}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  End Time *
                </label>
                <input
                  type="time"
                  name="endTime"
                  value={form.endTime}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Mode *
                </label>
                <select
                  name="mode"
                  value={form.mode}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="OFFLINE">Offline</option>
                  <option value="ONLINE">Online</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700">
                  Venue / Link *
                </label>
                <input
                  name="venueOrLocation"
                  value={form.venueOrLocation}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Description *
              </label>
              <textarea
                name="description"
                rows={3}
                value={form.description}
                onChange={handleChange}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Organizer Details *
                </label>
                <input
                  name="organizerDetails"
                  value={form.organizerDetails}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Contact Info *
                </label>
                <input
                  name="contactInfo"
                  value={form.contactInfo}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Event Banner
                </label>
                {bannerPreview ? (
                  <div className="relative">
                    <img
                      src={bannerPreview}
                      alt="Banner"
                      className="h-28 w-full rounded-xl object-cover border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setBannerFile(null);
                        setBannerPreview("");
                        setRemoveBanner(true);
                      }}
                      className="absolute right-2 top-2 rounded-lg bg-white p-1.5 text-red-600 shadow"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-3 text-xs font-medium text-slate-600 hover:bg-slate-50">
                    <ImagePlus className="h-4 w-4 text-indigo-600" />
                    Upload new banner
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageSelect("banner", e)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Event Logo
                </label>
                {logoPreview ? (
                  <div className="relative inline-block">
                    <img
                      src={logoPreview}
                      alt="Logo"
                      className="h-20 w-20 rounded-xl object-cover border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setLogoFile(null);
                        setLogoPreview("");
                        setRemoveLogo(true);
                      }}
                      className="absolute -right-2 -top-2 rounded-full bg-white p-1 text-red-600 shadow border border-slate-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-3 text-xs font-medium text-slate-600 hover:bg-slate-50">
                    <ImagePlus className="h-4 w-4 text-indigo-600" />
                    Upload new logo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageSelect("logo", e)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        )}

        {/* Event Setup Checklist */}
        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">
            Event Setup Workflow
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {setupModules.map(({ title, description, icon: Icon, status, active }) => (
              <div
                key={title}
                className={`rounded-2xl border p-5 ${
                  active
                    ? "border-emerald-200 bg-emerald-50/40"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                      active
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      active
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {status}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900">{title}</h3>
                <p className="mt-1 text-xs text-slate-600">{description}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
