import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Ban,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  EyeOff,
  Globe,
  ImagePlus,
  LayoutTemplate,
  Loader2,
  Lock,
  MapPin,
  Rocket,
  RotateCcw,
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
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState(false);

  const [form, setForm] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState("");
  const [removeBanner, setRemoveBanner] = useState(false);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [removeLogo, setRemoveLogo] = useState(false);
  const [existingGallery, setExistingGallery] = useState([]);
  const [newGalleryFiles, setNewGalleryFiles] = useState([]);

  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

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
        promoVideoUrl: ev.promoVideoUrl || "",
      });
      setBannerPreview(resolveMediaUrl(ev.bannerUrl));
      setLogoPreview(resolveMediaUrl(ev.logoUrl));
      setExistingGallery(Array.isArray(ev.galleryImages) ? ev.galleryImages : []);
      setNewGalleryFiles([]);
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

  async function handleCopySlug() {
    if (!event?.slug) return;
    const url = `${window.location.origin}/event/${event.slug}`;
    await navigator.clipboard.writeText(url);
    setCopiedSlug(true);
    setTimeout(() => setCopiedSlug(false), 2000);
  }

  async function handleStatusChange(nextStatus) {
    setUpdatingStatus(true);
    setSaveError("");
    setSaveSuccess("");
    try {
      const data = await apiRequest(`/events/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setEvent((prev) => ({ ...prev, status: data.event.status }));
      const messages = {
        PUBLISHED: "Event published! Your public landing page is now live.",
        DRAFT: "Event unpublished and moved back to Draft.",
        CLOSED: "Registrations have been closed for this event.",
        CANCELLED: "Event marked as cancelled.",
      };
      setSaveSuccess(messages[nextStatus] || "Event status updated.");
    } catch (err) {
      setSaveError(err.message || "Could not update event status");
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleDeleteEvent() {
    setDeleting(true);
    setSaveError("");
    try {
      await apiRequest(`/events/${id}`, { method: "DELETE" });
      navigate("/events");
    } catch (err) {
      setSaveError(err.message || "Could not delete event");
      setShowDeleteConfirm(false);
    } finally {
      setDeleting(false);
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
      payload.append("existingGalleryImages", JSON.stringify(existingGallery));
      for (const item of newGalleryFiles) {
        payload.append("gallery", item.file);
      }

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
      status: "Completed",
      active: true,
      onClick: () => setEditing(true),
    },
    {
      title: "2. Landing Page Builder",
      description: "Customize sections, colors, fonts, and preview.",
      icon: LayoutTemplate,
      status: "Open Builder",
      active: true,
      to: `/events/${id}/builder`,
    },
    {
      title: "3. Dynamic Registration Form",
      description: "Choose participant fields & validation rules.",
      icon: ClipboardList,
      status: "Open Form",
      active: true,
      to: `/events/${id}/form`,
    },
    {
      title: "4. Ticket Categories & Limits",
      description: "Configure free ticket passes & seat capacity.",
      icon: Ticket,
      status: "Open Tickets",
      active: true,
      to: `/events/${id}/tickets`,
    },
    {
      title: "5. Publish & Participants",
      description: "Go live, view attendees, and export CSV.",
      icon: Users,
      status: "Open Manager",
      active: true,
      to: `/events/${id}/manage`,
    },
  ];

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-4 animate-pulse">
          <div className="h-64 rounded-2xl border border-slate-200 bg-white" />
          <div className="grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-32 rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        </div>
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
              <h1 className="text-2xl font-extrabold text-slate-900">
                {event.title}
              </h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${statusStyle.classes}`}
              >
                {statusStyle.label}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Public URL:</span>
              <code className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700 border border-slate-200">
                /event/{event.slug}
              </code>
              <button
                type="button"
                onClick={handleCopySlug}
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 transition"
              >
                {copiedSlug ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    <span className="text-emerald-600">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to={`/events/${id}/builder`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition"
            >
              <LayoutTemplate className="h-4 w-4" />
              Landing Page Builder
            </Link>
            <Link
              to={`/events/${id}/form`}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition"
            >
              <ClipboardList className="h-4 w-4" />
              Form Builder
            </Link>
            <Link
              to={`/events/${id}/tickets`}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 transition"
            >
              <Ticket className="h-4 w-4" />
              Tickets
            </Link>
            <Link
              to={`/events/${id}/manage`}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-soft hover:bg-slate-50 transition"
            >
              <Users className="h-4 w-4" />
              Participants
            </Link>
            <button
              type="button"
              onClick={() => {
                setEditing((prev) => !prev);
                setSaveError("");
                setSaveSuccess("");
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-soft hover:bg-slate-50 transition"
            >
              <Edit3 className="h-4 w-4" />
              {editing ? "Cancel Editing" : "Edit Details & Media"}
            </button>
          </div>
        </div>

        {saveSuccess && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{saveSuccess}</span>
          </div>
        )}

        {saveError && !editing && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        {/* Publishing & Public Link Bar */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-soft flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-slate-900">
              {event.status === "PUBLISHED"
                ? "Your event is live and public"
                : event.status === "CLOSED"
                ? "Public page visible — registrations closed"
                : event.status === "CANCELLED"
                ? "Event is marked as cancelled"
                : "Ready to go live? Publish your event"}
            </p>
            <p className="text-xs text-slate-500">
              {event.status === "DRAFT"
                ? "Draft events are hidden from visitors until you publish them."
                : `Visitors can view your landing page at /event/${event.slug} without logging in.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {event.status !== "DRAFT" && (
              <a
                href={`/event/${event.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View Public Page
              </a>
            )}

            {event.status === "DRAFT" && (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => handleStatusChange("PUBLISHED")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition disabled:opacity-60"
              >
                {updatingStatus ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Rocket className="h-3.5 w-3.5" />
                )}
                Publish Event
              </button>
            )}

            {event.status === "PUBLISHED" && (
              <>
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => handleStatusChange("CLOSED")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition disabled:opacity-60"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Close Registrations
                </button>
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => handleStatusChange("DRAFT")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-60"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  Unpublish
                </button>
              </>
            )}

            {event.status === "CLOSED" && (
              <>
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => handleStatusChange("PUBLISHED")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition disabled:opacity-60"
                >
                  <Rocket className="h-3.5 w-3.5" />
                  Reopen Registrations
                </button>
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => handleStatusChange("DRAFT")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-60"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  Unpublish
                </button>
              </>
            )}

            {event.status === "CANCELLED" && (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => handleStatusChange("DRAFT")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-60"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore to Draft
              </button>
            )}

            {event.status !== "CANCELLED" && (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => handleStatusChange("CANCELLED")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition disabled:opacity-60"
              >
                <Ban className="h-3.5 w-3.5" />
                Cancel Event
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        </section>

        {/* Event Banner & Details Summary */}
        {!editing ? (
          <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-soft">
            {currentBanner ? (
              <div className="relative h-52 sm:h-64 w-full overflow-hidden border-b border-slate-200">
                <img
                  src={currentBanner}
                  alt={event.title}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/35 via-transparent to-transparent" />
              </div>
            ) : (
              <div className="h-28 w-full bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700" />
            )}
            <div className="p-6 flex flex-col sm:flex-row gap-5 items-start">
              {currentLogo && (
                <img
                  src={currentLogo}
                  alt="Event logo"
                  className="-mt-12 relative z-10 h-20 w-20 rounded-2xl object-cover border-4 border-white bg-white shadow-md shrink-0"
                />
              )}
              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap gap-2 text-xs font-semibold text-indigo-700">
                  <span className="rounded-full bg-indigo-50 px-3 py-0.5 ring-1 ring-inset ring-indigo-100">
                    {event.category}
                  </span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {event.description}
                </p>
                <div className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-3 text-xs font-medium text-slate-600">
                  <span className="inline-flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 border border-slate-200/70">
                    <Calendar className="h-4 w-4 text-indigo-600" />
                    {formatEventDate(event.date)}
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 border border-slate-200/70">
                    <Clock className="h-4 w-4 text-indigo-600" />
                    {event.startTime} - {event.endTime}
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 border border-slate-200/70 truncate">
                    {event.mode === "ONLINE" ? (
                      <Globe className="h-4 w-4 text-indigo-600 shrink-0" />
                    ) : (
                      <MapPin className="h-4 w-4 text-indigo-600 shrink-0" />
                    )}
                    <span className="truncate">{event.venueOrLocation}</span>
                  </span>
                </div>
                <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-6 text-xs text-slate-500">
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
            className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-soft space-y-5"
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
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Promotional Video Link (optional)
              </label>
              <input
                type="url"
                name="promoVideoUrl"
                value={form.promoVideoUrl || ""}
                onChange={handleChange}
                placeholder="https://www.youtube.com/watch?v=..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Event Gallery Images (optional)
              </label>
              <div className="flex flex-wrap gap-2.5 mb-2">
                {existingGallery.map((url, idx) => (
                  <div key={`ex-${idx}`} className="relative">
                    <img
                      src={resolveMediaUrl(url)}
                      alt={`Gallery ${idx + 1}`}
                      className="h-16 w-20 rounded-lg object-cover border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setExistingGallery((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      className="absolute -right-1.5 -top-1.5 rounded-full bg-white p-0.5 text-red-600 shadow border border-slate-200"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                {newGalleryFiles.map((item, idx) => (
                  <div key={`new-${idx}`} className="relative">
                    <img
                      src={item.preview}
                      alt="New gallery"
                      className="h-16 w-20 rounded-lg object-cover border border-indigo-300"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(item.preview);
                        setNewGalleryFiles((prev) =>
                          prev.filter((_, i) => i !== idx)
                        );
                      }}
                      className="absolute -right-1.5 -top-1.5 rounded-full bg-white p-0.5 text-red-600 shadow border border-slate-200"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
              {existingGallery.length + newGalleryFiles.length < 6 && (
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50">
                  <ImagePlus className="h-4 w-4 text-indigo-600" />
                  Add Gallery Photos
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => {
                      const remaining =
                        6 - (existingGallery.length + newGalleryFiles.length);
                      const added = Array.from(e.target.files || [])
                        .filter((f) => f.type.startsWith("image/"))
                        .slice(0, remaining)
                        .map((file) => ({
                          file,
                          preview: URL.createObjectURL(file),
                        }));
                      setNewGalleryFiles((prev) => [...prev, ...added]);
                    }}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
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
            Event Setup Checklist
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {setupModules.map(
              ({ title, description, icon: Icon, status, active, to, onClick }) => {
                const cardClass = `group rounded-2xl border p-5 text-left transition duration-200 ${active
                  ? "border-emerald-200/90 bg-white shadow-soft hover:border-indigo-300 hover:shadow-elevated"
                  : "border-slate-200/80 bg-white/70 opacity-85"
                  }`;
                const inner = (
                  <>
                    <div className="flex items-center justify-between">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ${active
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                          : "bg-slate-100 text-slate-500"
                          }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${active
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                          : "bg-slate-100 text-slate-500"
                          }`}
                      >
                        {status}
                        {active && <ArrowUpRight className="h-3 w-3" />}
                      </span>
                    </div>
                    <h3 className="mt-3.5 text-sm font-bold text-slate-900 group-hover:text-indigo-700 transition">
                      {title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      {description}
                    </p>
                  </>
                );

                if (to) {
                  return (
                    <Link key={title} to={to} className={cardClass}>
                      {inner}
                    </Link>
                  );
                }
                if (onClick) {
                  return (
                    <button
                      key={title}
                      type="button"
                      onClick={onClick}
                      className={cardClass}
                    >
                      {inner}
                    </button>
                  );
                }
                return (
                  <div key={title} className={cardClass}>
                    {inner}
                  </div>
                );
              }
            )}
          </div>
        </section>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              Delete &ldquo;{event.title}&rdquo;?
            </h3>
            <p className="text-sm text-slate-600">
              This will permanently remove the event, its landing page, form
              fields, ticket categories, and all registrations. This action
              cannot be undone.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Keep Event
              </button>
              <button
                type="button"
                onClick={handleDeleteEvent}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                {deleting ? "Deleting..." : "Delete Permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
