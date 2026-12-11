import { Link } from "react-router-dom";
import { ArrowLeft, CalendarPlus } from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";

export default function CreateEventPlaceholderPage() {
  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <CalendarPlus className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          Create New Event
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          The quick-action route is wired and protected. In Phase 3, this page
          will launch the full Event Creation workflow (details, venue/mode,
          banner, and logo).
        </p>
        <Link
          to="/dashboard"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>
    </DashboardLayout>
  );
}
