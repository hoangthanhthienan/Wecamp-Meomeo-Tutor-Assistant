import { Outlet } from "react-router-dom";

import { Brand } from "../components/layout/brand";
import { Card } from "../components/ui/card";
import "./layouts.css";

export function AuthLayout() {
  return (
    <div className="auth-layout">
      <Brand />
      <Card className="auth-layout__card" padding="lg">
        <Outlet />
      </Card>
    </div>
  );
}
