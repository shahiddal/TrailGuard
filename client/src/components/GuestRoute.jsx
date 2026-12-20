import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { FullPageLoader } from "./ui/States";

// Pages only for logged-out users (Login, Register).
// A logged-in user is sent to the home page instead.
export default function GuestRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <FullPageLoader />;
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
