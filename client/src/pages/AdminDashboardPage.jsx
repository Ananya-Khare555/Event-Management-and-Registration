import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Ban,
  Building2,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Loader2,
  LogOut,
  RotateCcw,
  Search,
  Shield,
  Users,
} from "lucide-react";
import { apiRequest } from "../lib/api";
import { EVENT_STATUS_STYLES, formatEventDate } from "../lib/formatters";
import { resolveMediaUrl } from "../lib/media";

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const [activeTab, setActiveTab] = useState("organizations"); // organizations | events
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState("");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest("/admin/overview");
      setData(res);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        navigate("/admin/login", { replace: true });
        return;
      }
      setError(err.message || "Could not load platform overview");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function handleToggleOrg(org) {
    setBusyId(org.id);
    setActionMessage("");
    try {
      const res = await apiRequest(`/admin/organizations/${org.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !org.isActive }),
      });
      setActionMessage(res.message);
      await loadOverview();
    } catch (err) {
      setError(err.message || "Failed to update organization");
    } finally {
      setBusyId("");
    }
  }

  async function handleTakeDownEvent(ev, nextStatus) {
    setBusyId(ev.id);
    setActionMessage("");
    try {
      const res = await apiRequest(`/admin/events/${ev.id}/takedown`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setActionMessage(res.message);
      await loadOverview();
    } catch (err) {
      setError(err.message || "Failed to update event status");
    } finally {
      setBusyId("");
    }
  }

  async function handleLogout() {
    await apiRequest("/admin/logout", { method: "POST" });
    navigate("/admin/login");
  }

  const organizations = data?.organizations || [];
  const events = data?.events || [];
  const stats = data?.stats || {
    totalOrganizations: 0,
    activeOrganizations: 0,
    totalEvents: 0,
    publishedEvents: 0,
    totalRegistrations: 0,
  };

  const filteredOrgs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return organizations;
    return organizations.filter(
      (o) =>
        o.name.toLowerCase().includes(q) || o.email.toLowerCase().includes(q)
    );
  }, [organizations, search]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.slug.toLowerCase().includes(q) ||
        e.organization?.name?.toLowerCase().includes(q)
    );
  }, [events, search]);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-slate-900 text-white px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold leading-tight">
                EventHub Platform Admin
              </h1>
              <p className="text-[11px] text-slate-400">
                Global moderation &amp; analytics
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            Log out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8 space-y-6">
        {actionMessage && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{actionMessage}</span>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Platform KPIs */}
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">
                Organizations
              </p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {stats.totalOrganizations}
              </p>
              <p className="mt-1 text-xs text-emerald-600 font-medium">
                {stats.activeOrganizations} active
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Building2 className="h-5 w-5" />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">
                Total Events
              </p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {stats.totalEvents}
              </p>
              <p className="mt-1 text-xs text-indigo-600 font-medium">
                {stats.publishedEvents} published
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CalendarDays className="h-5 w-5" />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">
                Total Registrations
              </p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {stats.totalRegistrations}
              </p>
              <p className="mt-1 text-xs text-slate-500">Across all events</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Users className="h-5 w-5" />
            </div>
          </div>
        </section>

        {/* Tabs & Search */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-soft overflow-hidden">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 p-4 sm:p-5">
            <div className="flex sm:inline-flex rounded-xl bg-slate-100 p-1 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setActiveTab("organizations")}
                className={`flex-1 sm:flex-initial rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition ${
                  activeTab === "organizations"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Organizations ({organizations.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("events")}
                className={`flex-1 sm:flex-initial rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition ${
                  activeTab === "events"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All Events ({events.length})
              </button>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  activeTab === "organizations"
                    ? "Search organizations..."
                    : "Search events or host..."
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:bg-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {loading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
              Loading platform records...
            </div>
          ) : activeTab === "organizations" ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase text-slate-500">
                    <th className="px-5 py-3">Organization</th>
                    <th className="px-5 py-3">Contact</th>
                    <th className="px-5 py-3">Events</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredOrgs.map((org) => {
                    const logo = resolveMediaUrl(org.logoUrl);
                    return (
                      <tr key={org.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            {logo ? (
                              <img
                                src={logo}
                                alt={org.name}
                                className="h-9 w-9 rounded-lg object-cover border border-slate-200"
                              />
                            ) : (
                              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                                <Building2 className="h-4 w-4" />
                              </div>
                            )}
                            <span className="font-semibold text-slate-900">
                              {org.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          <div>{org.email}</div>
                          <div className="text-slate-400">{org.phone}</div>
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-slate-700">
                          {org._count?.events ?? 0}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              org.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            {org.isActive ? "Active" : "Deactivated"}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            disabled={busyId === org.id}
                            onClick={() => handleToggleOrg(org)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                              org.isActive
                                ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                                : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            }`}
                          >
                            {org.isActive ? "Deactivate" : "Activate"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase text-slate-500">
                    <th className="px-5 py-3">Event</th>
                    <th className="px-5 py-3">Organization</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Registrations</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredEvents.map((ev) => {
                    const st =
                      EVENT_STATUS_STYLES[ev.status] ||
                      EVENT_STATUS_STYLES.DRAFT;
                    return (
                      <tr key={ev.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-slate-900">
                            {ev.title}
                          </div>
                          <div className="text-xs text-slate-400">
                            /event/{ev.slug}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs font-medium text-slate-700">
                          {ev.organization?.name}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                          {formatEventDate(ev.date)}
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-slate-700">
                          {ev.registrationCount}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${st.classes}`}
                          >
                            {st.label}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                          {ev.status !== "DRAFT" && (
                            <a
                              href={`/event/${ev.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              View
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          {ev.status !== "CANCELLED" ? (
                            <button
                              type="button"
                              disabled={busyId === ev.id}
                              onClick={() =>
                                handleTakeDownEvent(ev, "CANCELLED")
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                            >
                              <Ban className="h-3 w-3" />
                              Take Down
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === ev.id}
                              onClick={() => handleTakeDownEvent(ev, "DRAFT")}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Restore
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
