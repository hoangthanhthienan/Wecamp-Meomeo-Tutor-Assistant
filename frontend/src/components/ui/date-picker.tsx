import { useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useOutsideClick } from "../../hooks/use-outside-click";
import { cx } from "../../lib/cx";
import { formatDMY, monthLabel, parseISO, toISO, type Lang } from "../../lib/date";
import { MiniMonth } from "./mini-month";
import { FieldShell } from "./field-shell";
import { Icon } from "./icon";

type DatePickerProps = {
  label?: string;
  /** yyyy-mm-dd */
  value?: string;
  onChange?: (iso: string) => void;
  min?: string;
  max?: string;
  hint?: string;
  error?: string;
  today?: string;
  lang?: Lang;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
  precision?: "day" | "month";
};

export function DatePicker({
  label, value, onChange, min, max, hint, error,
  today = toISO(new Date()), lang = "en", placeholder = "dd/mm/yyyy", disabled, id, className, precision = "day",
}: DatePickerProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const popupId = `${fieldId}-calendar`;
  const [open, setOpen] = useState(false);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const [view, setView] = useState(() => {
    const base = parseISO(value || today);
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  useOutsideClick(rootRef, open, () => setOpen(false), popupRef);

  useLayoutEffect(() => {
    if (!open) return;
    function reposition() {
      const trigger = triggerRef.current;
      const popup = popupRef.current;
      if (!trigger || !popup) return;
      const anchor = trigger.getBoundingClientRect();
      const edge = 8;
      const width = popup.offsetWidth || 306;
      const height = popup.offsetHeight || 320;
      const below = anchor.bottom + edge;
      const above = anchor.top - edge - height;
      const top = below + height > window.innerHeight - edge && above >= edge ? above
        : Math.max(edge, Math.min(below, window.innerHeight - height - edge));
      popup.style.top = `${top}px`;
      popup.style.left = `${Math.max(edge, Math.min(anchor.left, window.innerWidth - width - edge))}px`;
    }
    function onScroll(event: Event) {
      if (!(event.target instanceof Node) || !popupRef.current?.contains(event.target)) reposition();
    }
    reposition();
    const firstDay = popupRef.current?.querySelector<HTMLButtonElement>(
      '[aria-pressed="true"]:not(:disabled), [data-month-confirm]',
    ) ?? popupRef.current?.querySelector<HTMLButtonElement>(".pw-mini__day:not(:disabled)");
    firstDay?.focus({ preventScroll: true });
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open]);

  function closeAndFocus() {
    setOpen(false);
    triggerRef.current?.focus();
  }
  function toggle() {
    if (open) { setOpen(false); return; }
    const base = parseISO(value || today);
    setView(new Date(base.getFullYear(), base.getMonth(), 1));
    // Keep the popup inside the modal's focus boundary, outside its scrolling body.
    setPortalTarget(rootRef.current?.closest<HTMLElement>('[role="dialog"], [role="alertdialog"]') ?? document.body);
    setOpen(true);
  }
  return <FieldShell id={fieldId} label={label} hint={hint} error={error} className={className}>
    <div className="pw-dp" ref={rootRef} onKeyDown={(event) => {
      if (event.key === "Escape" && open) {
        event.stopPropagation();
        closeAndFocus();
      }
    }}>
      <button ref={triggerRef} id={fieldId} type="button" disabled={disabled}
        className={cx("pw-input pw-dp__btn", error && "pw-input--error", !value && "is-empty")}
        aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? popupId : undefined}
        aria-describedby={error || hint ? `${fieldId}-msg` : undefined} onClick={toggle}>
        <Icon name="calendar" size={20} /><span>{value ? (precision === "month" ? monthLabel(parseISO(value), lang) : formatDMY(parseISO(value))) : placeholder}</span>
      </button>
      {open && portalTarget && createPortal(
        <div ref={popupRef} id={popupId} className="pw-dp__pop" role="dialog" aria-label={precision === "month" ? "Choose month" : "Choose date"}>
          <MiniMonth view={view} onView={setView} value={value} min={min} max={max} today={today} lang={lang} selectMonth={precision === "month"}
            onPick={(iso) => { onChange?.(iso); closeAndFocus(); }} />
        </div>, portalTarget,
      )}
    </div>
  </FieldShell>;
}
