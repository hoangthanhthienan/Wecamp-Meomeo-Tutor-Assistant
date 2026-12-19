import { Fragment, useRef, useState, type FormEvent } from "react";

import { Banner, Button, Dialog, TextField } from "../../components/ui";
import type { Student, StudentInput } from "./student-service";
import {
  findSameName,
  toStudentInput,
  validateStudent,
  type StudentFormErrors,
  type StudentFormValues,
} from "./validate-student";

type StudentFormDialogProps = {
  /** The student being edited, or null when adding a new one. */
  student: Student | null;
  /** Students already saved; used to warn before adding the same name twice. */
  existing: Student[];
  onSave: (input: StudentInput) => Promise<void>;
  onClose: () => void;
};

const FIELDS: { key: keyof StudentInput; label: string; type?: string; placeholder: string }[] = [
  { key: "fullName", label: "Full name *", placeholder: "e.g. Nguyễn Minh Anh" },
  { key: "phone", label: "Student phone", type: "tel", placeholder: "e.g. 0901 234 567" },
  { key: "email", label: "Student email", type: "email", placeholder: "e.g. minhanh@example.com" },
  { key: "parentName", label: "Parent name", placeholder: "e.g. Nguyễn Văn Bình" },
  { key: "parentPhone", label: "Parent phone", type: "tel", placeholder: "e.g. 0912 345 678" },
  { key: "parentEmail", label: "Parent email", type: "email", placeholder: "e.g. parent@example.com" },
  { key: "notes", label: "Notes", placeholder: "Anything worth remembering" },
];

export function StudentFormDialog({ student, existing, onSave, onClose }: StudentFormDialogProps) {
  const [values, setValues] = useState<StudentFormValues>({
    fullName: student?.fullName ?? "",
    phone: student?.phone ?? "",
    email: student?.email ?? "",
    parentName: student?.parentName ?? "",
    parentPhone: student?.parentPhone ?? "",
    parentEmail: student?.parentEmail ?? "",
    notes: student?.notes ?? "",
  });
  const [errors, setErrors] = useState<StudentFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // Shown while typing, so the tutor sees it before pressing Save.
  // When editing, the student being edited does not count as a duplicate of themselves.
  const sameName = findSameName(
    values.fullName,
    existing.filter((s) => s.id !== student?.id),
  );

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;

    const nextErrors = validateStudent(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      // Keyboard and screen reader users land on the first field to fix, not on the Save button.
      requestAnimationFrame(() =>
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }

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
            {sameName.length > 0 ? (student ? "Save anyway" : "Add as a new student") : "Save"}
          </Button>
        </>
      }
    >
      <form
        id="student-form"
        ref={formRef}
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
          <Fragment key={field.key}>
            <TextField
              label={field.label}
              type={field.type}
              placeholder={field.placeholder}
              multiline={field.key === "notes"}
              value={values[field.key]}
              error={errors[field.key]}
              onChange={(event) => {
                setValues({ ...values, [field.key]: event.target.value });
                setErrors({ ...errors, [field.key]: undefined });
              }}
            />
            {/* Below the name field, so the field does not jump while the tutor types. */}
            {field.key === "fullName" && sameName.length > 0 && (
              <Banner tone="warning" title="A student with this name already exists">
                {sameName
                  .map((s) => (s.phone ? `${s.fullName} (${s.phone})` : s.fullName))
                  .join(", ")}
                . If this is the same person, close this form and edit or enroll them instead. Different people can share a name.
              </Banner>
            )}
          </Fragment>
        ))}
      </form>
    </Dialog>
  );
}
