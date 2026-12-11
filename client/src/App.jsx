import { BrowserRouter, Route, Routes } from "react-router-dom";
import { CalendarDays } from "lucide-react";

function HomePage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-slate-50 to-indigo-50">
      <div className="max-w-lg w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center">
        <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
          <CalendarDays className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">
          EventHub Platform
        </h1>
        <p className="mt-2 text-slate-600 text-sm">
          Project foundation initialized. Ready for Phase 1: Organization
          Authentication & Dashboard.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
      </Routes>
    </BrowserRouter>
  );
}
