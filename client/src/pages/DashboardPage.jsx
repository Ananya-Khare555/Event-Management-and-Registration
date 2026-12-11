import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Calendar,
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  Clock,
  Globe,
  MapPin,
  RefreshCw,
  Ticket,
  Users,
} from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";
import {
  EVENT_STATUS_STYLES,
  formatDateTime,
  formatEventDate,
} from "../lib/formatters";
import { resolveMediaUrl } from "../lib/media";

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-28 rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="h-4 w-28 rounded bg-slate-200" />
            <div className="mt-4 h-8 w-16 rounded bg-slate-200" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 h-80 rounded-2xl border border-slate-200 bg-white" />
        <div className="h-80 rounded-2xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}

function EventRowCard({ event }) {
  const statusStyle =
    EVENT_STATUS_STYLES[event.status] || EVENT_STATUS_STYLES.DRAFT;
  const bannerSrc = resolveMediaUrl(event.bannerUrl);

  return (
    <Link
      to={`/events/${event.id}`}
      className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 hover:border-indigo-300 hover:shadow-sm transition"
    >
      {bannerSrc ? (
        <img
          src={bannerSrc}
          alt={event.title}
          className="h-20 w-full sm:w-28 rounded-lg object-cover border border-slate-200 shrink-0"
        />
      ) : (
        <div className="flex h-20 w-full sm:w-28 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-50 to-slate-100 text-indigo-500 border border-slate-200">
          <CalendarDays className="h-7 w-7" />
        </div>
      )}

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-semibold text-slate-900 truncate">
            {event.title}
          </h3>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${statusStyle.classes}`}
          >
            {statusStyle.label}
          </span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            {event.category}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            {formatEventDate(event.date)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {event.startTime} - {event.endTime}
          </span>
          <span className="inline-flex items-center gap-1 truncate max-w-[220px]">
            {event.mode === "ONLINE" ? (
              <Globe className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            ) : (
              <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            )}
            <span className="truncate">{event.venueOrLocation}</span>
          </span>
        </div>
      </div>

      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100 shrink-0">
        <div className="text-left sm:text-right">
          <p className="text-sm font-bold text-slate-900">
            {event.registrationCount}
            {event.totalCapacity ? ` / ${event.totalCapacity}` : ""}
          </p>
          <p className="text-[11px] text-slate-500">Registrations</p>
        </div>
        <span className="text-xs font-medium text-slate-400">
          /{event.slug}
        </span>
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const { organization } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("upcoming");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/dashboard");
      setDashboard(data);
    } catch (err) {
      setError(err.message || "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const stats = dashboard?.stats || {
    totalEvents: 0,
    activeEvents: 0,
    totalRegistrations: 0,
  };
  const upcomingEvents = dashboard?.upcomingEvents || [];
  const pastEvents = dashboard?.pastEvents || [];
  const recentRegistrations = dashboard?.recentRegistrations || [];
  const displayedEvents = activeTab === "upcoming" ? upcomingEvents : pastEvents;

  const statCards = [
    {
      label: "Total Events Created",
      value: stats.totalEvents,
      icon: CalendarDays,
      accent: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Total Active Events",
      value: stats.activeEvents,
      icon: CalendarCheck,
      accent: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Total Registrations",
      value: stats.totalRegistrations,
      icon: Users,
      accent: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Top Header + Quick Action */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome, {organization?.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Overview of your organization&apos;s events and participant
              registrations.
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

        {loading && <DashboardSkeleton />}

        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 text-red-700">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold">
                  Could not load dashboard
                </h2>
                <p className="text-sm mt-0.5">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={loadDashboard}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 transition shrink-0"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </button>
          </div>
        )}

        {!loading && !error && (
          <>
            {/* KPI Stats */}
            <section className="grid gap-4 sm:grid-cols-3">
              {statCards.map(({ label, value, icon: Icon, accent }) => (
                <div
                  key={label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-600">
                      {label}
                    </p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">
                      {value}
                    </p>
                  </div>
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              ))}
            </section>

            {/* Main Grid: Upcoming/Past Events + Recent Registrations */}
            <div className="grid gap-6 lg:grid-cols-3 items-start">
              {/* Upcoming & Past Events */}
              <section className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
                  <div className="inline-flex rounded-xl bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setActiveTab("upcoming")}
                      className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                        activeTab === "upcoming"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Upcoming Events ({upcomingEvents.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("past")}
                      className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                        activeTab === "past"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Past Events ({pastEvents.length})
                    </button>
                  </div>
                </div>

                {displayedEvents.length === 0 ? (
                  <div className="py-12 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                      <CalendarDays className="h-6 w-6" />
                    </div>
                    <h3 className="mt-3 text-sm font-semibold text-slate-900">
                      {activeTab === "upcoming"
                        ? "No upcoming events yet"
                        : "No past events"}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500 max-w-sm mx-auto">
                      {activeTab === "upcoming"
                        ? "Create your first event to build a landing page and start accepting registrations."
                        : "Completed events from earlier dates will appear here."}
                    </p>
                    {activeTab === "upcoming" && (
                      <Link
                        to="/events/new"
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
                      >
                        <CalendarPlus className="h-4 w-4" />
                        Create New Event
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    {displayedEvents.map((event) => (
                      <EventRowCard key={event.id} event={event} />
                    ))}
                  </div>
                )}
              </section>

              {/* Recent Registrations */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <h2 className="text-base font-bold text-slate-900">
                    Recent Registrations
                  </h2>
                  <span className="text-xs font-medium text-slate-500">
                    Latest {recentRegistrations.length}
                  </span>
                </div>

                {recentRegistrations.length === 0 ? (
                  <div className="py-12 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                      <Ticket className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3 text-sm font-semibold text-slate-900">
                      No registrations yet
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Once participants register on a published event page,
                      they&apos;ll show up here in real time.
                    </p>
                  </div>
                ) : (
                  <ul className="mt-4 divide-y divide-slate-100">
                    {recentRegistrations.map((reg) => (
                      <li key={reg.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {reg.participantName}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {reg.participantEmail}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                            {reg.ticketCategory?.name}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span className="truncate font-medium text-slate-600">
                            {reg.event?.title}
                          </span>
                          <span className="shrink-0">
                            {formatDateTime(reg.createdAt)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
