import { Navigate, Outlet } from "react-router-dom";
import { homeFor, useAuth, type Profile } from "./auth-context";
import { Banner } from "../components/ui/banner";
import { Card } from "../components/ui/card";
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
  if (error || !profile) return <main style={{ maxWidth: "36rem", margin: "var(--space-6) auto", padding: "var(--space-4)" }}><Card><Banner tone="danger" title="Unable to load your account">{logoutError || error || "Unable to load profile."}</Banner><div style={{ display: "flex", gap: "var(--space-3)", marginTop: "var(--space-4)" }}><Button onClick={retry}>Retry</Button><Button onClick={() => { void signOut().catch((e: Error) => setLogoutError(e.message)); }}>Sign out</Button></div></Card></main>;
  if (!role || role !== profile.role) return <Navigate to={homeFor(profile.role)} replace />;
  return <Outlet />;
}
