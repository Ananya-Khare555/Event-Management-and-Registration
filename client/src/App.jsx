import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { GuestRoute, ProtectedRoute } from "./components/RouteGuards";
import HomePage from "./pages/HomePage";
import SignupPage from "./pages/SignupPage";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import EventsListPage from "./pages/EventsListPage";
import CreateEventPage from "./pages/CreateEventPage";
import EventWorkspacePage from "./pages/EventWorkspacePage";
import LandingPageBuilderPage from "./pages/LandingPageBuilderPage";
import FormBuilderPage from "./pages/FormBuilderPage";
import TicketSettingsPage from "./pages/TicketSettingsPage";
import PublicEventPage from "./pages/PublicEventPage";
import RegistrationConfirmationPage from "./pages/RegistrationConfirmationPage";
import EventManagePage from "./pages/EventManagePage";
import AdminLoginPage from "./pages/AdminLoginPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/signup"
            element={
              <GuestRoute>
                <SignupPage />
              </GuestRoute>
            }
          />
          <Route
            path="/login"
            element={
              <GuestRoute>
                <LoginPage />
              </GuestRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events"
            element={
              <ProtectedRoute>
                <EventsListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/new"
            element={
              <ProtectedRoute>
                <CreateEventPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:id"
            element={
              <ProtectedRoute>
                <EventWorkspacePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:id/builder"
            element={
              <ProtectedRoute>
                <LandingPageBuilderPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:id/form"
            element={
              <ProtectedRoute>
                <FormBuilderPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:id/tickets"
            element={
              <ProtectedRoute>
                <TicketSettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:id/manage"
            element={
              <ProtectedRoute>
                <EventManagePage />
              </ProtectedRoute>
            }
          />
          <Route path="/event/:slug" element={<PublicEventPage />} />
          <Route
            path="/event/:slug/confirmation/:code"
            element={<RegistrationConfirmationPage />}
          />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
