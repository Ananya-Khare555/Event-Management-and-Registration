import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Globe,
  ImagePlus,
  Loader2,
  MapPin,
  Trash2,
} from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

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

const STEPS = [
  { id: 1, label: "Basic Details" },
  { id: 2, label: "Date & Venue" },
  { id: 3, label: "Media & Review" },
];

function slugifyPreview(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function CreateEventPage() {
  const { organization } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [slugTouched, setSlugTouched] = useState(false);

  const [form, setForm] = useState({
    title: "",
    slug: "",
    category: "Tech & Hackathon",
    description: "",
    date: "",
    startTime: "10:00",
    endTime: "17:00",
    mode: "OFFLINE",
    venueOrLocation: "",
    organizerDetails: organization?.name || "",
    contactInfo: organization?.email || "",
    promoVideoUrl: "",
  });

  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState("");
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [galleryItems, setGalleryItems] = useState([]); // { file, preview }
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [checkingSlug, setCheckingSlug] = useState(false);
  const [slugAvailable, setSlugAvailable] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const candidate = form.slug.trim();
    if (!candidate || !/^[a-z0-9-]+$/.test(candidate)) {
      setSlugAvailable(null);
      setCheckingSlug(false);
      return;
    }

    let cancelled = false;
    setCheckingSlug(true);
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest(
          `/events/check-slug?slug=${encodeURIComponent(candidate)}`
        );
        if (cancelled) return;
        setSlugAvailable(res.available);
        if (!res.available) {
          setErrors((prev) => ({
            ...prev,
            slug: "This public URL slug is already taken",
          }));
        }
      } catch {
        if (!cancelled) setSlugAvailable(null);
      } finally {
        if (!cancelled) setCheckingSlug(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form.slug]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === "title" && !slugTouched) {
        updated.slug = slugifyPreview(value);
      }
      return updated;
    });
    if (name === "slug") {
      setSlugTouched(true);
    }
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setServerError("");
  }

  function handleImageSelect(type, e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrors((prev) => ({
        ...prev,
        [type]: "Please select a JPG, PNG, WebP, or GIF image",
      }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        [type]: "Image must be 5 MB or smaller",
      }));
      return;
    }

    setErrors((prev) => ({ ...prev, [type]: "" }));
    const previewUrl = URL.createObjectURL(file);
    if (type === "banner") {
      if (bannerPreview) URL.revokeObjectURL(bannerPreview);
      setBannerFile(file);
      setBannerPreview(previewUrl);
    } else {
      if (logoPreview) URL.revokeObjectURL(logoPreview);
      setLogoFile(file);
      setLogoPreview(previewUrl);
    }
  }

  function removeImage(type) {
    if (type === "banner") {
      if (bannerPreview) URL.revokeObjectURL(bannerPreview);
      setBannerFile(null);
      setBannerPreview("");
    } else {
      if (logoPreview) URL.revokeObjectURL(logoPreview);
      setLogoFile(null);
      setLogoPreview("");
    }
  }

  function validateStep(currentStep) {
    const nextErrors = {};

    if (currentStep === 1) {
      if (form.title.trim().length < 3) {
        nextErrors.title = "Event name must be at least 3 characters";
      }
      if (!form.category.trim()) {
        nextErrors.category = "Please choose a category";
      }
      if (form.description.trim().length < 15) {
        nextErrors.description =
          "Please write a description (at least 15 characters)";
      }
      if (form.slug.trim() && !/^[a-z0-9-]+$/.test(form.slug.trim())) {
        nextErrors.slug =
          "URL slug can only contain lowercase letters, numbers, and hyphens";
      }
    }

    if (currentStep === 2) {
      if (!form.date) {
        nextErrors.date = "Event date is required";
      }
      if (!form.startTime) {
        nextErrors.startTime = "Start time is required";
      }
      if (!form.endTime) {
        nextErrors.endTime = "End time is required";
      } else if (form.startTime && form.endTime <= form.startTime) {
        nextErrors.endTime = "End time must be after start time";
      }
      if (form.venueOrLocation.trim().length < 3) {
        nextErrors.venueOrLocation =
          form.mode === "ONLINE"
            ? "Please enter a meeting link or online platform"
            : "Please enter the venue address";
      }
      if (form.organizerDetails.trim().length < 3) {
        nextErrors.organizerDetails = "Organizer details are required";
      }
      if (form.contactInfo.trim().length < 3) {
        nextErrors.contactInfo = "Contact info is required";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function goNext(e) {
    if (e) e.preventDefault();
    if (!validateStep(step)) return;

    if (step === 1 && form.slug.trim()) {
      setCheckingSlug(true);
      try {
        const res = await apiRequest(
          `/events/check-slug?slug=${encodeURIComponent(form.slug.trim())}`
        );
        setSlugAvailable(res.available);
        if (!res.available) {
          setErrors((prev) => ({
            ...prev,
            slug: "This public URL slug is already taken",
          }));
          return;
        }
      } catch {
        // Fall through to server validation if check fails transiently
      } finally {
        setCheckingSlug(false);
      }
    }

    setStep((prev) => Math.min(prev + 1, 3));
  }

  async function handleSubmit(e) {
    if (e) e.preventDefault();
    if (step !== 3) return;
    if (!validateStep(1) || !validateStep(2)) return;

    setSubmitting(true);
    setServerError("");
    try {
      const payload = new FormData();
      payload.append("title", form.title.trim());
      payload.append("slug", slugifyPreview(form.slug || form.title));
      payload.append("category", form.category.trim());
      payload.append("description", form.description.trim());
      payload.append("date", form.date);
      payload.append("startTime", form.startTime);
      payload.append("endTime", form.endTime);
      payload.append("mode", form.mode);
      payload.append("venueOrLocation", form.venueOrLocation.trim());
      payload.append("organizerDetails", form.organizerDetails.trim());
      payload.append("contactInfo", form.contactInfo.trim());
      if (bannerFile) payload.append("banner", bannerFile);
      if (logoFile) payload.append("logo", logoFile);
      if (form.promoVideoUrl.trim()) {
        payload.append("promoVideoUrl", form.promoVideoUrl.trim());
      }
      for (const item of galleryItems) {
        payload.append("gallery", item.file);
      }

      const data = await apiRequest("/events", {
        method: "POST",
        body: payload,
      });

      navigate(`/events/${data.event.id}`);
    } catch (err) {
      if (err.data?.errors) {
        setErrors(err.data.errors);
        if (err.data.errors.slug || err.data.errors.title) {
          setStep(1);
        }
      }
      setServerError(err.message || "Could not create event");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </Link>
            <h1 className="mt-1.5 text-2xl font-bold text-slate-900">
              Create New Event
            </h1>
          </div>
        </div>

        {/* Stepper Header */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-soft">
          <ol className="grid grid-cols-3 gap-2">
            {STEPS.map((item) => {
              const isCompleted = step > item.id;
              const isCurrent = step === item.id;
              return (
                <li
                  key={item.id}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold transition ${
                    isCurrent
                      ? "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100"
                      : isCompleted
                      ? "bg-emerald-50/70 text-emerald-700"
                      : "text-slate-400"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      isCurrent
                        ? "bg-indigo-600 text-white shadow-sm"
                        : isCompleted
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {isCompleted ? <Check className="h-3.5 w-3.5" /> : item.id}
                  </span>
                  <span className="truncate">{item.label}</span>
                </li>
              );
            })}
          </ol>
        </div>

        {serverError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-soft space-y-6"
          noValidate
        >
          {/* Step 1: Basic Details */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="title"
                  className="block text-sm font-medium text-slate-700"
                >
                  Event Name *
                </label>
                <input
                  id="title"
                  name="title"
                  type="text"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. TechFest 2027"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {errors.title && (
                  <p className="mt-1 text-xs text-red-600">{errors.title}</p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="category"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Category *
                  </label>
                  <select
                    id="category"
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  {errors.category && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.category}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="slug"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Public Event URL Slug
                  </label>
                  <div className="mt-1.5 flex rounded-xl border border-slate-300 overflow-hidden focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
                    <span className="bg-slate-50 px-3 py-2.5 text-xs text-slate-500 border-r border-slate-200 flex items-center">
                      /event/
                    </span>
                    <input
                      id="slug"
                      name="slug"
                      type="text"
                      value={form.slug}
                      onChange={handleChange}
                      placeholder="techfest-2027"
                      className="w-full px-3 py-2.5 text-sm focus:outline-none"
                    />
                  </div>
                  {errors.slug ? (
                    <p className="mt-1 text-xs text-red-600">{errors.slug}</p>
                  ) : checkingSlug ? (
                    <p className="mt-1 text-xs text-slate-500">
                      Checking URL availability...
                    </p>
                  ) : slugAvailable === true && form.slug.trim() ? (
                    <p className="mt-1 text-xs text-emerald-600">
                      URL slug is available
                    </p>
                  ) : null}
                </div>
              </div>

              <div>
                <label
                  htmlFor="description"
                  className="block text-sm font-medium text-slate-700"
                >
                  Event Description *
                </label>
                <textarea
                  id="description"
                  name="description"
                  rows={4}
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe what attendees will experience, who should join, and key highlights..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.description}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Date, Time, Mode & Location */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="date"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Event Date *
                  </label>
                  <input
                    id="date"
                    name="date"
                    type="date"
                    value={form.date}
                    onChange={handleChange}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  {errors.date && (
                    <p className="mt-1 text-xs text-red-600">{errors.date}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="startTime"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Start Time *
                  </label>
                  <input
                    id="startTime"
                    name="startTime"
                    type="time"
                    value={form.startTime}
                    onChange={handleChange}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  {errors.startTime && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.startTime}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="endTime"
                    className="block text-sm font-medium text-slate-700"
                  >
                    End Time *
                  </label>
                  <input
                    id="endTime"
                    name="endTime"
                    type="time"
                    value={form.endTime}
                    onChange={handleChange}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  {errors.endTime && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.endTime}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium text-slate-700 mb-2">
                  Event Mode *
                </span>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    {
                      value: "OFFLINE",
                      label: "Offline / In-Person",
                      icon: MapPin,
                    },
                    {
                      value: "ONLINE",
                      label: "Online / Virtual",
                      icon: Globe,
                    },
                  ].map(({ value, label, icon: Icon }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, mode: value }))
                      }
                      className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                        form.mode === value
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="venueOrLocation"
                  className="block text-sm font-medium text-slate-700"
                >
                  {form.mode === "ONLINE"
                    ? "Meeting Link / Platform *"
                    : "Venue / Location *"}
                </label>
                <input
                  id="venueOrLocation"
                  name="venueOrLocation"
                  type="text"
                  value={form.venueOrLocation}
                  onChange={handleChange}
                  placeholder={
                    form.mode === "ONLINE"
                      ? "e.g. Zoom / Google Meet link (or TBD)"
                      : "e.g. Main Auditorium, Block A, Pune"
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {errors.venueOrLocation && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.venueOrLocation}
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="organizerDetails"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Organizer Details *
                  </label>
                  <input
                    id="organizerDetails"
                    name="organizerDetails"
                    type="text"
                    value={form.organizerDetails}
                    onChange={handleChange}
                    placeholder="Organization / Host team name"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  {errors.organizerDetails && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.organizerDetails}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contactInfo"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Contact Information *
                  </label>
                  <input
                    id="contactInfo"
                    name="contactInfo"
                    type="text"
                    value={form.contactInfo}
                    onChange={handleChange}
                    placeholder="Email or phone for attendee queries"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  {errors.contactInfo && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.contactInfo}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Media & Review */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Event Banner (optional — recommended 16:9)
                </label>
                {bannerPreview ? (
                  <div className="relative rounded-xl overflow-hidden border border-slate-200">
                    <img
                      src={bannerPreview}
                      alt="Event banner preview"
                      className="h-44 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage("banner")}
                      className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-red-600 shadow hover:bg-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                ) : (
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center hover:border-indigo-400 hover:bg-indigo-50/40 transition">
                    <ImagePlus className="h-7 w-7 text-indigo-600" />
                    <span className="mt-2 text-sm font-medium text-slate-700">
                      Upload Event Banner
                    </span>
                    <span className="mt-0.5 text-xs text-slate-500">
                      PNG, JPG, WebP up to 5 MB
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={(e) => handleImageSelect("banner", e)}
                      className="hidden"
                    />
                  </label>
                )}
                {errors.banner && (
                  <p className="mt-1 text-xs text-red-600">{errors.banner}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Event Logo / Icon (optional)
                </label>
                <div className="flex items-center gap-4">
                  {logoPreview ? (
                    <div className="relative">
                      <img
                        src={logoPreview}
                        alt="Event logo preview"
                        className="h-20 w-20 rounded-xl object-cover border border-slate-200"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage("logo")}
                        className="absolute -right-2 -top-2 rounded-full bg-white p-1 text-red-600 shadow border border-slate-200 hover:bg-red-50"
                        aria-label="Remove event logo"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-600 hover:border-indigo-400 hover:bg-indigo-50/40 transition">
                      <ImagePlus className="h-5 w-5 text-indigo-600" />
                      <span>Upload Event Logo</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={(e) => handleImageSelect("logo", e)}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
                {errors.logo && (
                  <p className="mt-1 text-xs text-red-600">{errors.logo}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="promoVideoUrl"
                  className="block text-sm font-medium text-slate-700"
                >
                  Promotional Video Link (optional — YouTube / Vimeo / MP4)
                </label>
                <input
                  id="promoVideoUrl"
                  name="promoVideoUrl"
                  type="url"
                  value={form.promoVideoUrl}
                  onChange={handleChange}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Additional Event Gallery Images (optional, up to 6)
                </label>
                {galleryItems.length > 0 && (
                  <div className="mb-3 grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                    {galleryItems.map((item, idx) => (
                      <div key={idx} className="relative">
                        <img
                          src={item.preview}
                          alt={`Gallery ${idx + 1}`}
                          className="h-16 w-full rounded-lg object-cover border border-slate-200"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            URL.revokeObjectURL(item.preview);
                            setGalleryItems((prev) =>
                              prev.filter((_, i) => i !== idx)
                            );
                          }}
                          className="absolute -right-1.5 -top-1.5 rounded-full bg-white p-0.5 text-red-600 shadow border border-slate-200"
                          aria-label="Remove gallery image"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {galleryItems.length < 6 && (
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs sm:text-sm font-medium text-slate-600 hover:border-indigo-400 hover:bg-indigo-50/40 transition">
                    <ImagePlus className="h-4 w-4 text-indigo-600" />
                    <span>Add Gallery Photos ({galleryItems.length}/6)</span>
                    <input
                      type="file"
                      multiple
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={(e) => {
                        const files = Array.from(e.target.files || [])
                          .filter(
                            (f) =>
                              f.type.startsWith("image/") &&
                              f.size <= 5 * 1024 * 1024
                          )
                          .slice(0, 6 - galleryItems.length)
                          .map((file) => ({
                            file,
                            preview: URL.createObjectURL(file),
                          }));
                        setGalleryItems((prev) => [...prev, ...files]);
                      }}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* Summary Card */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
                <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-indigo-600" />
                  Event Summary (Saved as Draft)
                </h3>
                <div className="grid gap-2 sm:grid-cols-2 text-xs text-slate-600 pt-1">
                  <p>
                    <strong className="text-slate-800">Name:</strong>{" "}
                    {form.title}
                  </p>
                  <p>
                    <strong className="text-slate-800">Category:</strong>{" "}
                    {form.category}
                  </p>
                  <p>
                    <strong className="text-slate-800">Date &amp; Time:</strong>{" "}
                    {form.date} ({form.startTime} - {form.endTime})
                  </p>
                  <p>
                    <strong className="text-slate-800">Mode:</strong>{" "}
                    {form.mode} — {form.venueOrLocation}
                  </p>
                  <p>
                    <strong className="text-slate-800">URL Slug:</strong>{" "}
                    /event/{slugifyPreview(form.slug || form.title) || "event"}
                  </p>
                  <p>
                    <strong className="text-slate-800">Organizer:</strong>{" "}
                    {form.organizerDetails}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-5">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((prev) => prev - 1)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                <ArrowLeft className="h-4 w-4" />
                Previous
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                key="next-step-btn"
                type="button"
                onClick={goNext}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition"
              >
                Next Step
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                key="create-event-btn"
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? "Creating event..." : "Create Event"}
              </button>
            )}
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
