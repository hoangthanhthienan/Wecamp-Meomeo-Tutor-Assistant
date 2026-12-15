import { EmptyState } from "../../components/common/empty-state";
import { PageHeader } from "../../components/common/page-header";

export function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="Today's sessions, unpaid tuition and key figures." />
      <div className="page-placeholder">
        <EmptyState
          title="Coming soon"
          body="This page is a placeholder. The feature owner implements it here."
        />
      </div>
    </>
  );
}
