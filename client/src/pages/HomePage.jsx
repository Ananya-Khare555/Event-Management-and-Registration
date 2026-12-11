import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  LayoutTemplate,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

const HIGHLIGHTS = [
  {
    icon: LayoutTemplate,
    title: "No-Code Landing Page Builder",
    description:
      "Customize sections, colors, fonts, schedules, speakers, and preview before publishing.",
  },
  {
    icon: CheckCircle2,
    title: "Dynamic Registration Forms",
    description:
      "Choose exactly what participant details to collect with custom validation rules.",
  },
  {
    icon: Ticket,
    title: "Ticket Categories & Capacity",
    description:
      "Create free passes with seat caps, registration windows, and live seat tracking.",
  },
  {
    icon: ShieldCheck,
    title: "Organizer Isolation & Insights",
    description:
      "Manage participants, filter registrations, and export CSVs in a private dashboard.",
  },
];

export default function HomePage() {
  const { organization } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
              Free Event Hosting &amp; Registration Platform
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Launch event pages &amp; collect registrations in minutes
            </h1>
            <p className="mt-4 text-base text-slate-600 sm:text-lg">
              Built for organizations, colleges, and communities. Design your
              event landing page, customize your registration form, and manage
              attendees from one clean dashboard.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              {organization ? (
                <Link
                  to="/dashboard"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
                >
                  Open Organization Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/signup"
                    className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
                  >
                    Register Your Organization
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex w-full sm:w-auto items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    Organization Login
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-slate-900">
                  {title}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
