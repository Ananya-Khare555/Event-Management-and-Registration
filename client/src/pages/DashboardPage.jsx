import { Building2, CalendarDays, Mail, Phone, ShieldCheck } from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { resolveMediaUrl } from "../lib/media";

export default function DashboardPage() {
  const { organization } = useAuth();
  const logoSrc = resolveMediaUrl(organization?.logoUrl);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome, {organization?.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Your private organization workspace. Only events and registrations
              created by your organization appear here.
            </p>
          </div>
        </div>

        {/* Organization Profile Summary Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            {logoSrc ? (
              <img
                src={logoSrc}
                alt={organization?.name}
                className="h-20 w-20 rounded-2xl object-cover border border-slate-200 bg-slate-50 shrink-0"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                <Building2 className="h-9 w-9" />
              </div>
            )}

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-lg font-bold text-slate-900">
                  {organization?.name}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verified Workspace
                </span>
              </div>

              {organization?.description && (
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {organization.description}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-4 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {organization?.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {organization?.phone}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Workspace Shell Ready for Phase 2 */}
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <CalendarDays className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900">
            Organization Dashboard Ready
          </h3>
          <p className="mt-1.5 max-w-md mx-auto text-sm text-slate-600">
            Authentication and server-side access control are active. Next up in
            Phase 2: event stats, upcoming/past events, recent registrations, and
            quick event creation.
          </p>
        </section>
      </div>
    </DashboardLayout>
  );
}
