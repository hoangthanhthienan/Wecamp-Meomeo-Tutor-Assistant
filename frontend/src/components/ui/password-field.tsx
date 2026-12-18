import { useState, type ComponentProps } from "react";
import { validatePassword } from "../../auth/validation";
import { TextField } from "./text-field";

type PasswordFieldProps = Omit<ComponentProps<typeof TextField>, "type" | "multiline"> & {
  matchValue?: string;
};

export function PasswordField({ matchValue, error, onBlur, onChange, ...props }: PasswordFieldProps) {
  const [touched, setTouched] = useState(false);
  const [entered, setEntered] = useState(String(props.defaultValue ?? ""));
  const value = props.value === undefined ? entered : String(props.value);
  const requirements = touched ? validatePassword(value) : "";
  const mismatch = touched && matchValue !== undefined && value !== matchValue ? "Passwords do not match." : "";
  const validation = [requirements, mismatch].filter(Boolean).join(" ");
  const success = touched && !error && !validation
    ? matchValue !== undefined ? "Passwords match" : props.autoComplete === "new-password" ? "Strong password" : undefined
    : undefined;

  return <TextField {...props} type="password" error={error || validation || undefined} success={success}
    onBlur={(event) => {
      setEntered(event.currentTarget.value);
      setTouched(true);
      onBlur?.(event);
    }}
    onChange={(event) => {
      setEntered(event.currentTarget.value);
      onChange?.(event);
    }} />;
}
