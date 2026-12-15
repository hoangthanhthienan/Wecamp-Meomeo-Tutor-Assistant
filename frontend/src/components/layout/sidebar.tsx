import { NavLink } from "react-router-dom";

import { cx } from "../../lib/cx";
import { Icon } from "../ui/icon";
import { Brand } from "./brand";
import type { NavItem } from "./nav-items";

type SidebarProps = {
  items: NavItem[];
  settingsTo?: string;
  isOpen: boolean;
  onClose: () => void;
};

export function Sidebar({ items, settingsTo, isOpen, onClose }: SidebarProps) {
  return (
    <>
      <div
        className={cx("layout-backdrop", isOpen && "layout-backdrop--visible")}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={cx("layout-sidebar", isOpen && "layout-sidebar--open")}>
        <nav className="pw-nav" aria-label="Main">
          <div className="pw-nav__brand">
            <Brand to="/tutor/dashboard" />
          </div>
          <ul className="pw-nav__list">
            {items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    cx("pw-nav__item", isActive && "is-active")
                  }
                  onClick={onClose}
                >
                  <Icon name={item.icon} size={20} />
                  <span className="pw-nav__label">{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
          {settingsTo && (
            <div className="pw-nav__footer">
              <NavLink
                to={settingsTo}
                className={({ isActive }) =>
                  cx("pw-nav__item", isActive && "is-active")
                }
                onClick={onClose}
              >
                <Icon name="settings" size={20} />
                <span className="pw-nav__label">Settings</span>
              </NavLink>
            </div>
          )}
        </nav>
      </aside>
    </>
  );
}
