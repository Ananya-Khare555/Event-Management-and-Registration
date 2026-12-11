import { Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

function FullscreenLoader() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-600 gap-3">
      <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      <p className="text-sm font-medium">Loading your workspace...</p>
    </div>
  );
}

export function ProtectedRoute({ children }) {
  const { organization, loading } = useAuth();

  if (loading) return <FullscreenLoader />;
  if (!organization) return <Navigate to="/login" replace />;

  return children;
}

export function GuestRoute({ children }) {
  const { organization, loading } = useAuth();

  if (loading) return <FullscreenLoader />;
  if (organization) return <Navigate to="/dashboard" replace />;

  return children;
}
