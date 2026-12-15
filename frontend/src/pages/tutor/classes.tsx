import { EmptyState } from "../../components/common/empty-state";
import { PageHeader } from "../../components/common/page-header";

export function ClassesPage() {
  return (
    <>
      <PageHeader title="Classes" description="Create classes and set their fee rules." />
      <div className="page-placeholder">
        <EmptyState
          title="Coming soon"
          body="This page is a placeholder. The feature owner implements it here."
        />
      </div>
    </>
  );
}
