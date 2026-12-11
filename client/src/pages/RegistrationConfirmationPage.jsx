import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Globe,
  Mail,
  MapPin,
  Printer,
  Ticket,
} from "lucide-react";
import { apiRequest } from "../lib/api";
import { formatDateTime, formatEventDate } from "../lib/formatters";
import { resolveMediaUrl } from "../lib/media";

function formatFieldValue(val) {
  if (Array.isArray(val)) return val.length > 0 ? val.join(", ") : "—";
  if (val === undefined || val === null || val === "") return "—";
  return String(val);
}

export default function RegistrationConfirmationPage() {
  const { slug, code } = useParams();
  const location = useLocation();
  const initialReg = location.state?.registration || null;
  const initialEmailSent = location.state?.emailSent;

  const [registration, setRegistration] = useState(initialReg);
  const [loading, setLoading] = useState(!initialReg);
  const [error, setError] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (initialReg) return;
    let active = true;
    setLoading(true);
    apiRequest(`/public/registrations/${encodeURIComponent(code)}`)
      .then((res) => {
        if (active) setRegistration(res.registration);
      })
      .catch((err) => {
        if (active) setError(err.message || "Confirmation pass not found");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [code, initialReg]);

  async function handleCopyCode() {
    if (!registration?.registrationCode) return;
    await navigator.clipboard.writeText(registration.registrationCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 p-6">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
        <p className="text-sm font-medium text-slate-600">
          Loading your confirmation pass...
        </p>
      </div>
    );
  }

  if (error || !registration) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-red-200 bg-white p-8 text-center shadow-soft space-y-4">
          <AlertCircle className="h-9 w-9 text-red-500 mx-auto" />
          <h1 className="text-xl font-extrabold text-slate-900">
            Registration not found
          </h1>
          <p className="text-sm text-slate-600">
            {error || "We could not find a confirmation pass for this ID."}
          </p>
          <Link
            to={`/event/${slug}`}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Event Page
          </Link>
        </div>
      </div>
    );
  }

  const { event, organization, ticketCategory, submittedFields } = registration;
  const primaryColor = event?.primaryColor || "#4f46e5";
  const orgLogo = resolveMediaUrl(organization?.logoUrl);

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between print:hidden">
          <Link
            to={`/event/${event.slug || slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Event Page
          </Link>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-soft hover:bg-slate-50 transition"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
        </div>

        {/* Main Confirmation Pass Card */}
        <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-elevated">
          <div
            className="px-6 py-8 text-white text-center"
            style={{ backgroundColor: primaryColor }}
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
              <CheckCircle2 className="h-8 w-8 text-white" />
            </div>
            <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold">
              You&apos;re Registered!
            </h1>
            <p className="mt-1.5 text-sm text-white/90">
              Your free spot for <strong>{event.title}</strong> is confirmed.
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Registration Code Banner */}
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                  Unique Registration ID
                </p>
                <p className="mt-1 text-2xl font-extrabold tracking-wide text-slate-900 font-mono">
                  {registration.registrationCode}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 transition print:hidden"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-600">Copied ID</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy ID</span>
                  </>
                )}
              </button>
            </div>

            {/* Email Status Notice */}
            {registration.participantEmail && (
              <div
                className={`rounded-xl border px-4 py-3 flex items-center gap-2.5 text-xs font-medium ${
                  initialEmailSent === false
                    ? "border-slate-200 bg-slate-50 text-slate-600"
                    : "border-emerald-200 bg-emerald-50 text-emerald-800"
                }`}
              >
                <Mail className="h-4 w-4 shrink-0" />
                <span>
                  {initialEmailSent === false
                    ? `Registration saved for ${registration.participantEmail}. (Configure SMTP credentials in server/.env to deliver confirmation emails.)`
                    : `Confirmation details sent to ${registration.participantEmail}.`}
                </span>
              </div>
            )}

            {/* Ticket & Event Details */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
                <p className="text-[11px] font-bold uppercase text-slate-500 flex items-center gap-1.5">
                  <Ticket className="h-3.5 w-3.5 text-indigo-600" />
                  Chosen Ticket Category
                </p>
                <p className="text-sm font-bold text-slate-900">
                  {ticketCategory?.name}{" "}
                  <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                    Free
                  </span>
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
                <p className="text-[11px] font-bold uppercase text-slate-500 flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-indigo-600" />
                  Hosted By
                </p>
                <div className="flex items-center gap-2">
                  {orgLogo && (
                    <img
                      src={orgLogo}
                      alt={organization?.name}
                      className="h-5 w-5 rounded object-cover"
                    />
                  )}
                  <p className="text-sm font-bold text-slate-900">
                    {organization?.name}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
                <p className="text-[11px] font-bold uppercase text-slate-500 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-indigo-600" />
                  Date &amp; Time
                </p>
                <p className="text-xs sm:text-sm font-semibold text-slate-900">
                  {formatEventDate(event.date)}
                </p>
                <p className="text-xs text-slate-600 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {event.startTime} - {event.endTime}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
                <p className="text-[11px] font-bold uppercase text-slate-500 flex items-center gap-1.5">
                  {event.mode === "ONLINE" ? (
                    <Globe className="h-3.5 w-3.5 text-indigo-600" />
                  ) : (
                    <MapPin className="h-3.5 w-3.5 text-indigo-600" />
                  )}
                  {event.mode === "ONLINE" ? "Online Access" : "Venue"}
                </p>
                <p className="text-xs sm:text-sm font-semibold text-slate-900 break-words">
                  {event.venueOrLocation}
                </p>
              </div>
            </div>

            {/* Submitted Participant Details */}
            {Array.isArray(submittedFields) && submittedFields.length > 0 && (
              <div className="border-t border-slate-200 pt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">
                    Submitted Registration Details
                  </h2>
                  <span className="text-[11px] text-slate-500">
                    {formatDateTime(registration.createdAt)}
                  </span>
                </div>
                <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                  {submittedFields.map((field) => (
                    <div
                      key={field.fieldKey}
                      className="grid grid-cols-3 gap-3 px-4 py-2.5 text-xs sm:text-sm"
                    >
                      <dt className="font-semibold text-slate-500">
                        {field.label}
                      </dt>
                      <dd className="col-span-2 font-medium text-slate-900 break-words">
                        {formatFieldValue(field.value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
