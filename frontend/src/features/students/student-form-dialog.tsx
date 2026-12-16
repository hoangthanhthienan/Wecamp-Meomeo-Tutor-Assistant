import { useState, type FormEvent } from "react";

import { Banner, Button, Dialog, TextField } from "../../components/ui";
import type { Student, StudentInput } from "./student-service";
import {
  toStudentInput,
  validateStudent,
  type StudentFormErrors,
  type StudentFormValues,
} from "./validate-student";

type StudentFormDialogProps = {
  /** The student being edited, or null when adding a new one. */
  student: Student | null;
  onSave: (input: StudentInput) => Promise<void>;
  onClose: () => void;
};

const FIELDS: { key: keyof StudentInput; label: string; type?: string }[] = [
  { key: "fullName", label: "Full name *" },
  { key: "phone", label: "Student phone", type: "tel" },
  { key: "parentName", label: "Parent name" },
  { key: "parentPhone", label: "Parent phone", type: "tel" },
  { key: "parentEmail", label: "Parent email" },
  { key: "notes", label: "Notes" },
];

export function StudentFormDialog({ student, onSave, onClose }: StudentFormDialogProps) {
  const [values, setValues] = useState<StudentFormValues>({
    fullName: student?.fullName ?? "",
    phone: student?.phone ?? "",
    parentName: student?.parentName ?? "",
    parentPhone: student?.parentPhone ?? "",
    parentEmail: student?.parentEmail ?? "",
    notes: student?.notes ?? "",
  });
  const [errors, setErrors] = useState<StudentFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;

    const nextErrors = validateStudent(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setSaveFailed(false);
    try {
      await onSave(toStudentInput(values));
    } catch {
      setSaveFailed(true);
      setSaving(false);
    }
  }

  return (
    <Dialog
      open
      title={student ? "Edit student" : "Add student"}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="student-form" loading={saving}>
            Save
          </Button>
        </>
      }
    >
      <form
        id="student-form"
        noValidate
        onSubmit={handleSubmit}
        style={{ display: "grid", gap: "var(--space-4)" }}
      >
        {saveFailed && (
          <Banner tone="danger" title="Could not save">
            Check your connection and try again.
          </Banner>
        )}
        {FIELDS.map((field) => (
          <TextField
            key={field.key}
            label={field.label}
            type={field.type}
            multiline={field.key === "notes"}
            value={values[field.key]}
            error={errors[field.key]}
            onChange={(event) => {
              setValues({ ...values, [field.key]: event.target.value });
              setErrors({ ...errors, [field.key]: undefined });
            }}
          />
        ))}
      </form>
    </Dialog>
  );
}
