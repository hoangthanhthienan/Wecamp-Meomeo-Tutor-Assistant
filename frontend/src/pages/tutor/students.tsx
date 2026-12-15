import { EmptyState } from "../../components/common/empty-state";
import { PageHeader } from "../../components/common/page-header";

export function StudentsPage() {
  return (
    <>
      <PageHeader title="Students" description="Student and parent profiles." />
      <div className="page-placeholder">
        <EmptyState
          title="Coming soon"
          body="This page is a placeholder. The feature owner implements it here."
        />
      </div>
    </>
  );
}
