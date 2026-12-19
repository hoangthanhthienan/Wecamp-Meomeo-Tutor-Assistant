import { useState } from "react";
import {
  Avatar, Badge, Banner, Button, Card, Checkbox, DatePicker, Dialog, FieldRow, Icon, RadioGroup, Select,
  StatusBadge, Table, TextField, TimePicker,
} from "../../components/ui";
import { addDays, formatDMY, parseISO, toISO } from "../../lib/date";
import { formatVND } from "../../lib/format";
import {
  availableMakeupStudents, buildPreview, CLASSES, conflictsFor, DAYS, initialDraft,
  type Draft, type Lesson, type Mode,
} from "./schedule-model";

type Props = {
  mode: Mode;
  date: string;
  time?: string;
  original?: Lesson;
  lessons: Lesson[];
  onClose: () => void;
  onSave: (lessons: Lesson[], mode: Mode) => void;
};
const TITLES: Record<Mode, string> = {
  create: "Schedule lessons", reschedule: "Reschedule lesson", makeup: "Schedule make-up lesson",
};
export function ScheduleEditor({ mode, date, time, original, lessons, onClose, onSave }: Props) {
  const [draft, setDraft] = useState<Draft>(() => {
    const initial = initialDraft(date, original);
    if (mode === "makeup" && original) {
      initial.date = toISO(addDays(parseISO(original.date), 1));
      initial.students = availableMakeupStudents(original, lessons).slice(0, 1);
    }
    if (time) { initial.start = time; initial.end = `${String(Number(time.slice(0, 2)) + 1).padStart(2, "0")}:00`; }
    return initial;
  });
  const [reviewing, setReviewing] = useState(false);
  const preview = buildPreview(draft, mode, lessons, original);
  const conflicts = conflictsFor(preview.lessons, lessons);
  const eligibleStudents = original ? availableMakeupStudents(original, lessons) : [];
  const conflictIds = new Set(conflicts.map(({ lesson }) => lesson.id));
  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setReviewing(false);
  };
  return <Dialog open size="lg" title={TITLES[mode]}
    description={reviewing ? "Review all affected lessons before confirming." : "Choose a time, then preview lessons and check conflicts."}
    onClose={onClose}
    footer={<>
      <Button variant="secondary" onClick={reviewing ? () => setReviewing(false) : onClose}>{reviewing ? "Back to edit" : "Discard"}</Button>
      {reviewing
        ? <Button disabled={Boolean(preview.error) || conflicts.length > 0 || !preview.lessons.length}
            onClick={() => onSave(preview.lessons, mode)}>Confirm {preview.lessons.length} lesson(s)</Button>
        : <Button onClick={() => setReviewing(true)}>Preview & check conflicts</Button>}
    </>}>
    {!reviewing ? <>
      {mode === "create" ? <Select label="Class" value={draft.classId}
        onChange={(event) => update("classId", event.target.value)}
        options={CLASSES.map((item) => ({ value: item.id, label: item.name }))} />
        : <Card padding="md" className="pw-radios">
          <div className="pw-stat__top">
            <div className="pw-table__session"><Icon name="book" /><h3 className="heading">{CLASSES.find((item) => item.id === draft.classId)?.name}</h3></div>
            <Badge>Original lesson</Badge>
          </div>
          <div className="pw-table__session">
            <Badge icon="calendar">{original && formatDMY(parseISO(original.date))}</Badge>
            <Badge icon="clock">{original?.start}–{original?.end}</Badge>
          </div>
        </Card>}
      {mode === "reschedule" && original?.seriesId && <RadioGroup legend="Apply changes to" value={draft.scope}
        onChange={(value) => update("scope", value)} options={[
          { value: "one", label: "This lesson only" },
          { value: "future", label: "This and following lessons", hint: "Shift upcoming lessons in this series by the same number of days. Completed and cancelled lessons stay unchanged." },
        ]} />}
      {mode === "makeup" && <>
        <Card padding="md" className="pw-radios">
          <div className="pw-stat__top">
            <div className="pw-table__session"><Icon name="users" /><h3 className="heading">Make-up students</h3></div>
            <Badge icon="check">{draft.students.length} selected</Badge>
          </div>
          <div className="pw-stat__top">
            <p className="pw-label">Choose students with a recorded absence</p>
            {eligibleStudents.length > 1 && <Button variant="ghost" size="sm" onClick={() => update("students",
              draft.students.length === eligibleStudents.length ? [] : [...eligibleStudents])}>
              {draft.students.length === eligibleStudents.length ? "Clear selection" : "Select all students"}
            </Button>}
          </div>
          <fieldset className="pw-fieldset">
            <legend className="pw-visually-hidden">Students with recorded absences</legend>
            <div className="pw-radios">
              {eligibleStudents.map((student) => <Card key={student} padding="sm"
                tone={draft.students.includes(student) ? "sunken" : "default"} className="pw-stat__top">
                <div className="pw-table__session"><Avatar name={student} size="sm" /><strong>{student}</strong></div>
                <div className="pw-table__session">
                  <StatusBadge status="absent" />
                  <Checkbox label={draft.students.includes(student) ? "Selected" : "Select"} aria-label={student}
                    checked={draft.students.includes(student)} onChange={(event) => update("students", event.target.checked
                      ? [...draft.students, student] : draft.students.filter((name) => name !== student))} />
                </div>
              </Card>)}
              {!eligibleStudents.length && <p>All recorded absences already have a make-up lesson.</p>}
            </div>
          </fieldset>
          <div className="pw-table__session"><Icon name="repeat" size={16} /><p className="page-header__desc">Selected students share one make-up lesson. Original attendance stays unchanged.</p></div>
        </Card>
      </>}
      <DatePicker label={mode === "create" ? "Start date" : "New date"} value={draft.date} min={mode === "makeup" && original ? toISO(addDays(parseISO(original.date), 1)) : undefined} onChange={(value) => update("date", value)} />
      <FieldRow>
      <TimePicker label="Start time" value={draft.start} onChange={(value) => update("start", value)} />
      <TimePicker label="End time" value={draft.end} onChange={(value) => update("end", value)} />
      </FieldRow>
      {mode === "create" && <>
        <Checkbox label="Repeat weekly" checked={draft.repeat} onChange={(event) => update("repeat", event.target.checked)} />
        {draft.repeat && <>
          <fieldset className="pw-fieldset"><legend className="pw-visually-hidden">Repeat on</legend>
            <div className="pw-radios">
            <span className="pw-label" aria-hidden="true">Repeat on</span>
            <div className="pw-radios pw-radios--inline">{DAYS.map((day, index) => <Checkbox key={day} label={day}
              checked={draft.weekdays.includes(index)} onChange={(event) => update("weekdays", event.target.checked
                ? [...draft.weekdays, index] : draft.weekdays.filter((value) => value !== index))} />)}</div>
            </div>
          </fieldset>
          <FieldRow className="pw-field-row--compact-end">
          <RadioGroup legend="Series ends" value={draft.ending} onChange={(value) => update("ending", value)}
            options={[{ value: "count", label: "After a number of lessons" }, { value: "date", label: "On a date" }]} />
          {draft.ending === "count" ? <TextField label="Number of lessons" type="number" min={1} max={104} value={draft.count}
            onChange={(event) => update("count", Number(event.target.value))} />
            : <DatePicker label="End date" min={draft.date} value={draft.until} onChange={(value) => update("until", value)} />}
          </FieldRow>
        </>}
      </>}
      {mode === "makeup" && <>
        <RadioGroup legend="Make-up fee" value={draft.fee} onChange={(value) => update("fee", value as Draft["fee"])} options={[
          { value: "included", label: "Included in existing fee", hint: "No additional charge or prepaid session deduction." },
          { value: "additional", label: "Charge separately" },
        ]} />
        {draft.fee === "additional" && <TextField label="Additional fee per student (VND)" type="number" min={1} value={draft.amount}
          onChange={(event) => update("amount", event.target.value)} />}
      </>}
      {mode !== "create" && <TextField label="Reason / note (optional)" multiline value={draft.reason}
        onChange={(event) => update("reason", event.target.value)} />}
    </> : <>
      {preview.error ? <Banner tone="danger" title="Check lesson details">{preview.error}</Banner> : <>
        <Banner tone={conflicts.length ? "warning" : "success"} title={conflicts.length ? "Schedule conflicts found" : "No schedule conflicts"}>
          {conflicts.length ? "Choose another date or time before confirming. No changes have been applied." : `${preview.lessons.length} lesson(s) ready to confirm.`}
        </Banner>
        {conflicts.map(({ lesson, other }) => <Banner tone="warning" key={`${lesson.id}-${other.id}`}>
          {formatDMY(parseISO(lesson.date))} {lesson.start}–{lesson.end} overlaps {other.student}, {other.start}–{other.end}.
        </Banner>)}
        <Table caption="Lesson preview" rowKey="id" rows={preview.lessons} columns={[
          { key: "date", header: "Date", render: (lesson) => formatDMY(parseISO(lesson.date)) },
          { key: "time", header: "Time", render: (lesson) => `${lesson.start}–${lesson.end}` },
          { key: "student", header: "Class / student", strong: true },
          { key: "check", header: "Availability", render: (lesson) => <StatusBadge status={conflictIds.has(lesson.id) ? "declined" : "approved"} /> },
        ]} />
        {mode === "makeup" && <Card padding="sm" tone="sunken" className="pw-radios">
          <p><strong>Selected students</strong></p>
          <ul>{draft.students.map((student) => <li key={student}>{student}</li>)}</ul>
          <p><strong>Fee confirmation</strong></p>
          <p>{draft.fee === "included"
            ? "Included in the existing fee for each selected student. No additional prepaid session is consumed."
            : `${formatVND(Number(draft.amount))} per student × ${draft.students.length} students. Total: ${formatVND(Number(draft.amount) * draft.students.length)}.`}</p>
        </Card>}
        {draft.reason && <p>Note: {draft.reason}</p>}
      </>}
    </>}
  </Dialog>;
}
