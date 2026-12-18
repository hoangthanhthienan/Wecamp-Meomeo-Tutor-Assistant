import { useState } from "react";
import { PageHeader } from "../../components/common/page-header";
import { Banner, Badge, Button, Select, SessionBlock, StatusBadge } from "../../components/ui";
import { fixtures } from "./fixtures";
import { mockService } from "./mock-service";
import { LessonDialog } from "./lesson-dialog";
import { calendar, when } from "./rules";
import type { Lesson, Result } from "./types";
import "./preview.css";

export default function LessonPreview() {
  const [lessons, setLessons] = useState(fixtures);
  const [service] = useState(() => mockService(lessons));
  const [selected, setSelected] = useState<Lesson>();
  const [student, setStudent] = useState("");
  const [result, setResult] = useState<Result>();
  const [fail, setFail] = useState(false);
  const roster = new Map(
    lessons.flatMap((l) =>
      l.participants.filter((p) => p.linked).map((p) => [p.student, p.name] as const),
    ),
  );
  function close() {
    setSelected(undefined);
  }
  return (
    <section className="lc-preview">
      <PageHeader
        title="Lesson changes"
        description="Playground · Mock data only. Refresh to reset. No messages or charges are sent."
      />
      <div className="lc-row">
        <Select
          label="Calendar view"
          value={student}
          onChange={(e) => {
            setStudent(e.target.value);
            setResult(undefined);
          }}
          options={[
            { value: "", label: "Tutor" },
            ...Array.from(roster, ([value, label]) => ({ value, label: "Student · " + label })),
          ]}
        />
        {!student && (
          <Button
            variant="secondary"
            disabled={fail}
            onClick={() => {
              service.failNext();
              setFail(true);
              setResult(undefined);
            }}
          >
            {fail ? "Next save will fail" : "Simulate next save failure"}
          </Button>
        )}
      </div>
      {result && (
        <Banner tone="success" title={result.message} onDismiss={() => setResult(undefined)}>
          Expected recipients (one update each):{" "}
          {result.recipients.map((id) => roster.get(id)).join(", ") || "None"}
        </Banner>
      )}
      <strong>{student ? "Your lessons" : "Select a lesson to manage it"}</strong>
      <div className="lc-list">
        {calendar(lessons, student).map((l) => {
          const makeup = !!l.originalLessonId;
          const status = l.status === "Canceled" ? "cancelled" : makeup ? "makeup" : "scheduled";
          const label = l.title + " · " + when(l) + " · " + l.status;
          return (
            <article key={l.id} className="lc-box">
              {l.status === "Completed" ? (
                <Badge tone="success" icon="check">
                  Completed
                </Badge>
              ) : (
                <StatusBadge status={l.status === "Canceled" ? "cancelled" : "scheduled"} />
              )}
              {student ? (
                <>
                  <strong>{l.title}</strong>
                  <div>{when(l)}</div>
                  {makeup && (
                    <div>For absence on {lessons.find((x) => x.id === l.originalLessonId)?.date}</div>
                  )}
                  {l.history
                    .filter((h) => h.kind === "Reschedule")
                    .map((h, i) => (
                      <div key={i}>{h.text}</div>
                    ))}
                </>
              ) : (
                <SessionBlock
                  aria-label={label}
                  student={l.title}
                  time={when(l)}
                  subject={l.participants.map((p) => p.name).join(", ")}
                  status={status}
                  note={l.exception ? "Individual exception" : l.series ? "Weekly" : undefined}
                  onClick={() => {
                    setResult(undefined);
                    setSelected(l);
                  }}
                />
              )}
            </article>
          );
        })}
      </div>
      {selected && (
        <LessonDialog
          lesson={selected}
          lessons={lessons}
          onClose={close}
          service={{
            async apply(change) {
              setFail(false);
              return service.apply(change);
            },
          }}
          onSaved={(r) => {
            setLessons(r.lessons);
            setResult(r);
            close();
          }}
        />
      )}
    </section>
  );
}
