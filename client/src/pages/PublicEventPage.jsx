import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowDown,
  Building2,
  CalendarDays,
  Check,
  Lock,
  Share2,
  Ticket,
} from "lucide-react";
import DynamicRegistrationForm from "../components/DynamicRegistrationForm";
import LandingPageRenderer from "../components/LandingPageRenderer";
import { apiRequest } from "../lib/api";
import { validateClientFormResponses } from "../lib/formFieldPresets";
import { resolveMediaUrl } from "../lib/media";

export default function PublicEventPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [formValues, setFormValues] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadPublicEvent = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    try {
      const res = await apiRequest(`/public/events/${encodeURIComponent(slug)}`);
      setData(res);
      const firstAvailable = (res.ticketCategories || []).find(
        (c) => c.remainingSeats > 0
      );
      setSelectedCategoryId(
        firstAvailable?.id || res.ticketCategories?.[0]?.id || ""
      );
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadPublicEvent();
  }, [loadPublicEvent]);

  async function handleShare() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleFieldChange(key, value) {
    setFormValues((prev) => ({ ...prev, [key]: value }));
    setFormErrors((prev) => ({ ...prev, [key]: "" }));
    setSubmitError("");
  }

  async function handleParticipantFileUpload(file) {
    const fd = new FormData();
    fd.append("file", file);
    const res = await apiRequest(`/public/events/${encodeURIComponent(slug)}/upload`, {
      method: "POST",
      body: fd,
    });
    return res.url;
  }

  async function handleRegisterSubmit(e) {
    e.preventDefault();
    setSubmitError("");

    const fields = data?.formFields || [];
    const errors = validateClientFormResponses(fields, formValues);
    if (!selectedCategoryId) {
      errors._ticket = "Please select an available ticket category";
    }
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await apiRequest(`/public/events/${encodeURIComponent(slug)}/register`, {
        method: "POST",
        body: JSON.stringify({
          ticketCategoryId: selectedCategoryId,
          responses: formValues,
        }),
      });

      navigate(
        `/event/${encodeURIComponent(slug)}/confirmation/${res.registration.registrationCode}`,
        {
          state: {
            registration: res.registration,
            emailSent: res.emailSent,
          },
        }
      );
    } catch (err) {
      if (err.data?.errors) {
        setFormErrors(err.data.errors);
      }
      setSubmitError(err.message || "Could not complete registration");
      if (err.status === 409) {
        loadPublicEvent();
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 p-6">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
        <p className="text-sm font-medium text-slate-600">
          Loading event page...
        </p>
      </div>
    );
  }

  if (notFound || !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-soft space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <CalendarDays className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Event not available
          </h1>
          <p className="text-sm text-slate-600">
            This event link may be incorrect or the organizer has not published
            it yet.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
          >
            Go to EventHub Home
          </Link>
        </div>
      </div>
    );
  }

  const { event, organization, landingPage, formFields, ticketCategories, registrationStatus } =
    data;
  const primaryColor = landingPage?.themeConfig?.primaryColor || "#4f46e5";
  const orgLogo = resolveMediaUrl(organization?.logoUrl);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Slim Public Host Bar */}
      <div className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            {orgLogo ? (
              <img
                src={orgLogo}
                alt={organization?.name}
                className="h-8 w-8 rounded-lg object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
                <Building2 className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900">
                {organization?.name}
              </p>
              <p className="text-[11px] text-slate-500">Event Host</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-600">Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share</span>
                </>
              )}
            </button>

            {registrationStatus.isOpen && (
              <a
                href="#register-section"
                style={{ backgroundColor: primaryColor }}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition"
              >
                Register Now
                <ArrowDown className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Customized Event Landing Page + Embedded Registration */}
      <LandingPageRenderer event={event} landingPage={landingPage}>
        <section
          id="register-section"
          className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-elevated space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: primaryColor }}
              >
                <Ticket className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  Register for {event.title}
                </h2>
                <p className="text-xs text-slate-500">
                  Free admission • Select a pass and complete your details
                </p>
              </div>
            </div>

            {registrationStatus.isOpen ? (
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                {registrationStatus.totalRemainingSeats} seats remaining
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                <Lock className="h-3.5 w-3.5" />
                Registration Closed
              </span>
            )}
          </div>

          {!registrationStatus.isOpen ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-5 flex items-start gap-3 text-amber-900">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="text-sm font-bold">
                  Registrations are currently unavailable
                </p>
                <p className="mt-1 text-xs sm:text-sm text-amber-800">
                  {registrationStatus.closedReason}
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Ticket Category Selector */}
              <div className="space-y-2.5">
                <label className="block text-sm font-bold text-slate-800">
                  1. Choose Ticket Category *
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  {ticketCategories.map((cat) => {
                    const available = cat.remainingSeats > 0;
                    const selected = selectedCategoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        disabled={!available}
                        onClick={() => {
                          setSelectedCategoryId(cat.id);
                          setFormErrors((prev) => ({ ...prev, _ticket: "" }));
                        }}
                        className={`rounded-xl border p-4 text-left transition flex items-start justify-between gap-3 ${
                          !available
                            ? "border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed"
                            : selected
                            ? "border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500/20"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-900">
                              {cat.name}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                              Free
                            </span>
                          </div>
                          {cat.description && (
                            <p className="mt-1 text-xs text-slate-600">
                              {cat.description}
                            </p>
                          )}
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            available
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {available
                            ? `${cat.remainingSeats} left`
                            : "Sold out"}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {formErrors._ticket && (
                  <p className="text-xs font-medium text-red-600">
                    {formErrors._ticket}
                  </p>
                )}
              </div>

              {/* Dynamic Registration Form */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h3 className="text-sm font-bold text-slate-800">
                  2. Participant Details
                </h3>

                {submitError && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm font-medium text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                    <span>{submitError}</span>
                  </div>
                )}

                <DynamicRegistrationForm
                  fields={formFields}
                  values={formValues}
                  errors={formErrors}
                  onChange={handleFieldChange}
                  onFileUpload={handleParticipantFileUpload}
                  onSubmit={handleRegisterSubmit}
                  submitLabel={
                    submitting ? "Completing registration..." : "Complete Registration"
                  }
                  submitting={submitting}
                  primaryColor={primaryColor}
                />
              </div>
            </>
          )}
        </section>
      </LandingPageRenderer>
    </div>
  );
}
