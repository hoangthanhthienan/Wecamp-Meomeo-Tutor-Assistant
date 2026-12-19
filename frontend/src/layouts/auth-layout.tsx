import { Outlet } from "react-router-dom";

import { FallingStationery } from "../components/landing/falling-stationery";
import { PaperBackground } from "../components/landing/paper-background";
import { Brand } from "../components/layout/brand";
import { Card } from "../components/ui/card";
import "./layouts.css";

export function AuthLayout() {
  return (
    <div className="auth-layout">
      <PaperBackground />
      <FallingStationery />
      <div className="auth-layout__main">
        <Brand />
        <Card className="auth-layout__card" padding="lg">
          <Outlet />
        </Card>
      </div>
    </div>
  );
}
