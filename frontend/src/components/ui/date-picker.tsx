import { useId, useRef, useState } from "react";

import { useOutsideClick } from "../../hooks/use-outside-click";
import { cx } from "../../lib/cx";
import {
  WEEKDAYS,
  addDays,
  formatDMY,
  mondayOf,
  monthLabel,
  parseISO,
  toISO,
  type Lang,
} from "../../lib/date";
import { Button } from "./button";
import { FieldShell } from "./field-shell";
import { Icon } from "./icon";

type MiniMonthProps = {
  view: Date;
  onView: (view: Date) => void;
  value?: string;
  min?: string;
  max?: string;
  today: string;
  lang: Lang;
  onPick: (iso: string) => void;
};

function MiniMonth({ view, onView, value, min, max, today, lang, onPick }: MiniMonthProps) {
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const gridStart = mondayOf(first);
  const cells = Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));

  return (
    <div className="pw-mini">
      <div className="pw-mini__bar">
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          icon="chevron-left"
          aria-label="Previous month"
          onClick={() => onView(new Date(first.getFullYear(), first.getMonth() - 1, 1))}
        />
        <div className="pw-mini__title" aria-live="polite">
          {monthLabel(first, lang)}
        </div>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          icon="chevron-right"
          aria-label="Next month"
          onClick={() => onView(new Date(first.getFullYear(), first.getMonth() + 1, 1))}
        />
      </div>
      <div className="pw-mini__grid" role="grid">
        {WEEKDAYS[lang].map((weekday) => (
          <div key={weekday} className="pw-mini__wd" role="columnheader">
            {weekday}
          </div>
        ))}
        {cells.map((day) => {
          const iso = toISO(day);
          const disabled = (min && iso < min) || (max && iso > max);
          return (
            <button
              key={iso}
              type="button"
              disabled={!!disabled}
              className={cx(
                "pw-mini__day pw-num",
                day.getMonth() !== first.getMonth() && "is-out",
                iso === today && "is-today",
                iso === value && "is-selected",
              )}
              aria-pressed={iso === value}
              aria-label={formatDMY(day)}
              onClick={() => onPick(iso)}
            >
              {day.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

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
