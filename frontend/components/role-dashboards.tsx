"use client";

import Link from "next/link";
import { CheckCircle2, Clock3 } from "lucide-react";
import { StreakLogo } from "@/components/streak-logo";
import { usePlatform } from "@/components/platform-state";
import { onboardingSteps } from "@/lib/mock-data";
import { complianceTone, complianceToneLabel } from "@/lib/policy-engine";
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
    onboardingComplete,
    streak,
    impactPoints,
    challenges,
    rewards,
    complianceScore,
    incidentTriggered,
    accountFrozen,
    accessRestored,
    triggerOffBrandIncident,
    freezeAccount,
    continueRecovery,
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
  const nextDemoAction = !incidentTriggered
    ? { label: "Start incident", action: triggerOffBrandIncident }
    : !accountFrozen
      ? { label: "Freeze access", action: freezeAccount }
      : !accessRestored
        ? { label: "Finish training", action: openTrainingModal }
        : { label: "Restore trust", action: continueRecovery };

  return (
    <section className="grid gap-6 xl:grid-cols-[minmax(0,1.08fr)_minmax(22rem,0.92fr)]">
      <article id="guided-onboarding" className="rounded-[1.7rem] border border-stone-200/80 bg-white px-6 py-6 shadow-[0_18px_46px_-34px_rgba(24,24,24,0.2)] sm:px-8 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-stone-500">Guided onboarding</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-stone-950">5-step walkthrough</h2>
          </div>
          {onboardingComplete ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Complete
            </span>
          ) : null}
        </div>

        <div className="mt-6 space-y-3">
          {onboardingSteps.map((step, index) => {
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
                  "flex flex-col gap-4 rounded-[1.4rem] border px-4 py-4 transition sm:flex-row sm:items-center sm:justify-between",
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
                  className="inline-flex shrink-0 items-center rounded-full border border-stone-200 bg-white px-3 py-2 text-sm font-medium text-forest-900 transition hover:border-forest-900/15 hover:bg-forest-50"
                >
                  {concise.cta}
                </Link>
              </div>
            );
          })}
        </div>
      </article>

      <div className="grid gap-6">
        <article id="rewards-summary" className="rounded-[1.7rem] border border-stone-200/80 bg-white px-6 py-6 shadow-[0_18px_46px_-34px_rgba(24,24,24,0.2)] sm:px-8 sm:py-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-stone-500">Rewards hub</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-stone-950">{streakLabel}</h2>
              <p className="mt-1 text-sm text-stone-500">{streak.impactPointsToNextLevel} pts to next</p>
            </div>
            <Link href="/impact" className="rounded-full border border-stone-200 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-sand-50">
              Open rewards
            </Link>
          </div>

          <div className="mt-6 flex items-center gap-4 rounded-[1.4rem] bg-sand-50 px-4 py-4">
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

        <article id="compliance-card" className="rounded-[1.7rem] border border-stone-200/80 bg-white px-6 py-6 shadow-[0_18px_46px_-34px_rgba(24,24,24,0.2)] sm:px-8 sm:py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-stone-500">Compliance</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-stone-950">Brand enforcement</h2>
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

          <div className="mt-6 rounded-[1.5rem] bg-stone-950 p-5 text-white">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm text-white/60">Score</p>
                <p className="mt-2 text-4xl font-semibold tracking-tight">{complianceScore}</p>
              </div>
              <button
                type="button"
                onClick={nextDemoAction.action}
                className="rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-stone-950 transition hover:bg-sand-100"
              >
                {nextDemoAction.label}
              </button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <StatusCard label="Incident" value={incidentTriggered ? "Live" : "Ready"} dark />
              <StatusCard label="Access" value={accountFrozen ? "Read-only" : accessRestored ? "Restored" : "Active"} dark />
              <StatusCard label="Training" value={trainingComplete ? "Done" : "Pending"} dark />
              <StatusCard label="Recovery" value={accessRestored ? "Unlocked" : "Locked"} dark />
            </div>
          </div>

          <div className="mt-4 grid gap-2">
            {[
              "Off-brand post triggers review",
              "Access freezes until training completes",
              "Recovery unlocks trust flow"
            ].map((item) => (
              <div key={item} className="flex items-center gap-3 rounded-[1.15rem] bg-sand-50 px-4 py-3 text-sm text-stone-600">
                <Clock3 className="h-4 w-4 text-forest-700" />
                {item}
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.2rem] border border-stone-200/80 bg-white px-4 py-4 shadow-[0_10px_28px_-26px_rgba(24,24,24,0.26)]">
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-stone-950">{value}</p>
    </div>
  );
}

function StatusCard({ label, value, dark = false }: { label: string; value: string; dark?: boolean }) {
  return (
    <div className={dark ? "rounded-[1.2rem] bg-white/10 px-4 py-4" : "rounded-[1.2rem] bg-white px-4 py-4 shadow-sm"}>
      <p className={dark ? "text-sm text-white/58" : "text-sm text-stone-500"}>{label}</p>
      <p className={dark ? "mt-2 text-lg font-semibold text-white" : "mt-2 text-lg font-semibold text-stone-950"}>{value}</p>
    </div>
  );
}
