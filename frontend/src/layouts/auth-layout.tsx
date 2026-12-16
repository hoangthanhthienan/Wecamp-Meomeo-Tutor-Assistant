import { Outlet, useLocation } from "react-router-dom";

import { Brand } from "../components/layout/brand";
import { Card } from "../components/ui/card";
import "./layouts.css";

export function AuthLayout() {
  const { pathname } = useLocation();
  const isOAuthPage = pathname === "/auth/callback" || pathname === "/onboarding";
  return (
    <div className={`auth-layout${isOAuthPage ? " auth-layout--oauth" : ""}`}>
      <Brand />
      <Card className="auth-layout__card" padding="lg">
        <Outlet />
      </Card>
    </div>
  );
}
