import { Navigate, Outlet } from "react-router-dom";
import { homeFor, useAuth, type Profile } from "./auth-context";
import { Button } from "../components/ui/button";
import { useState } from "react";
import { LogoLoader } from "../components/common/logo-loader";
export function ProtectedRoute({ role }: { role?: Profile["role"] }) {
  const { session, profile, loading, recovering, error, needsOnboarding, retry, signOut } = useAuth();
  const [logoutError, setLogoutError] = useState("");
  if (recovering) return <Navigate to="/reset-password" replace />;
  if (loading) return <LogoLoader fullScreen />;
  if (!session) return <Navigate to="/sign-in" replace />;
  if (needsOnboarding) return <Navigate to="/onboarding" replace />;
  if (error || !profile) return <main><p role="alert">{logoutError || error || "Unable to load profile."}</p><Button onClick={retry}>Retry</Button><Button onClick={() => { void signOut().catch((e: Error) => setLogoutError(e.message)); }}>Sign out</Button></main>;
  if (!role || role !== profile.role) return <Navigate to={homeFor(profile.role)} replace />;
  return <Outlet />;
}
