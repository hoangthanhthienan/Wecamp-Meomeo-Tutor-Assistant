import { EmptyState } from "../../components/common/empty-state";
import { PageHeader } from "../../components/common/page-header";

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Account and workspace settings." />
      <div className="page-placeholder">
        <EmptyState
          title="Coming soon"
          body="This page is a placeholder. The feature owner implements it here."
        />
      </div>
    </>
  );
}
