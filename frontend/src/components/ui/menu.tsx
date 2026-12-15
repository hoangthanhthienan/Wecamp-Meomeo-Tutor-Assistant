import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { cx } from "../../lib/cx";
import { Button } from "./button";
import { Icon, type IconName } from "./icon";

export type MenuItem = {
  label?: string;
  icon?: IconName;
  tone?: "danger";
  disabled?: boolean;
  onSelect?: () => void;
  divider?: boolean;
};

type MenuProps = {
  items: MenuItem[];
  label?: string;
  align?: "end" | "start";
  trigger?: (state: { open: boolean; toggle: () => void; id: string }) => ReactNode;
  className?: string;
};

export function Menu({ items, label = "Actions", align = "end", trigger, className }: MenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return undefined;
    function handleMouseDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [open]);

  useEffect(() => {
    if (open) listRef.current?.querySelector<HTMLElement>("button:not([disabled])")?.focus();
  }, [open]);

  function move(event: KeyboardEvent, direction: number) {
    const buttons = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>("button:not([disabled])") ?? [],
    );
    if (!buttons.length) return;
    const index = buttons.indexOf(document.activeElement as HTMLElement);
    event.preventDefault();
    buttons[(index + direction + buttons.length) % buttons.length].focus();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      setOpen(false);
      rootRef.current?.querySelector<HTMLElement>("button")?.focus();
    } else if (event.key === "ArrowDown") move(event, 1);
    else if (event.key === "ArrowUp") move(event, -1);
  }

  const toggle = () => setOpen((current) => !current);

  return (
    <div
      className={cx("pw-menu", className)}
      ref={rootRef}
      onKeyDown={open ? handleKeyDown : undefined}
    >
      {trigger ? (
        trigger({ open, toggle, id })
      ) : (
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          icon="more"
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={id}
          onClick={toggle}
        />
      )}
      {open && (
        <ul
          id={id}
          role="menu"
          ref={listRef}
          className={cx("pw-menu__list", align === "start" && "pw-menu__list--start")}
        >
          {items.map((item, index) =>
            item.divider ? (
              <li key={`divider-${index}`} role="separator" className="pw-menu__sep" />
            ) : (
              <li key={item.label ?? index} role="none">
                <button
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  className={cx("pw-menu__item", item.tone === "danger" && "pw-menu__item--danger")}
                  onClick={() => {
                    setOpen(false);
                    item.onSelect?.();
                  }}
                >
                  {item.icon && <Icon name={item.icon} size={18} />}
                  <span>{item.label}</span>
                </button>
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  );
}
