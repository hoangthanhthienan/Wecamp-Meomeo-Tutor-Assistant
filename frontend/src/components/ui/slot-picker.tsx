import { useId } from "react";

import { cx } from "../../lib/cx";

type SlotPickerProps = {
  legend?: string;
  days: {
    label: string;
    slots: { id: string; time: string; disabled?: boolean }[];
  }[];
  value?: string;
  onChange: (id: string) => void;
  className?: string;
};

export function SlotPicker({ legend, days, value, onChange, className }: SlotPickerProps) {
  const name = useId();

  return (
    <fieldset className={cx("pw-fieldset pw-slots", className)}>
      {legend && <legend className="pw-label">{legend}</legend>}
      {days.map((day) => (
        <div key={day.label} className="pw-slots__day">
          <p className="pw-slots__label">{day.label}</p>
          <div className="pw-slots__row" role="radiogroup" aria-label={day.label}>
            {day.slots.length === 0 && <span className="pw-slots__none">No free slots</span>}
            {day.slots.map((slot) => {
              const selected = value === slot.id;
              return (
                <label
                  key={slot.id}
                  className={cx("pw-slot", selected && "is-selected", slot.disabled && "is-disabled")}
                >
                  <input
                    type="radio"
                    className="pw-slot__input"
                    name={name}
                    value={slot.id}
                    checked={selected}
                    disabled={slot.disabled}
                    onChange={() => onChange(slot.id)}
                  />
                  <span className="pw-slot__time pw-num">{slot.time}</span>
                  {slot.disabled && <span className="pw-slot__tag">Booked</span>}
                </label>
              );
            })}
          </div>
        </div>
      ))}
    </fieldset>
  );
}
