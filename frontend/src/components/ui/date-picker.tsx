import { useId, useRef, useState } from "react";

import { useOutsideClick } from "../../hooks/use-outside-click";
import { cx } from "../../lib/cx";
import {
  formatDMY,
  parseISO,
  toISO,
  type Lang,
} from "../../lib/date";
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
};

export function DatePicker({
  label,
  value,
  onChange,
  min,
  max,
  hint,
  error,
  today = toISO(new Date()),
  lang = "en",
  placeholder = "dd/mm/yyyy",
  disabled,
  id,
  className,
}: DatePickerProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => {
    const base = value ? parseISO(value) : parseISO(today);
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const rootRef = useRef<HTMLDivElement>(null);

  useOutsideClick(rootRef, open, () => setOpen(false));

  return (
    <FieldShell id={fieldId} label={label} hint={hint} error={error} className={className}>
      <div
        className="pw-dp"
        ref={rootRef}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
      >
        <button
          id={fieldId}
          type="button"
          disabled={disabled}
          className={cx("pw-input pw-dp__btn", error && "pw-input--error", !value && "is-empty")}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-describedby={error || hint ? `${fieldId}-msg` : undefined}
          onClick={() => setOpen((current) => !current)}
        >
          <Icon name="calendar" size={20} />
          <span>{value ? formatDMY(parseISO(value)) : placeholder}</span>
        </button>
        {open && (
          <div className="pw-dp__pop" role="dialog" aria-label="Choose date">
            <MiniMonth
              view={view}
              onView={setView}
              value={value}
              min={min}
              max={max}
              today={today}
              lang={lang}
              onPick={(iso) => {
                onChange?.(iso);
                setOpen(false);
              }}
            />
          </div>
        )}
      </div>
    </FieldShell>
  );
}
