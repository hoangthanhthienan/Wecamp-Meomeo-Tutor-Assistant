import { NavLink, Outlet } from "react-router-dom";

import { Brand } from "../components/layout/brand";
import { Footer } from "../components/layout/footer";
import { studentNavItems } from "../components/layout/nav-items";
import { useTheme } from "../hooks/use-theme";
import { Avatar } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import "./layouts.css";

export function StudentLayout() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="simple-layout">
      <header className="layout-header">
        <Brand to="/student/schedule" />
        <nav className="layout-header__links" aria-label="Main">
          {studentNavItems.map((item) => (
            <NavLink key={item.to} to={item.to} className="layout-header__link">
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="layout-header__actions">
          <Button
            variant="ghost"
            iconOnly
            icon={theme === "dark" ? "sun" : "moon"}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            onClick={toggleTheme}
          />
          <Avatar name="Student" size="sm" />
        </div>
      </header>
      <main className="simple-layout__content">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
