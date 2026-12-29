"use client";

import Link from "next/link";
import { CheckCircle2, Clock3 } from "lucide-react";
import { StreakLogo } from "@/components/streak-logo";
import { usePlatform } from "@/components/platform-state";
import { onboardingSteps } from "@/lib/mock-data";
import { complianceTone, complianceToneLabel } from "@/lib/policy-engine";
import type { DemoCapability } from "@/lib/roles";
import { getStreakLevel, getStreakRank } from "@/lib/streak";

const conciseStepCopy: Record<string, { description: string; cta: string; href: string }> = {
  scan: {
    description: "Validate product passport",
    cta: "Open scanner",
    href: "/scanner"
  },
  "lock-fields": {
    description: "Review marketplace locks",
    cta: "Review locks",
    href: "/dashboard#compliance-card"
  },
  "batch-upload": {
    description: "Organize batch assets",
    cta: "Open shop",
    href: "/marketplace"
  },
  "post-feed": {
    description: "Publish verified post",
    cta: "Open community",
    href: "/feed"
  },
  "view-analytics": {
    description: "Track impact and rewards",
    cta: "Open rewards",
    href: "/dashboard#rewards-summary"
  }
};

export function RoleDashboards() {
  const {
    selectedRole,
    onboardingStepIds,
    completeOnboardingStep,
    streak,
    impactPoints,
    challenges,
    rewards,
    complianceScore,
    incidentTriggered,
    accountFrozen,
    accessRestored,
    canAccess,
    triggerOffBrandIncident,
    freezeAccount,
    continueRecovery,
    restoreAccess,
    trainingModules,
    openTrainingModal
  } = usePlatform();

  if (!selectedRole) {
    return null;
  }

  const complianceState = complianceTone(complianceScore);
  const unlockedBadges = rewards.filter((reward) => reward.unlocked).length;
  const completedAchievements = challenges.filter((challenge) => challenge.progress >= challenge.target).length;
  const streakLabel = `Level ${getStreakLevel(streak.days)} ${getStreakRank(streak.days)}`;
  const trainingComplete = trainingModules.every((module) => module.progress === 100);
  const canReviewCompliance = canAccess("compliance.review");
  const canFreezeAccess = canAccess("compliance.freeze");
  const canAssignTraining = canAccess("training.assign");
  const canRestoreAccess = canAccess("governance.manage");
  const showComplianceConsole = canReviewCompliance || canFreezeAccess || canAssignTraining;
  const onboardingAccess: Record<string, DemoCapability[]> = {
    scan: ["scanner.use"],
    "lock-fields": ["governance.manage", "compliance.review", "marketplace.manage"],
    "batch-upload": ["marketplace.manage", "inventory.manage"],
    "post-feed": ["social.publish"],
    "view-analytics": ["analytics.role"]
  };
  const visibleSteps = onboardingSteps.filter((step) => onboardingAccess[step.id]?.some(canAccess));
  const visibleStepsComplete = visibleSteps.every((step) => onboardingStepIds.includes(step.id));
  const nextDemoAction = !incidentTriggered
    ? { label: "Start incident", action: triggerOffBrandIncident }
    : !accountFrozen
      ? { label: "Freeze access", action: freezeAccount }
      : !trainingComplete
        ? { label: "Finish training", action: openTrainingModal }
        : !accessRestored && canRestoreAccess
          ? { label: "Restore access", action: restoreAccess }
          : accessRestored
            ? { label: "Continue recovery", action: continueRecovery }
            : null;

  return (
    <div className="grid gap-6">
      <article className={`relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br ${selectedRole.accent} p-6 text-white shadow-shell sm:p-8`}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border border-white/20 bg-white/10 blur-2xl" />
        <div className="relative z-10 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)] lg:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/80">{selectedRole.accessLevel} workspace</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{selectedRole.label}</h1>
            <p className="mt-3 max-w-3xl text-base leading-7 text-white/90">{selectedRole.dashboardPreview}</p>
            <p className="mt-4 max-w-3xl text-sm leading-6 text-white/80">{selectedRole.summary}</p>
          </div>
          <div className="rounded-[1.35rem] border border-white/20 bg-stone-950/20 p-5 backdrop-blur-sm">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/70">Role permissions</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {selectedRole.permissionsPreview.map((permission) => (
                <span key={permission} className="rounded-full border border-white/15 bg-white/10 px-3 py-2 text-xs font-medium text-white">
                  {permission}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="relative z-10 mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {selectedRole.dashboardWidgets.map((widget) => (
            <div key={widget} className="rounded-[1.1rem] border border-white/15 bg-stone-950/15 px-4 py-4 backdrop-blur-sm">
              <p className="text-[11px] font-semibold uppercase tracking-[0.17em] text-white/65">Workspace focus</p>
              <p className="mt-2 text-sm font-semibold text-white">{widget}</p>
            </div>
          ))}
        </div>
      </article>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.08fr)_minmax(22rem,0.92fr)]">
      <article id="guided-onboarding" className="cf-card px-6 py-6 sm:px-8 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-stone-500">Guided onboarding</p>
            <h2 className="cf-title-lg mt-2">5-step walkthrough</h2>
          </div>
          {visibleStepsComplete ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Complete
            </span>
          ) : null}
        </div>

        <div className="mt-6 space-y-3">
          {visibleSteps.map((step, index) => {
            const complete = onboardingStepIds.includes(step.id);
            const concise = conciseStepCopy[step.id] ?? {
              description: step.description,
              cta: step.cta,
              href: step.path
            };

            return (
              <div
                key={step.id}
                className={[
                  "flex flex-col gap-4 rounded-[1.25rem] border px-4 py-4 transition sm:flex-row sm:items-center sm:justify-between",
                  complete ? "border-emerald-200 bg-emerald-50/70" : "border-stone-200/80 bg-sand-50"
                ].join(" ")}
              >
                <div className="flex min-w-0 items-start gap-4">
                  <div
                    className={[
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                      complete ? "bg-forest-900 text-white" : "bg-white text-stone-700 shadow-[0_8px_24px_-20px_rgba(24,24,24,0.24)]"
                    ].join(" ")}
                  >
                    {complete ? <CheckCircle2 className="h-4.5 w-4.5" /> : index + 1}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-stone-950">{step.title}</p>
                    <p className="mt-1 text-sm text-stone-500">{concise.description}</p>
                  </div>
                </div>

                <Link
                  href={concise.href}
                  onClick={() => completeOnboardingStep(step.id)}
                  className="cf-button-pill cf-button-secondary shrink-0 px-3 py-2 text-forest-900"
                >
                  {concise.cta}
                </Link>
              </div>
            );
          })}
        </div>
      </article>

      <div className="grid gap-6">
        <article id="rewards-summary" className="cf-card px-6 py-6 sm:px-8 sm:py-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-stone-500">Rewards hub</p>
              <h2 className="cf-title-lg mt-2">{streakLabel}</h2>
              <p className="mt-1 text-sm text-stone-500">{streak.impactPointsToNextLevel} pts to next</p>
            </div>
            <Link href="/impact" className="cf-button-pill cf-button-secondary px-3 py-2">
              Open rewards
            </Link>
          </div>

          <div className="cf-card-stat mt-6 flex items-center gap-4 px-4 py-4">
            <StreakLogo days={streak.days} state={streak.visualState} size="md" showDayBadge />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-stone-950">{streak.days} day streak</p>
              <p className="mt-1 text-sm text-stone-500">{streakLabel}</p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <MetricCard label="Points" value={impactPoints.toLocaleString()} />
            <MetricCard label="Achievements" value={String(completedAchievements)} />
            <MetricCard label="Badges" value={String(unlockedBadges)} />
            <MetricCard label="Streak" value={`${streak.days}d`} />
          </div>
        </article>

        {showComplianceConsole ? <article id="compliance-card" className="cf-card px-6 py-6 sm:px-8 sm:py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-stone-500">Compliance</p>
              <h2 className="cf-title-lg mt-2">Brand enforcement</h2>
            </div>
            <span
              className={[
                "rounded-full px-3 py-1 text-xs font-medium",
                complianceState === "safe"
                  ? "bg-emerald-50 text-emerald-800"
                  : complianceState === "warning"
                    ? "bg-yellow-50 text-yellow-800"
                    : complianceState === "risk"
                      ? "bg-orange-50 text-orange-800"
                      : "bg-rose-50 text-rose-800"
              ].join(" ")}
            >
              {complianceToneLabel(complianceScore)}
            </span>
          </div>

          <div className="mt-6 rounded-[1.25rem] bg-stone-950 p-5 text-white">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm text-white/60">Score</p>
                <p className="mt-2 text-4xl font-semibold tracking-tight">{complianceScore}</p>
              </div>
              {nextDemoAction ? (
                <button
                  type="button"
                  onClick={nextDemoAction.action}
                  className="cf-button-pill bg-white text-stone-950 hover:bg-sand-100"
                >
                  {nextDemoAction.label}
                </button>
              ) : (
                <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white">
                  Awaiting Master approval
                </span>
              )}
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <StatusCard label="Incident" value={incidentTriggered ? "Live" : "Ready"} dark />
              <StatusCard label="Access" value={accountFrozen ? "Read-only" : accessRestored ? "Restored" : "Active"} dark />
              <StatusCard label="Training" value={trainingComplete ? "Done" : "Pending"} dark />
              <StatusCard label="Recovery" value={accessRestored ? "Unlocked" : "Locked"} dark />
            </div>
          </div>

          {accountFrozen && trainingComplete && !canRestoreAccess ? (
            <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Training is complete. A Master Brand Admin must restore this account.
            </p>
          ) : null}

          <div className="mt-4 grid gap-2">
            {[
              "Off-brand post triggers review",
              "Access freezes until training completes",
              "Recovery unlocks trust flow"
            ].map((item) => (
              <div key={item} className="flex items-center gap-3 rounded-[1.1rem] bg-sand-50 px-4 py-3 text-sm text-stone-600">
                <Clock3 className="h-4 w-4 text-forest-700" />
                {item}
              </div>
            ))}
          </div>
        </article> : (
          <article className="cf-card border border-stone-200 bg-stone-50 px-6 py-6 sm:px-8 sm:py-8">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-stone-500">Restricted workspace</p>
            <h2 className="cf-title-lg mt-3">Compliance and account recovery</h2>
            <p className="cf-body mt-3">
              Incident reviews, account freezes, and recovery approvals are reserved for Compliance Admins and Master Brand Admins.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {["Incident review", "Freeze access", "Assign recovery training"].map((permission) => (
                <span key={permission} className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-500">
                  <span aria-hidden="true">🔒</span>{permission}
                </span>
              ))}
            </div>
          </article>
        )}
      </div>
      </section>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.1rem] border border-stone-200/80 bg-white px-4 py-4 shadow-[0_10px_28px_-26px_rgba(24,24,24,0.26)]">
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-stone-950">{value}</p>
    </div>
  );
}

function StatusCard({ label, value, dark = false }: { label: string; value: string; dark?: boolean }) {
  return (
    <div className={dark ? "rounded-[1.1rem] bg-white/10 px-4 py-4" : "rounded-[1.1rem] bg-white px-4 py-4 shadow-sm"}>
      <p className={dark ? "text-sm text-white/58" : "text-sm text-stone-500"}>{label}</p>
      <p className={dark ? "mt-2 text-lg font-semibold text-white" : "mt-2 text-lg font-semibold text-stone-950"}>{value}</p>
    </div>
  );
}
