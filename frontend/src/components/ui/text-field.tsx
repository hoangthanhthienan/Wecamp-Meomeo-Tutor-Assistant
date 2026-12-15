import { useId, type InputHTMLAttributes } from "react";

import { cx } from "../../lib/cx";
import { FieldShell } from "./field-shell";
import { Icon, type IconName } from "./icon";

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  label?: string;
  hint?: string;
  error?: string;
  success?: string;
  icon?: IconName;
  multiline?: boolean;
};

export function TextField({
  label,
  hint,
  error,
  success,
  icon,
  multiline,
  className,
  id,
  ...rest
}: TextFieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const state = error ? "error" : success ? "success" : "";
  const describedBy = error || success || hint ? `${fieldId}-msg` : undefined;
  const inputClass = cx(
    "pw-input",
    icon && "pw-input--icon",
    multiline && "pw-input--multi",
    state && `pw-input--${state}`,
  );

  return (
    <FieldShell
      id={fieldId}
      label={label}
      hint={hint}
      error={error}
      success={success}
      className={className}
    >
      <div className="pw-input-wrap">
        {icon && !multiline && (
          <Icon name={icon} size={20} className="pw-input-wrap__icon" />
        )}
        {multiline ? (
          <textarea
            id={fieldId}
            rows={3}
            className={inputClass}
            aria-invalid={error ? "true" : undefined}
            aria-describedby={describedBy}
            {...(rest as unknown as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
          />
        ) : (
          <input
            id={fieldId}
            className={inputClass}
            aria-invalid={error ? "true" : undefined}
            aria-describedby={describedBy}
            {...rest}
          />
        )}
      </div>
    </FieldShell>
  );
}
