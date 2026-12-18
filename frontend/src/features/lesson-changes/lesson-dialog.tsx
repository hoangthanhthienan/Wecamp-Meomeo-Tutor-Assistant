import { useRef, useState } from "react";
import {
  Banner,
  Button,
  DatePicker,
  Dialog,
  RadioGroup,
  Select,
  TextField,
  TimePicker,
} from "../../components/ui";
import { editable, eligible, localDay, plan, when } from "./rules";
import type { Change, Lesson, LessonService, Result } from "./types";

type Props = {
  lesson: Lesson;
  lessons: Lesson[];
  service: LessonService;
  onClose: () => void;
  onSaved: (result: Result) => void;
};

export function LessonDialog({ lesson, lessons, service, onClose, onSaved }: Props) {
  const [draft, setDraft] = useState<Change>();
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const saving = useRef(false);
  const absences = eligible(lesson, lessons);
  function begin(action: Change["action"]) {
    setDraft({
      id: lesson.id,
      action,
      following: false,
      date: action === "Make-up" ? "" : lesson.date,
      start: lesson.start,
      end: lesson.end,
      absence: "",
      billing: "",
      reason: "",
    });
  }
  const context = lesson.title + " · " + when(lesson);
  if (!draft)
    return (
      <Dialog
        open
        className="lc-dialog"
        title={lesson.title}
        description={when(lesson)}
        onClose={onClose}
      >
        <strong>
          {lesson.status} · {lesson.participants.map((p) => p.name).join(", ")}
        </strong>
        {lesson.history.length > 0 && (
          <section className="lc-box">
            <strong>Lesson history</strong>
            {lesson.history.map((h, i) => (
              <div key={i}>{h.text}</div>
            ))}
          </section>
        )}
        {editable(lesson) && (
          <div className="lc-row">
            <Button onClick={() => begin("Reschedule")}>Reschedule lesson</Button>
            <Button variant="danger" onClick={() => begin("Cancel")}>
              Cancel lesson
            </Button>
          </div>
        )}
        {lesson.status === "Completed" &&
          (absences.length ? (
            <Button onClick={() => begin("Make-up")}>Schedule make-up</Button>
          ) : (
            <Banner title="No eligible absences">
              Only absent students without an active make-up are eligible in this preview.
            </Banner>
          ))}
      </Dialog>
    );
  const { action } = draft;
  const cancel = action === "Cancel";
  const makeup = action === "Make-up";
  const { targets, excluded, people, errors, issues, unchanged, valid, proposals } = plan(
    lessons,
    draft,
  );
  function update(patch: Partial<Change>) {
    setDraft((current) => current && { ...current, ...patch });
    setFailure("");
  }
  async function save() {
    if (!draft || !valid || saving.current) return;
    saving.current = true;
    setBusy(true);
    setFailure("");
    try {
      onSaved(await service.apply(draft));
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Could not save. Try again.");
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  const title = makeup ? "Schedule make-up" : action + " lesson";
  return (
    <Dialog
      key={review ? "review" : "edit"}
      open
      className="lc-dialog"
      title={review ? "Review changes" : title}
      description={context.replaceAll("-", "\u2011").replace("–", "\u2060–\u2060")}
      onClose={busy ? undefined : onClose}
      footer={
        <>
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              setFailure("");
              if (review) setReview(false);
              else setDraft(undefined);
            }}
          >
            Back
          </Button>
          {review ? (
            <Button
              loading={busy}
              variant={cancel ? "danger-solid" : "primary"}
              disabled={!valid}
              onClick={save}
            >
              {busy
                ? "Saving…"
                : cancel
                  ? "Confirm cancellation"
                  : makeup
                    ? "Confirm make-up"
                    : "Confirm reschedule"}
            </Button>
          ) : (
            <Button disabled={!valid} onClick={() => setReview(true)}>
              Review changes
            </Button>
          )}
        </>
      }
    >
      {!review && (
        <>
          {!makeup && lesson.series && (
            <RadioGroup
              legend="Apply to"
              value={draft.following ? "series" : "one"}
              options={[
                { label: "This lesson only", value: "one" },
                { label: "This and following lessons", value: "series" },
              ]}
              onChange={(v) => update({ following: v === "series" })}
            />
          )}
          {makeup && (
            <Select
              label="Student absence"
              value={draft.absence}
              onChange={(e) => update({ absence: e.target.value })}
              options={[
                { value: "", label: "Select an absence" },
                ...absences.map((p) => ({ value: p.id, label: p.name + " · Absent · " + lesson.date })),
              ]}
              hint={errors.absence}
            />
          )}
          {cancel ? (
            <TextField
              label="Cancellation reason (optional)"
              value={draft.reason}
              onChange={(e) => update({ reason: e.target.value })}
            />
          ) : (
            <>
              <div
                onKeyDown={(e) => {
                  if (e.key === "Escape" && e.currentTarget.querySelector('[aria-expanded="true"]')) {
                    e.stopPropagation();
                    e.currentTarget.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus();
                  }
                }}
              >
                <DatePicker
                  label="New date"
                  min={localDay()}
                  value={draft.date}
                  onChange={(date) => {
                    update({ date });
                    document.getElementById("lesson-change-date")?.focus();
                  }}
                  id="lesson-change-date"
                  error={draft.date ? errors.date : undefined}
                  hint={
                    unchanged
                      ? "Change the date or time to continue."
                      : !draft.date
                        ? errors.date
                        : undefined
                  }
                />
              </div>
              <div className="lc-times" aria-live="polite">
                <TimePicker
                  label="Start time"
                  value={draft.start}
                  error={errors.start}
                  onChange={(start) => update({ start })}
                />
                <TimePicker
                  label="End time"
                  value={draft.end}
                  error={errors.end}
                  onChange={(end) => update({ end })}
                />
              </div>
            </>
          )}
          {makeup && (
            <RadioGroup
              required
              legend="Make-up billing (required)"
              options={[
                { label: "Included", value: "Included", hint: "No additional prepaid session." },
                { label: "Charged separately", value: "Charged separately" },
              ]}
              value={draft.billing}
              onChange={(billing) => update({ billing: billing as Change["billing"] })}
            />
          )}
        </>
      )}
      {errors.scope && <Banner tone="danger">{errors.scope}</Banner>}
      {issues.length > 0 && (
        <Banner tone="danger" title="Choose another date or time">
          {issues.map((m, i) => (
            <div key={i}>{m}</div>
          ))}
        </Banner>
      )}
      {excluded.length > 0 && (
        <div className="lc-box">
          <strong>Excluded from series change</strong>
          {excluded.map((l) => (
            <div key={l.id}>
              {when(l)} ·{" "}
              {l.exception
                ? "Individual exception"
                : l.status === "Scheduled"
                  ? "Past lesson"
                  : l.status}
            </div>
          ))}
        </div>
      )}
      {(review || draft.following || cancel) && (
        <section className="lc-box">
          <strong>
            {makeup ? "Make-up" : action} · {targets.length}{" "}
            {targets.length === 1 ? "lesson" : "lessons"}
          </strong>
          {targets.map((l, i) => (
            <div key={l.id}>
              {!makeup && <div>{when(l)}</div>}
              {!cancel && proposals[i] && (
                <strong>
                  {makeup ? "" : "→ "}
                  {when(proposals[i])}
                </strong>
              )}
            </div>
          ))}
          <div>Students: {people.map((p) => p.name).join(", ")}</div>
          {cancel && (
            <div>Lessons stay visible as canceled. No new tuition charge or prepaid deduction.</div>
          )}
          {cancel && draft.reason.trim() && review && <div>Reason: {draft.reason}</div>}
          {makeup && (
            <div>
              {draft.billing}
              {draft.billing === "Included" ? " · No extra prepaid deduction." : ""}
            </div>
          )}
        </section>
      )}
      {failure && <Banner tone="danger">{failure}</Banner>}
    </Dialog>
  );
}
