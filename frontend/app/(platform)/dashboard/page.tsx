"use client";

import ComplianceTrainingModal from "@/components/compliance-training-modal";
import { RoleDashboards } from "@/components/role-dashboards";

export default function DashboardPage() {
  return (
    <div className="grid gap-4">
      <RoleDashboards />
      <ComplianceTrainingModal />
    </div>
  );
}
