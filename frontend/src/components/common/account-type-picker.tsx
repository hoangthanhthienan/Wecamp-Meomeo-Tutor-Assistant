import { RadioGroup } from "../ui/radio-group";
import "./account-type-picker.css";

export function AccountTypePicker({ value, onChange, name = "accountType", disabled }: {
  value: string; onChange: (value: string) => void; name?: string; disabled?: boolean;
}) {
  return <RadioGroup legend="Choose your account type" className="account-type-picker"
    name={name} value={value} onChange={onChange} required disabled={disabled} indicator="check"
    options={[
      { value: "TUTOR", label: "Tutor", icon: "users", hint: "Manage classes and students." },
      { value: "STUDENT", label: "Student", icon: "book", hint: "Follow your lessons and schedule." },
    ]} />;
}
