import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  CalendarDays,
  CalendarPlus,
  Clock,
  Globe,
  MapPin,
  RefreshCw,
  Search,
} from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { apiRequest } from "../lib/api";
import { EVENT_STATUS_STYLES, formatEventDate } from "../lib/formatters";
import { resolveMediaUrl } from "../lib/media";

const STATUS_FILTERS = ["ALL", "PUBLISHED", "DRAFT", "CLOSED", "CANCELLED"];

export default function EventsListPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/events");
      setEvents(data.events || []);
    } catch (err) {
      setError(err.message || "Could not load events");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const matchesStatus =
        statusFilter === "ALL" || ev.status === statusFilter;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q) ||
        ev.slug.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [events, query, statusFilter]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              My Events
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Select an event to open its Landing Page Builder, registration
              form, or attendee manager.
            </p>
          </div>
          <Link
            to="/events/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition shrink-0"
          >
            <CalendarPlus className="h-4 w-4" />
            Create New Event
          </Link>
        </div>

        {/* Search & Status Filters */}
        {!loading && !error && events.length > 0 && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-soft">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by event name, category, or slug..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:bg-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    statusFilter === st
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {st === "ALL"
                    ? "All"
                    : EVENT_STATUS_STYLES[st]?.label || st}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading && (
          <div className="grid gap-5 sm:grid-cols-2">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-64 rounded-2xl border border-slate-200 bg-white animate-pulse"
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={loadEvents}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        )}

        {!loading && !error && events.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-soft">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <CalendarDays className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-base font-bold text-slate-900">
              No events created yet
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Create your first event to start building its public page and
              registration form.
            </p>
            <Link
              to="/events/new"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
            >
              <CalendarPlus className="h-4 w-4" />
              Create New Event
            </Link>
          </div>
        )}

        {!loading && !error && events.length > 0 && filteredEvents.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No events match your current search or filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setStatusFilter("ALL");
              }}
              className="mt-3 text-xs font-semibold text-indigo-600 hover:underline"
            >
              Clear filters
            </button>
          </div>
        )}

        {!loading && !error && filteredEvents.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2">
            {filteredEvents.map((event) => {
              const statusStyle =
                EVENT_STATUS_STYLES[event.status] || EVENT_STATUS_STYLES.DRAFT;
              const bannerSrc = resolveMediaUrl(event.bannerUrl);
              return (
                <Link
                  key={event.id}
                  to={`/events/${event.id}`}
                  className="group overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-soft hover:border-indigo-300 hover:shadow-elevated transition duration-200 flex flex-col"
                >
                  <div className="relative h-40 w-full overflow-hidden bg-slate-100">
                    {bannerSrc ? (
                      <img
                        src={bannerSrc}
                        alt={event.title}
                        className="h-full w-full object-cover group-hover:scale-[1.03] transition duration-300"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-50 via-violet-50 to-slate-100 text-indigo-400">
                        <CalendarDays className="h-10 w-10" />
                      </div>
                    )}
                    <span
                      className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-sm ring-1 ring-inset ${statusStyle.classes}`}
                    >
                      {statusStyle.label}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                          {event.category}
                        </span>
                        <span className="text-[11px] font-medium text-slate-400">
                          /{event.slug}
                        </span>
                      </div>
                      <h2 className="mt-2.5 text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition">
                        {event.title}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600 leading-relaxed">
                        {event.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
                      <div className="flex flex-wrap items-center gap-3 min-w-0">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {formatEventDate(event.date)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {event.startTime}
                        </span>
                        <span className="inline-flex items-center gap-1 truncate max-w-[120px]">
                          {event.mode === "ONLINE" ? (
                            <Globe className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          ) : (
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          )}
                          <span className="truncate">
                            {event.venueOrLocation}
                          </span>
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 shrink-0">
                        Open
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
