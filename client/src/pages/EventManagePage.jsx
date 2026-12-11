import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Calendar,
  Download,
  ExternalLink,
  Eye,
  Loader2,
  RefreshCw,
  Search,
  Ticket,
  Users,
  X,
} from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { apiRequest } from "../lib/api";
import { EVENT_STATUS_STYLES, formatDateTime } from "../lib/formatters";
import { resolveMediaUrl } from "../lib/media";

const API_BASE = import.meta.env.VITE_API_URL || "/api";

function formatAnswer(val) {
  if (Array.isArray(val)) return val.length > 0 ? val.join(", ") : "—";
  if (val === undefined || val === null || val === "") return "—";
  return String(val);
}

export default function EventManagePage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [ticketCategoryId, setTicketCategoryId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedParticipant, setSelectedParticipant] = useState(null);

  const queryParams = useMemo(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (ticketCategoryId) params.set("ticketCategoryId", ticketCategoryId);
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    return params.toString();
  }, [search, ticketCategoryId, startDate, endDate]);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = queryParams ? `?${queryParams}` : "";
      const res = await apiRequest(`/events/${id}/registrations${qs}`);
      setData(res);
    } catch (err) {
      setError(err.message || "Could not load participant registrations");
    } finally {
      setLoading(false);
    }
  }, [id, queryParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRegistrations();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadRegistrations]);

  function handleClearFilters() {
    setSearch("");
    setTicketCategoryId("");
    setStartDate("");
    setEndDate("");
  }

  function handleExportCsv() {
    const qs = queryParams ? `?${queryParams}` : "";
    window.location.href = `${API_BASE}/events/${id}/registrations/export${qs}`;
  }

  const event = data?.event;
  const stats = data?.stats;
  const registrationsOverTime = data?.registrationsOverTime || [];
  const formFields = data?.formFields || [];
  const registrations = data?.registrations || [];
  const categories = stats?.categories || [];
  const maxDailyCount = Math.max(
    1,
    ...registrationsOverTime.map((d) => d.count)
  );
  const hasFilters = Boolean(search || ticketCategoryId || startDate || endDate);

  const statusStyle =
    EVENT_STATUS_STYLES[event?.status] || EVENT_STATUS_STYLES.DRAFT;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              to={`/events/${id}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Event Workspace
            </Link>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-slate-900">
                {event ? `${event.title} — Participants` : "Event Participants"}
              </h1>
              {event && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${statusStyle.classes}`}
                >
                  {statusStyle.label}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {event && event.status !== "DRAFT" && (
              <a
                href={`/event/${event.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                <ExternalLink className="h-4 w-4" />
                Public Page
              </a>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!data || registrations.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:opacity-95 transition disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={loadRegistrations}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* Per-Event Stats */}
        {stats && (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-soft flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Total Registrations
                </p>
                <p className="mt-2 text-3xl font-extrabold text-slate-900">
                  {stats.totalRegistered}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Users className="h-5 w-5" />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-soft flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Seats Remaining
                </p>
                <p className="mt-2 text-3xl font-extrabold text-emerald-700">
                  {stats.totalRemainingSeats}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Ticket className="h-5 w-5" />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-soft flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Total Capacity
                </p>
                <p className="mt-2 text-3xl font-extrabold text-slate-900">
                  {stats.effectiveTotalCapacity}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                <Calendar className="h-5 w-5" />
              </div>
            </div>
          </div>
        )}

        {/* Ticket Category Breakdown */}
        {categories.length > 0 && (
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-soft space-y-4">
            <h2 className="text-sm font-bold text-slate-900">
              Registrations per Ticket Category
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((cat) => {
                const pct =
                  cat.quantity > 0
                    ? Math.min(100, Math.round((cat.registeredCount / cat.quantity) * 100))
                    : 0;
                return (
                  <div
                    key={cat.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 truncate">
                        {cat.name}
                      </span>
                      <span className="text-xs font-semibold text-emerald-700">
                        {cat.remainingSeats} left
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-500">
                      {cat.registeredCount} of {cat.quantity} seats claimed
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Registrations Over Time Chart */}
        {registrationsOverTime.length > 0 && (
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-soft space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-indigo-600" />
                Registrations Over Time
              </h2>
              <span className="text-xs text-slate-500">
                Daily sign-ups ({registrationsOverTime.length} day
                {registrationsOverTime.length === 1 ? "" : "s"})
              </span>
            </div>

            <div className="flex items-end gap-2 sm:gap-3 h-40 pt-4 pb-1 overflow-x-auto border-b border-slate-100">
              {registrationsOverTime.map((point) => {
                const heightPct = Math.max(
                  10,
                  Math.round((point.count / maxDailyCount) * 100)
                );
                return (
                  <div
                    key={point.date}
                    className="group flex-1 min-w-[44px] flex flex-col items-center justify-end h-full gap-1.5"
                  >
                    <span className="text-[11px] font-bold text-indigo-700">
                      {point.count}
                    </span>
                    <div className="w-full max-w-[42px] flex-1 flex items-end">
                      <div
                        className="w-full rounded-t-lg bg-gradient-to-t from-indigo-600 to-violet-500 group-hover:opacity-90 transition-all"
                        style={{ height: `${heightPct}%` }}
                        title={`${point.date}: ${point.count} registration(s)`}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-slate-500 whitespace-nowrap">
                      {point.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Participant Filters & Roster */}
        <section className="rounded-2xl border border-slate-200/90 bg-white shadow-soft overflow-hidden">
          <div className="border-b border-slate-200 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Registered Participants ({registrations.length})
              </h2>
              {hasFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, email, phone, ID..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:bg-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <select
                value={ticketCategoryId}
                onChange={(e) => setTicketCategoryId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="">All Ticket Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                title="From registration date"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:border-indigo-500 focus:outline-none"
              />

              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                title="To registration date"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {loading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
              Loading participants...
            </div>
          ) : registrations.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-slate-900">
                {hasFilters
                  ? "No matching participants"
                  : "No participants registered yet"}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {hasFilters
                  ? "Try clearing or adjusting your search and date filters."
                  : "Share your public /event link once published to collect registrations."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3">Reg ID</th>
                    <th className="px-5 py-3">Participant</th>
                    <th className="px-5 py-3">Contact</th>
                    <th className="px-5 py-3">Ticket Pass</th>
                    <th className="px-5 py-3">Registered</th>
                    <th className="px-5 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {registrations.map((reg) => (
                    <tr
                      key={reg.id}
                      className="hover:bg-slate-50/80 transition"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-indigo-700 whitespace-nowrap">
                        {reg.registrationCode}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-900">
                        {reg.participantName}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        <div>{reg.participantEmail || "—"}</div>
                        {reg.participantPhone && (
                          <div className="text-slate-400">
                            {reg.participantPhone}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                          {reg.ticketCategory?.name}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTime(reg.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedParticipant(reg)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Participant Full Details Modal */}
      {selectedParticipant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <p className="font-mono text-xs font-bold text-indigo-600">
                  {selectedParticipant.registrationCode}
                </p>
                <h3 className="text-lg font-bold text-slate-900">
                  {selectedParticipant.participantName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[70vh] overflow-y-auto p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs border border-slate-200/70">
                <span>
                  <strong className="text-slate-700">Ticket:</strong>{" "}
                  <span className="font-semibold text-indigo-700">
                    {selectedParticipant.ticketCategory?.name}
                  </span>
                </span>
                <span className="text-slate-500">
                  {formatDateTime(selectedParticipant.createdAt)}
                </span>
              </div>

              <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {formFields.map((field) => {
                  const val = selectedParticipant.responses?.[field.fieldKey];
                  return (
                    <div
                      key={field.id || field.fieldKey}
                      className="grid grid-cols-3 gap-3 px-4 py-2.5 text-xs sm:text-sm"
                    >
                      <dt className="font-semibold text-slate-500">
                        {field.label}
                      </dt>
                      <dd className="col-span-2 font-medium text-slate-900 break-words">
                        {field.type === "FILE" && val ? (
                          <a
                            href={resolveMediaUrl(String(val))}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                          >
                            Open Uploaded File
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          formatAnswer(val)
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
