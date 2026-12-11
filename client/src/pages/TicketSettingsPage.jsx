import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Ticket,
  Trash2,
  Users,
} from "lucide-react";
import { apiRequest } from "../lib/api";

const CATEGORY_PRESETS = [
  { name: "General", description: "Standard free entry pass", quantity: 100 },
  { name: "Student Pass", description: "For college & university students", quantity: 75 },
  { name: "VIP", description: "Priority seating & exclusive access", quantity: 25 },
  { name: "Early Bird", description: "Limited initial release pass", quantity: 50 },
];

function toDateTimeLocal(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function TicketSettingsPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [categories, setCategories] = useState([]);
  const [registrationStart, setRegistrationStart] = useState("");
  const [registrationEnd, setRegistrationEnd] = useState("");
  const [maxRegistrations, setMaxRegistrations] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest(`/events/${id}/tickets`);
      setEvent(data.event);
      setCategories(data.categories || []);
      setRegistrationStart(toDateTimeLocal(data.event?.registrationStart));
      setRegistrationEnd(toDateTimeLocal(data.event?.registrationEnd));
      setMaxRegistrations(
        data.event?.maxRegistrations !== null &&
          data.event?.maxRegistrations !== undefined
          ? String(data.event.maxRegistrations)
          : ""
      );
      setDirty(false);
    } catch (err) {
      setError(err.message || "Could not load ticket settings");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  function markDirty() {
    setDirty(true);
    setSaveMessage("");
    setSaveError("");
  }

  function addCategory(preset = null) {
    const next = [
      ...categories,
      {
        id: null,
        name: preset?.name || `Pass Tier ${categories.length + 1}`,
        description: preset?.description || "Free admission pass",
        quantity: preset?.quantity || 50,
        registeredCount: 0,
      },
    ];
    setCategories(next);
    markDirty();
  }

  function updateCategory(index, patch) {
    const next = [...categories];
    next[index] = { ...next[index], ...patch };
    setCategories(next);
    markDirty();
  }

  function moveCategory(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;
    const next = [...categories];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setCategories(next);
    markDirty();
  }

  function removeCategory(index) {
    const cat = categories[index];
    if ((cat.registeredCount || 0) > 0) return;
    const next = [...categories];
    next.splice(index, 1);
    setCategories(next);
    markDirty();
  }

  const livePreview = useMemo(() => {
    const sumQty = categories.reduce(
      (sum, c) => sum + Math.max(0, Number(c.quantity) || 0),
      0
    );
    const totalReg = categories.reduce(
      (sum, c) => sum + (c.registeredCount || 0),
      0
    );
    const maxNum =
      maxRegistrations.trim() !== "" ? Number(maxRegistrations) : null;
    const effectiveCap =
      maxNum && maxNum > 0 ? Math.min(maxNum, sumQty) : sumQty;
    const eventCapRemaining =
      maxNum && maxNum > 0
        ? Math.max(0, maxNum - totalReg)
        : Math.max(0, sumQty - totalReg);
    const remainingTotal = Math.max(
      0,
      Math.min(sumQty - totalReg, eventCapRemaining)
    );

    const now = new Date();
    const startObj = registrationStart ? new Date(registrationStart) : null;
    const endObj = registrationEnd ? new Date(registrationEnd) : null;

    let windowStatus = "Open whenever event is published";
    let windowTone = "bg-emerald-50 text-emerald-700 ring-emerald-200";

    if (startObj && endObj && endObj <= startObj) {
      windowStatus = "Invalid window: End must be after Start";
      windowTone = "bg-red-50 text-red-700 ring-red-200";
    } else if (endObj && now > endObj) {
      windowStatus = "Registration deadline has passed";
      windowTone = "bg-amber-50 text-amber-700 ring-amber-200";
    } else if (startObj && now < startObj) {
      windowStatus = `Opens ${startObj.toLocaleString()}`;
      windowTone = "bg-indigo-50 text-indigo-700 ring-indigo-200";
    } else if (remainingTotal <= 0) {
      windowStatus = "Sold out (0 seats remaining)";
      windowTone = "bg-amber-50 text-amber-700 ring-amber-200";
    }

    return {
      sumQty,
      totalReg,
      effectiveCap,
      eventCapRemaining,
      remainingTotal,
      windowStatus,
      windowTone,
    };
  }, [categories, maxRegistrations, registrationStart, registrationEnd]);

  async function handleSave() {
    setSaveError("");
    setSaveMessage("");

    if (categories.length === 0) {
      setSaveError("Add at least one ticket category before saving");
      return;
    }

    if (registrationStart && registrationEnd) {
      if (new Date(registrationEnd) <= new Date(registrationStart)) {
        setSaveError("Registration end date must be after the start date");
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        registrationStart: registrationStart
          ? new Date(registrationStart).toISOString()
          : null,
        registrationEnd: registrationEnd
          ? new Date(registrationEnd).toISOString()
          : null,
        maxRegistrations:
          maxRegistrations.trim() !== "" ? Number(maxRegistrations) : null,
        categories: categories.map((cat) => ({
          id: cat.id || null,
          name: cat.name,
          description: cat.description || "",
          quantity: Number(cat.quantity),
        })),
      };

      const data = await apiRequest(`/events/${id}/tickets`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      setEvent(data.event);
      setCategories(data.categories || []);
      setDirty(false);
      setSaveMessage("Ticket categories and capacity settings saved!");
    } catch (err) {
      setSaveError(err.message || "Could not save ticket settings");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 gap-2">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        <span className="text-sm font-medium">Loading Ticket Settings...</span>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full rounded-2xl border border-red-200 bg-white p-6 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-red-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-900">
            {error || "Unable to load ticket settings"}
          </p>
          <Link
            to={`/events/${id}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Event Workspace
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to={`/events/${id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Workspace
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-sm sm:text-base font-bold text-slate-900">
              Tickets &amp; Capacity — {event.title}
            </h1>
            <p className="text-[11px] text-slate-500">
              All passes are free • {dirty ? "Unsaved changes" : "All changes saved"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:opacity-95 transition disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saving ? "Saving..." : "Save Ticket Settings"}
        </button>
      </header>

      {(saveMessage || saveError) && (
        <div
          className={`px-4 py-2 text-xs font-medium flex items-center justify-center gap-2 ${
            saveError
              ? "bg-red-50 text-red-700 border-b border-red-200"
              : "bg-emerald-50 text-emerald-700 border-b border-emerald-200"
          }`}
        >
          {saveError ? (
            <AlertCircle className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          <span>{saveError || saveMessage}</span>
        </div>
      )}

      <main className="mx-auto max-w-6xl w-full p-4 sm:p-6 lg:p-8 grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Settings Column */}
        <div className="lg:col-span-7 space-y-6">
          {/* Registration Window & Overall Cap */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-soft space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <CalendarClock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Registration Window &amp; Event Cap
                </h2>
                <p className="text-xs text-slate-500">
                  Registrations automatically stop when seats fill or the end
                  date passes.
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="maxRegistrations"
                className="block text-xs font-semibold text-slate-700"
              >
                Maximum Registration Limit for Entire Event (optional)
              </label>
              <input
                id="maxRegistrations"
                type="number"
                min={1}
                value={maxRegistrations}
                onChange={(e) => {
                  setMaxRegistrations(e.target.value);
                  markDirty();
                }}
                placeholder="Leave blank to use sum of category seats"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Useful when offering multiple pass tiers (e.g., 100 General + 50
                Student) sharing a single venue capacity of 120.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="registrationStart"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Registration Opens (optional)
                  </label>
                  {registrationStart && (
                    <button
                      type="button"
                      onClick={() => {
                        setRegistrationStart("");
                        markDirty();
                      }}
                      className="text-[11px] font-semibold text-indigo-600 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  id="registrationStart"
                  type="datetime-local"
                  value={registrationStart}
                  onChange={(e) => {
                    setRegistrationStart(e.target.value);
                    markDirty();
                  }}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="registrationEnd"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Registration Closes (optional)
                  </label>
                  {registrationEnd && (
                    <button
                      type="button"
                      onClick={() => {
                        setRegistrationEnd("");
                        markDirty();
                      }}
                      className="text-[11px] font-semibold text-indigo-600 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  id="registrationEnd"
                  type="datetime-local"
                  value={registrationEnd}
                  onChange={(e) => {
                    setRegistrationEnd(e.target.value);
                    markDirty();
                  }}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Ticket Categories */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-soft space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Ticket className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Ticket Categories (Free Passes)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Define pass types and seat quantities.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => addCategory()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Category
              </button>
            </div>

            {/* Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 mr-1">
                <Sparkles className="h-3 w-3 text-indigo-600" />
                Quick-add:
              </span>
              {CATEGORY_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => addCategory(preset)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition"
                >
                  <Plus className="h-3 w-3" />
                  {preset.name}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {categories.map((cat, idx) => {
                const regCount = cat.registeredCount || 0;
                const lockedDelete = regCount > 0 || categories.length <= 1;
                return (
                  <div
                    key={cat.id || `cat-${idx}`}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-500">
                          #{idx + 1}
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          Free Pass
                        </span>
                        {regCount > 0 && (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                            {regCount} registered
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveCategory(idx, -1)}
                          disabled={idx === 0}
                          className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                          aria-label="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveCategory(idx, 1)}
                          disabled={idx === categories.length - 1}
                          className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                          aria-label="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCategory(idx)}
                          disabled={lockedDelete}
                          title={
                            regCount > 0
                              ? "Cannot remove a category with existing registrations"
                              : categories.length <= 1
                              ? "At least 1 category is required"
                              : "Remove category"
                          }
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                          aria-label="Remove category"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-600">
                          Category Name *
                        </label>
                        <input
                          type="text"
                          value={cat.name}
                          onChange={(e) =>
                            updateCategory(idx, { name: e.target.value })
                          }
                          placeholder="e.g. General, Student Pass, VIP"
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600">
                          Seat Quantity *
                        </label>
                        <input
                          type="number"
                          min={Math.max(1, regCount)}
                          value={cat.quantity}
                          onChange={(e) =>
                            updateCategory(idx, {
                              quantity:
                                e.target.value === ""
                                  ? ""
                                  : Math.max(1, parseInt(e.target.value, 10) || 1),
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600">
                        Description (optional)
                      </label>
                      <input
                        type="text"
                        value={cat.description || ""}
                        onChange={(e) =>
                          updateCategory(idx, { description: e.target.value })
                        }
                        placeholder="Who is this pass for or what does it include?"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Capacity & Public Preview Column */}
        <aside className="lg:col-span-5 space-y-6 lg:sticky lg:top-20">
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-soft space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Capacity Summary
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${livePreview.windowTone}`}
              >
                {livePreview.windowStatus}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/70">
                <p className="text-xs font-medium text-slate-500">
                  Effective Capacity
                </p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {livePreview.effectiveCap}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50/70 p-3.5 border border-emerald-200/70">
                <p className="text-xs font-medium text-emerald-700">
                  Seats Remaining
                </p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                  {livePreview.remainingTotal}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
              <span>Sum of category seats: {livePreview.sumQty}</span>
              <span>Already registered: {livePreview.totalReg}</span>
            </div>
          </section>

          {/* Public Page Ticket Picker Preview */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-elevated space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Public Ticket Selector Preview
                </h3>
                <p className="text-xs text-slate-500">
                  How visitors see remaining seats on your landing page
                </p>
              </div>
              <Users className="h-4 w-4 text-indigo-600" />
            </div>

            <div className="space-y-2.5">
              {categories.map((cat, idx) => {
                const rawLeft = Math.max(
                  0,
                  (Number(cat.quantity) || 0) - (cat.registeredCount || 0)
                );
                const visibleLeft = Math.min(
                  rawLeft,
                  livePreview.eventCapRemaining
                );
                return (
                  <div
                    key={idx}
                    className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                      visibleLeft > 0
                        ? "border-slate-200 bg-white"
                        : "border-slate-200 bg-slate-50 opacity-60"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {cat.name || "Untitled Pass"}
                        </p>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                          Free
                        </span>
                      </div>
                      {cat.description && (
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {cat.description}
                        </p>
                      )}
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        visibleLeft > 0
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {visibleLeft > 0
                        ? `${visibleLeft} seats left`
                        : "Sold out"}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </aside>
      </main>
    </div>
  );
}
