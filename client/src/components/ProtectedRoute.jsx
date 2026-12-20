import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { FullPageLoader } from "./ui/States";

export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <FullPageLoader />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
