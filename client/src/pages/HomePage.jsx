import { Link } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  LayoutTemplate,
  MapPin,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
} from "lucide-react";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

const HIGHLIGHTS = [
  {
    icon: LayoutTemplate,
    title: "No-Code Landing Page Builder",
    description:
      "Design event pages with custom colors, fonts, schedules, speakers, sponsors, and live preview.",
    accent: "from-indigo-500 to-violet-600",
  },
  {
    icon: ClipboardList,
    title: "Dynamic Registration Forms",
    description:
      "Add custom inputs, dropdowns, radios, checkboxes, and validations tailored to each event.",
    accent: "from-sky-500 to-indigo-600",
  },
  {
    icon: Ticket,
    title: "Ticket Tiers & Seat Limits",
    description:
      "Offer free passes with category capacities, registration windows, and atomic seat tracking.",
    accent: "from-emerald-500 to-teal-600",
  },
  {
    icon: ShieldCheck,
    title: "Organizer Analytics & CSV",
    description:
      "Manage dedicated organization workspaces, filter attendees, and export clean CSVs anytime.",
    accent: "from-amber-500 to-orange-600",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Create Your Organization & Event",
    desc: "Register your team, configure event date, online/offline venue, banner, and unique URL slug.",
  },
  {
    step: "02",
    title: "Build Page, Form & Ticket Tiers",
    desc: "Arrange sections without code, choose participant fields, and set free pass capacities.",
  },
  {
    step: "03",
    title: "Publish & Manage Attendees",
    desc: "Share your public /event/slug link, send confirmation emails, and track registrations live.",
  },
];

export default function HomePage() {
  const { organization } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
          <div className="absolute inset-0 bg-dot-grid opacity-70 pointer-events-none" />
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 h-80 w-[42rem] rounded-full bg-indigo-200/30 blur-3xl pointer-events-none" />

          <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
            <div className="mx-auto max-w-3xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
                <Sparkles className="h-3.5 w-3.5" />
                Zero Fees • Built for Organizations &amp; Communities
              </span>
              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl leading-[1.1]">
                Launch stunning event pages &amp;{" "}
                <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                  collect registrations
                </span>
              </h1>
              <p className="mt-5 text-base text-slate-600 sm:text-lg max-w-2xl mx-auto leading-relaxed">
                Everything your organization needs to create events, design
                custom landing pages without code, manage free ticket passes,
                and export attendee rosters.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
                {organization ? (
                  <Link
                    to="/dashboard"
                    className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3.5 text-sm font-semibold text-white shadow-elevated hover:opacity-95 transition"
                  >
                    Open Organization Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/signup"
                      className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3.5 text-sm font-semibold text-white shadow-elevated hover:opacity-95 transition"
                    >
                      Register Your Organization
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/login"
                      className="inline-flex w-full sm:w-auto items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 shadow-soft hover:bg-slate-50 transition"
                    >
                      Organization Login
                    </Link>
                  </>
                )}
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  No payment gateway required
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Live preview before publishing
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Instant CSV export
                </span>
              </div>
            </div>

            {/* Product Preview Showcase Card */}
            <div className="mt-14 mx-auto max-w-4xl rounded-2xl border border-slate-200/90 bg-white shadow-elevated overflow-hidden ring-1 ring-slate-900/5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-4 py-2.5">
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>
                <span className="truncate max-w-[190px] sm:max-w-none rounded-md bg-white border border-slate-200 px-3 py-0.5 text-[11px] font-medium text-slate-500">
                  eventhub.app/event/techfest-2027
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 shrink-0">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Live
                </span>
              </div>

              <div className="grid sm:grid-cols-5">
                <div className="sm:col-span-3 bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-6 sm:p-8 text-white">
                  <span className="inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">
                    Tech &amp; Hackathon
                  </span>
                  <h2 className="mt-3 text-xl sm:text-2xl font-extrabold">
                    TechFest Annual Summit 2027
                  </h2>
                  <p className="mt-2 text-xs sm:text-sm text-indigo-100 leading-relaxed">
                    Two days of keynotes, hands-on workshops, and networking
                    with builders and industry leaders.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3 text-xs text-white/90">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/20 px-2.5 py-1">
                      <Calendar className="h-3.5 w-3.5" />
                      Feb 15, 2027
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/20 px-2.5 py-1">
                      <MapPin className="h-3.5 w-3.5" />
                      Main Auditorium
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-2 p-6 bg-slate-50/70 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Available Passes
                    </p>
                    <div className="rounded-xl border border-indigo-200 bg-white p-3 flex items-center justify-between shadow-soft">
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          General Pass
                        </p>
                        <p className="text-[11px] text-slate-500">Free Entry</p>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        42 left
                      </span>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          Student Pass
                        </p>
                        <p className="text-[11px] text-slate-500">Free Entry</p>
                      </div>
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                        18 left
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-200">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      <Users className="h-3.5 w-3.5 text-indigo-600" />
                      240 registered
                    </span>
                    <span className="font-semibold text-indigo-600">
                      Instant Pass →
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Cards */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Built end-to-end for event organizers
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600">
              From drafting your event page to exporting the final check-in
              sheet, every step stays organized in one studio.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HIGHLIGHTS.map(({ icon: Icon, title, description, accent }) => (
              <div
                key={title}
                className="group rounded-2xl border border-slate-200/90 bg-white p-6 shadow-soft hover:shadow-elevated hover:-translate-y-0.5 transition duration-200"
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-sm`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  {title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 3-Step Workflow Strip */}
        <section className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="grid gap-6 md:grid-cols-3">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-xs font-extrabold text-white">
                    {item.step}
                  </span>
                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-6 px-4 text-center text-xs text-slate-500 flex flex-wrap items-center justify-center gap-4">
        <span>EventHub — Event Management &amp; Registration Platform</span>
        <Link
          to="/admin/login"
          className="font-semibold text-slate-600 hover:text-indigo-600 transition"
        >
          Platform Admin
        </Link>
      </footer>
    </div>
  );
}
