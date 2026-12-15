import type { KeyboardEvent } from "react";

import { cx } from "../../lib/cx";

type TabsProps = {
  tabs: { id: string; label: string; count?: number }[];
  activeId: string;
  onChange: (id: string) => void;
  "aria-label"?: string;
  idPrefix?: string;
  className?: string;
};

export function Tabs({
  tabs,
  activeId,
  onChange,
  idPrefix = "tabs",
  className,
  "aria-label": ariaLabel,
}: TabsProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const current = tabs.findIndex((tab) => tab.id === activeId);
    let next: number | null = null;

    if (event.key === "ArrowRight") next = (current + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (current - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;

    if (next !== null) {
      event.preventDefault();
      onChange(tabs[next].id);
      event.currentTarget
        .querySelectorAll<HTMLElement>("[role=tab]")[next]
        ?.focus();
    }
  }

  return (
    <div
      className={cx("pw-tabs", className)}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
    >
      {tabs.map((tab) => {
        const selected = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            className={cx("pw-tabs__tab", selected && "is-selected")}
            onClick={() => onChange(tab.id)}
          >
            <span>{tab.label}</span>
            {tab.count != null && <span className="pw-tabs__count pw-num">{tab.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
