import { EmptyState } from "../../components/common/empty-state";
import { PageHeader } from "../../components/common/page-header";

export function StudentSchedulePage() {
  return (
    <>
      <PageHeader title="Schedule" description="Your upcoming lessons." />
      <div className="page-placeholder">
        <EmptyState
          title="Coming soon"
          body="This page is a placeholder. The feature owner implements it here."
        />
      </div>
    </>
  );
}
