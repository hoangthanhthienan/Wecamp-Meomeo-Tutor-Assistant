import { useEffect, useState } from "react";

import { EmptyState } from "../../components/common/empty-state";
import { PageHeader } from "../../components/common/page-header";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { ConfirmDialog, Dialog } from "../../components/ui/dialog";
import { Menu } from "../../components/ui/menu";
import { Select } from "../../components/ui/select";
import { Table, type TableColumn } from "../../components/ui/table";
import { TextField } from "../../components/ui/text-field";
import { formatVND } from "../../lib/format";
import {
  ALLOWED_POLICIES,
  CLASS_TYPE_LABELS,
  TUITION_POLICY_LABELS,
  createClass,
  fetchClasses,
  updateClass,
  archiveClass,
  type ClassItem,
  type ClassStatus,
  type ClassType,
  type TuitionPolicy,
} from "../../services/class-service";

type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger";

const STATUS_BADGE: Record<ClassStatus, { tone: BadgeTone; label: string }> = {
  DRAFT: { tone: "neutral", label: "Draft" },
  PUBLISHED: { tone: "success", label: "Published" },
  COMPLETED: { tone: "accent", label: "Completed" },
  ARCHIVED: { tone: "warning", label: "Archived" },
};

const CLASS_TYPES: ClassType[] = ["FIXED_GROUP", "FIXED_PRIVATE", "FLEXIBLE_PRIVATE", "COURSE", "WORKSHOP"];

type FormState = {
  name: string;
  subject: string;
  classType: ClassType;
  tuitionPolicy: TuitionPolicy;
  tuitionAmount: string;
  capacity: string;
  totalSessions: string;
};

const INITIAL_FORM: FormState = {
  name: "",
  subject: "",
  classType: "FIXED_GROUP",
  tuitionPolicy: "FIXED_MONTHLY",
  tuitionAmount: "",
  capacity: "",
  totalSessions: "",
};

