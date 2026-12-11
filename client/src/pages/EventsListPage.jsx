import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Calendar,
  CalendarDays,
  CalendarPlus,
  Clock,
  Globe,
  MapPin,
  RefreshCw,
} from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { apiRequest } from "../lib/api";
import { EVENT_STATUS_STYLES, formatEventDate } from "../lib/formatters";
import { resolveMediaUrl } from "../lib/media";

export default function EventsListPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Events</h1>
            <p className="mt-1 text-sm text-slate-600">
              Select any event to edit details, design its landing page, or
              manage registrations.
            </p>
          </div>
          <Link
            to="/events/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition shrink-0"
          >
            <CalendarPlus className="h-4 w-4" />
            Create New Event
          </Link>
        </div>

        {loading && (
          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-44 rounded-2xl border border-slate-200 bg-white animate-pulse"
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
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <CalendarDays className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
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

        {!loading && !error && events.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2">
            {events.map((event) => {
              const statusStyle =
                EVENT_STATUS_STYLES[event.status] || EVENT_STATUS_STYLES.DRAFT;
              const bannerSrc = resolveMediaUrl(event.bannerUrl);
              return (
                <Link
                  key={event.id}
                  to={`/events/${event.id}`}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-indigo-300 hover:shadow transition flex flex-col"
                >
                  {bannerSrc ? (
                    <img
                      src={bannerSrc}
                      alt={event.title}
                      className="h-36 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-36 w-full items-center justify-center bg-gradient-to-br from-indigo-50 to-slate-100 text-indigo-400">
                      <CalendarDays className="h-10 w-10" />
                    </div>
                  )}
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-indigo-600">
                          {event.category}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${statusStyle.classes}`}
                        >
                          {statusStyle.label}
                        </span>
                      </div>
                      <h2 className="mt-2 text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition">
                        {event.title}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                        {event.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatEventDate(event.date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {event.startTime}
                      </span>
                      <span className="inline-flex items-center gap-1 truncate max-w-[140px]">
                        {event.mode === "ONLINE" ? (
                          <Globe className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span className="truncate">{event.venueOrLocation}</span>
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
