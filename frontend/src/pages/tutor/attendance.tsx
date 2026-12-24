import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../../auth/auth-context";
import { attendanceFor, type AttendanceService } from "../../features/attendance/service";
import { LessonDetail } from "../../features/attendance/lesson-detail";
import { type Lesson } from "../../features/attendance/rules";
import { AttendanceMatrix } from "../../features/attendance/attendance-matrix";
import { PageHeader } from "../../components/common/page-header";
import { EmptyState } from "../../components/common/empty-state";
import { Button, Banner } from "../../components/ui";
import { toISO, parseISO } from "../../lib/date";
import "../../features/attendance/attendance.css";

export function AttendancePage() {
  const { profile } = useAuth();
  return profile && <Attendance key={profile.id} service={attendanceFor(profile.id)} />;
}

export function Attendance({ service }: { service: AttendanceService }) {
  const [restore, setRestore] = useState<{ lessonId: string; studentId?: string }>();
  const [params, set] = useSearchParams();
  const [now, clock] = useState(() => new Date());
  const [lessons, load] = useState<Lesson[]>();
  const [error, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    service.list().then(
      (data) => {
        if (active) load(data);
      },
      () => {
        if (active) fail(true);
      },
    );
    const timer = setInterval(() => clock(new Date()), 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [service, attempt]);
  if (error)
    return (
      <Banner
        tone="danger"
        action={
          <Button
            onClick={() => {
              fail(false);
              retry(attempt + 1);
            }}
          >
            Retry
          </Button>
        }
      >
        Could not load lessons.
      </Banner>
    );
  if (!lessons) return <p role="status">Loading attendance…</p>;
  const today = toISO(now);
  const requested = params.get("date");
  const date = requested && toISO(parseISO(requested)) === requested ? requested : today;
  const selected = params.get("lessonId");
  const studentId = params.get("studentId") || undefined;
  const lesson = lessons.find((l) => l.id === selected);
  const view = params.get("view") === "month" ? "month" : "week";
  const classId =
    service.classes.find((c) => c.id === params.get("classId"))?.id ?? service.classes[0]?.id ?? "";
  function change(values: Record<string, string>) {
    const copy = new URLSearchParams(params);
    for (const [key, value] of Object.entries(values)) {
      if (value) copy.set(key, value);
      else copy.delete(key);
    }
    if (values.lessonId) setRestore({ lessonId: values.lessonId, studentId: values.studentId });
    else if (values.lessonId === undefined) setRestore(undefined);
    set(copy, { replace: !values.lessonId });
  }
  const back = () =>
    change({
      lessonId: "",
      studentId: "",
      date: requested || lesson?.date || today,
      classId: lesson?.classId || classId,
    });
  if (selected)
    return lesson ? (
      <LessonDetail
        key={lesson.id}
        lesson={lesson}
        studentId={studentId}
        now={now}
        service={service}
        back={back}
        onSaved={load}
      />
    ) : (
      <EmptyState
        title="Lesson unavailable"
        action={<Button onClick={back}>Back to attendance</Button>}
      />
    );
  return (
    <section className="attendance">
      <PageHeader title="Attendance" />
      <AttendanceMatrix
        classes={service.classes}
        lessons={lessons}
        now={now}
        today={today}
        date={date}
        classId={classId}
        view={view}
        change={change}
        restore={restore}
      />
    </section>
  );
}