export function ClassesPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassItem | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<ClassItem | null>(null);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError("");
        const items = await fetchClasses();
        if (!cancelled) setClasses(items);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load classes.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  async function load() {
    try {
      setLoading(true);
      setError("");
      const items = await fetchClasses();
      setClasses(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load classes.");
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    setForm(INITIAL_FORM);
    setFormErrors({});
    setShowCreate(true);
  }

  function openEdit(cls: ClassItem) {
    setForm({
      name: cls.name,
      subject: cls.subject ?? "",
      classType: cls.classType,
      tuitionPolicy: cls.tuitionPolicy,
      tuitionAmount: String(cls.tuitionAmount),
      capacity: cls.capacity != null ? String(cls.capacity) : "",
      totalSessions: cls.totalSessions != null ? String(cls.totalSessions) : "",
    });
    setFormErrors({});
    setEditingClass(cls);
  }

  function closeForm() {
    setShowCreate(false);
    setEditingClass(null);
  }

  function handleClassTypeChange(ct: ClassType) {
    const policies = ALLOWED_POLICIES[ct];
    setForm((prev) => ({
      ...prev,
      classType: ct,
      tuitionPolicy: policies[0],
      capacity: ct === "FIXED_PRIVATE" ? "1" : ct === "FLEXIBLE_PRIVATE" ? "" : prev.capacity,
    }));
  }

  async function handleSubmit() {
    const errors: Record<string, string> = {};
    if (!form.name.trim()) errors.name = "Name is required.";
    const amount = Number(form.tuitionAmount);
    if (!amount || amount <= 0) errors.tuitionAmount = "Enter a valid amount.";
    if (form.classType === "COURSE" && (!form.totalSessions || Number(form.totalSessions) <= 0)) {
      errors.totalSessions = "Required for a course.";
    }
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSaving(true);
    setFormErrors({});
    try {
      if (editingClass) {
        await updateClass(editingClass.id, {
          name: form.name.trim(),
          subject: form.subject.trim() || null,
          tuitionAmount: amount,
          capacity: form.capacity ? Number(form.capacity) : null,
        });
      } else {
        await createClass({
          name: form.name.trim(),
          subject: form.subject.trim() || undefined,
          classType: form.classType,
          tuitionPolicy: form.tuitionPolicy,
          tuitionAmount: amount,
          capacity: form.capacity ? Number(form.capacity) : null,
          totalSessions: form.totalSessions ? Number(form.totalSessions) : null,
        });
      }
      closeForm();
      await load();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Save failed.";
      setFormErrors({ _form: typeof msg === "string" ? msg : "Save failed." });
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish(cls: ClassItem) {
    try {
      await updateClass(cls.id, { status: "PUBLISHED" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publish failed.");
    }
  }

  async function handleUnpublish(cls: ClassItem) {
    try {
      await updateClass(cls.id, { status: "DRAFT" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unpublish failed.");
    }
  }

  async function handleArchive() {
    if (!archiveTarget) return;
    try {
      await archiveClass(archiveTarget.id);
      setArchiveTarget(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Archive failed.");
    }
  }

  const isEditing = !!editingClass;
  const dialogOpen = showCreate || isEditing;
  const allowedPolicies = ALLOWED_POLICIES[form.classType];
  const showCapacity = form.classType !== "FIXED_PRIVATE" && form.classType !== "FLEXIBLE_PRIVATE";
  const showTotalSessions = form.classType === "COURSE";

  const columns: TableColumn<ClassItem>[] = [
    { key: "name", header: "Name", strong: true },
    { key: "classType", header: "Type", render: (r) => CLASS_TYPE_LABELS[r.classType] },
    { key: "tuitionPolicy", header: "Policy", render: (r) => TUITION_POLICY_LABELS[r.tuitionPolicy] },
    { key: "tuitionAmount", header: "Rate", align: "right", render: (r) => formatVND(r.tuitionAmount) },
    {
      key: "status",
      header: "Status",
      render: (r) => {
        const cfg = STATUS_BADGE[r.status];
        return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
      },
    },
  ];

  function rowActions(cls: ClassItem) {
    const items = [
      { label: "Edit", icon: "edit" as const, onSelect: () => openEdit(cls), disabled: cls.status === "ARCHIVED" },
      ...(cls.status === "DRAFT"
        ? [{ label: "Publish", icon: "check-circle" as const, onSelect: () => handlePublish(cls) }]
        : []),
      ...(cls.status === "PUBLISHED"
        ? [{ label: "Unpublish", icon: "x-circle" as const, onSelect: () => handleUnpublish(cls) }]
        : []),
      ...(cls.status === "PUBLISHED" || cls.status === "COMPLETED"
        ? [{ divider: true }, { label: "Archive", icon: "archive" as const, tone: "danger" as const, onSelect: () => setArchiveTarget(cls) }]
        : []),
    ];
    return <Menu items={items} />;
  }

  return (
    <>
      <PageHeader
        title="Classes"
        description="Create classes and set their fee rules."
        actions={<Button icon="plus" onClick={openCreate}>New class</Button>}
      />

      {error && <Card tone="sunken" padding="sm" className="mb-4"><p style={{ color: "var(--color-danger)" }}>{error}</p></Card>}

      {loading ? (
        <Card padding="lg"><p>Loading…</p></Card>
      ) : classes.length === 0 ? (
        <EmptyState
          title="No classes yet"
          body="Create your first class to start managing tuition and schedules."
          action={<Button icon="plus" onClick={openCreate}>New class</Button>}
        />
      ) : (
        <Table columns={columns} rows={classes} rowKey="id" rowActions={rowActions} />
      )}

      <Dialog
        open={dialogOpen}
        title={isEditing ? "Edit class" : "New class"}
        size="md"
        onClose={closeForm}
        footer={
          <>
            <Button variant="secondary" onClick={closeForm}>Cancel</Button>
            <Button loading={saving} onClick={handleSubmit}>{isEditing ? "Save" : "Create"}</Button>
          </>
        }
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
          {formErrors._form && <p style={{ color: "var(--color-danger)", fontSize: "var(--text-sm)" }}>{formErrors._form}</p>}
          <TextField
            label="Class name"
            value={form.name}
            error={formErrors.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            placeholder="e.g. IELTS Speaking Group A"
          />
          <TextField
            label="Subject (optional)"
            value={form.subject}
            onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
            placeholder="e.g. IELTS, Math, Piano"
          />
          {!isEditing && (
            <Select
              label="Class type"
              value={form.classType}
              onChange={(e) => handleClassTypeChange(e.target.value as ClassType)}
              options={CLASS_TYPES.map((ct) => ({ value: ct, label: CLASS_TYPE_LABELS[ct] }))}
            />
          )}
          {!isEditing && (
            <Select
              label="Tuition policy"
              value={form.tuitionPolicy}
              onChange={(e) => setForm((p) => ({ ...p, tuitionPolicy: e.target.value as TuitionPolicy }))}
              options={allowedPolicies.map((p) => ({ value: p, label: TUITION_POLICY_LABELS[p] }))}
            />
          )}
          <TextField
            label="Tuition amount (₫)"
            type="number"
            value={form.tuitionAmount}
            error={formErrors.tuitionAmount}
            onChange={(e) => setForm((p) => ({ ...p, tuitionAmount: e.target.value }))}
            placeholder="e.g. 500000"
          />
          {showCapacity && (
            <TextField
              label="Capacity (optional)"
              type="number"
              value={form.capacity}
              onChange={(e) => setForm((p) => ({ ...p, capacity: e.target.value }))}
              placeholder="Leave empty for unlimited"
              disabled={isEditing && (editingClass?.classType === "FIXED_PRIVATE" || editingClass?.classType === "FLEXIBLE_PRIVATE")}
            />
          )}
          {showTotalSessions && !isEditing && (
            <TextField
              label="Total sessions"
              type="number"
              value={form.totalSessions}
              error={formErrors.totalSessions}
              onChange={(e) => setForm((p) => ({ ...p, totalSessions: e.target.value }))}
              placeholder="Number of sessions in the course"
            />
          )}
        </div>
      </Dialog>

      <ConfirmDialog
        open={!!archiveTarget}
        title="Archive class"
        body={`Archive "${archiveTarget?.name}"? Archived classes can no longer be edited.`}
        confirmLabel="Archive"
        tone="danger"
        onConfirm={handleArchive}
        onCancel={() => setArchiveTarget(null)}
      />
    </>
  );
}
