"use client";

import ComplianceTrainingModal from "@/components/compliance-training-modal";
import { usePlatform } from "@/components/platform-state";
import { RoleDashboards } from "@/components/role-dashboards";

export default function DashboardPage() {
  const { canAccess } = usePlatform();

  return (
    <div className="grid gap-4">
      <RoleDashboards />
      {canAccess("training.assign") ? <ComplianceTrainingModal /> : null}
    </div>
  );
}
