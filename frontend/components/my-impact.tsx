"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Award, ChevronDown, Sparkles, Trophy } from "lucide-react";
import { usePlatform } from "@/components/platform-state";
import type { ImpactChallenge } from "@/lib/mock-data";
import { LogoGlowCounter, StreakLogo } from "@/components/streak-logo";

const challengeTrophyImages: Record<ImpactChallenge["category"], string> = {
  Profile: "/images/trophies/profile.png",
  Social: "/images/trophies/community.png",
  Marketplace: "/images/trophies/marketplace.png",
  Scanner: "/images/trophies/scanner.png",
  Training: "/images/trophies/settings.png"
};

const badgeTrophyImages: Record<string, string> = {
  "badge-started": "/images/trophies/home.png",
  "badge-profile": "/images/trophies/profile.png",
  "badge-momentum": "/images/trophies/community.png",
  "badge-recovery": "/images/trophies/settings.png",
  "badge-digital-twin": "/images/trophies/scanner.png",
  "badge-story": "/images/trophies/community.png",
  "badge-marketplace": "/images/trophies/marketplace.png",
  "badge-reuse": "/images/trophies/sustainability.png",
  "badge-repair": "/images/trophies/style.png"
};

const challengeActions: Record<string, { href: string; label: string }> = {
  "challenge-profile": { href: "/profile", label: "Open profile" },
  "challenge-post": { href: "/dashboard#guided-onboarding", label: "Open walkthrough" },
  "challenge-followers": { href: "/profiles", label: "Find people" },
  "challenge-product": { href: "/marketplace#create-verified-listing", label: "Create listing" },
  "challenge-purchase": { href: "/marketplace#marketplace-listings", label: "Browse listings" },
  "challenge-repair": { href: "/scanner#passport-guidance", label: "Open product passport" },
  "challenge-reuse": { href: "/marketplace#create-verified-listing", label: "Relist an item" },
  "challenge-scan": { href: "/scanner", label: "Open scanner" },
  "challenge-training": { href: "/dashboard#guided-onboarding", label: "Open training" }
};

export default function MyImpact() {
  const { selectedRole, impactMetrics, impactPoints, leaderboard, challenges, rewards, streak } = usePlatform();
  const [progressLadderOpen, setProgressLadderOpen] = useState(false);
  const [badgeGalleryOpen, setBadgeGalleryOpen] = useState(false);
  const unlockedRewards = rewards.filter((reward) => reward.unlocked).length;
  const activeChallenges = challenges.filter((challenge) => challenge.progress < challenge.target);

  return (
    <section className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(22rem,0.9fr)]" aria-label="Rewards and impact">
        <section className="grid gap-4">
          <div className="theme-shell min-h-[22rem] rounded-[2.5rem] border border-white/10 bg-gradient-to-r from-forest-900 via-stone-950 to-emerald-950 p-6 text-white shadow-shell sm:p-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-[0.24em] text-emerald-200">Impact Points™</p>
                <h2 className="mt-3 text-4xl font-semibold tracking-tight">{impactPoints.toLocaleString()}</h2>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-white/80">
                  Your selected role is building measurable audience momentum, commerce trust, and sustainability outcomes in one score.
                </p>
              </div>

              <div className="grid gap-3 lg:min-w-[25rem]">
                <LogoGlowCounter
                  days={streak.days}
                  state={streak.visualState}
                  impactPointsToNextLevel={streak.impactPointsToNextLevel}
                  compact
                  tone="dark"
                  className="border-white/10 bg-white/10 text-white shadow-none"
                />
                <div className="grid gap-3 sm:grid-cols-3">
                  <MetricPanel label="Unlocked rewards" value={String(unlockedRewards)} />
                  <MetricPanel label="Reach pulse" value={`${impactMetrics.reach}/100`} />
                  <MetricPanel label="Sustainability" value={`${impactMetrics.sustainability}/100`} />
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
            <MetricCard label="Impact Points™" value={impactPoints.toLocaleString()} />
            <MetricCard label="Logo streak" value={`${streak.days} days`} />
            <MetricCard label="Followers gained" value={`+${impactMetrics.followers}`} />
            <MetricCard label="Sustainability" value={`${impactMetrics.sustainability}/100`} />
            <MetricCard label="Trust score" value={`${leaderboard[0]?.trustScore ?? 0}`} />
            <MetricCard label="Role reach" value={`${impactMetrics.reach}/100`} />
          </div>

          <div className="theme-shell rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-soft sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="cf-eyebrow">Leaderboard</p>
                <h2 className="cf-title-lg mt-3">{selectedRole?.label} Impact Points™ leaderboard</h2>
              </div>
              <Trophy className="h-6 w-6 text-amber-500" />
            </div>

            <div className="mt-5 grid gap-3">
              {leaderboard.slice(0, 5).map((entry, index) => (
                <article key={entry.id} className="cf-card-muted grid gap-3 md:grid-cols-[auto_minmax(0,1fr)_repeat(4,auto)] md:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-lg font-semibold text-stone-900 shadow-sm">
                      {index + 1}
                    </div>
                    <StreakLogo days={entry.streakDays} size="xs" showDayBadge muted={entry.id !== "lead-current"} />
                  </div>
                  <div>
                    <p className="text-base font-semibold tracking-tight text-stone-950">{entry.name}</p>
                    <p className="mt-1 text-sm text-stone-600">{entry.roleLabel}</p>
                  </div>
                  <Stat label="Points" value={Math.round(entry.impactPoints).toString()} />
                  <Stat label="Streak" value={`${entry.streakDays}d`} />
                  <Stat label="Followers" value={`+${entry.followersGained}`} />
                  <Stat label="Trust" value={`${entry.trustScore}`} />
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="grid content-start gap-4">
          <div className="theme-shell rounded-[2.25rem] border border-white/70 bg-white/90 p-6 shadow-soft sm:p-8">
            <button
              type="button"
              aria-expanded={progressLadderOpen}
              aria-controls="progress-ladder-content"
              onClick={() => setProgressLadderOpen((open) => !open)}
              className="flex min-h-28 w-full items-center justify-between gap-4 rounded-[1.5rem] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700"
            >
              <div>
                <p className="cf-eyebrow">Challenges</p>
                <h2 className="cf-title-lg mt-2">Progress ladder</h2>
              </div>
              <span className="flex items-center gap-3">
                <Sparkles aria-hidden="true" className="h-6 w-6 text-fuchsia-500" />
                <ChevronDown
                  aria-hidden="true"
                  className={["h-5 w-5 text-stone-500 transition-transform", progressLadderOpen ? "rotate-180" : ""].join(" ")}
                />
              </span>
            </button>

            <div id="progress-ladder-content" className={progressLadderOpen ? "mt-5 grid gap-3" : "hidden"}>
              {activeChallenges.map((challenge) => (
                  <article key={challenge.id} className="cf-card-muted">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex gap-3">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-amber-200/70 bg-white shadow-sm">
                          <Image
                            src={challengeTrophyImages[challenge.category]}
                            alt={`${challenge.category} trophy`}
                            width={512}
                            height={512}
                            className="h-full w-full object-contain grayscale opacity-70"
                          />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-stone-950">{challenge.title}</p>
                          <p className="mt-2 text-sm leading-6 text-stone-600">{challenge.description}</p>
                        </div>
                      </div>
                      <span className="cf-chip bg-white py-2">
                        {challenge.category}
                      </span>
                    </div>

                    <div
                      className="mt-4 h-2 rounded-full bg-white"
                      role="progressbar"
                      aria-label={`${challenge.title} progress`}
                      aria-valuemin={0}
                      aria-valuemax={challenge.target}
                      aria-valuenow={challenge.progress}
                    >
                      <div className="h-2 rounded-full bg-forest-800 transition-all" style={{ width: `${(challenge.progress / challenge.target) * 100}%` }} />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-sm font-medium text-forest-800">
                        Progress {challenge.progress}/{challenge.target} • Reward: {challenge.rewardPoints} Impact Points™ • {challenge.rewardBadge}
                      </span>
                      <Link
                        href={challengeActions[challenge.id]?.href ?? "/dashboard"}
                        className="inline-flex items-center justify-center rounded-full bg-forest-900 px-3 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white"
                      >
                        {challengeActions[challenge.id]?.label ?? "Continue challenge"}
                      </Link>
                    </div>
                  </article>
              ))}
              {activeChallenges.length === 0 ? (
                <div className="rounded-[1.25rem] border border-emerald-200 bg-emerald-50 px-4 py-6 text-center">
                  <p className="text-sm font-semibold text-emerald-900">All challenges complete</p>
                  <p className="mt-2 text-sm text-emerald-800">Your trophies are in the Badge gallery.</p>
                </div>
              ) : null}
            </div>
          </div>

          <div className="theme-shell rounded-[2.25rem] border border-white/70 bg-white/90 p-6 shadow-soft sm:p-8">
            <button
              type="button"
              aria-expanded={badgeGalleryOpen}
              aria-controls="badge-gallery-content"
              onClick={() => setBadgeGalleryOpen((open) => !open)}
              className="flex min-h-28 w-full items-center justify-between gap-4 rounded-[1.5rem] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700"
            >
              <div>
                <p className="cf-eyebrow">Rewards</p>
                <h2 className="cf-title-lg mt-2">Badge gallery</h2>
              </div>
              <span className="flex items-center gap-3">
                <Award aria-hidden="true" className="h-6 w-6 text-amber-500" />
                <ChevronDown
                  aria-hidden="true"
                  className={["h-5 w-5 text-stone-500 transition-transform", badgeGalleryOpen ? "rotate-180" : ""].join(" ")}
                />
              </span>
            </button>

            <div id="badge-gallery-content" className={badgeGalleryOpen ? "mt-5 grid gap-3 sm:grid-cols-2" : "hidden"}>
              {rewards.map((reward) => (
                <article
                  key={reward.id}
                  className={[
                    "rounded-[1.25rem] border p-4 transition",
                    reward.unlocked ? "border-emerald-200 bg-emerald-50" : "border-stone-200 bg-sand-50"
                  ].join(" ")}
                  title={reward.description}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-stone-950">{reward.title}</p>
                      <p className="mt-2 text-sm leading-6 text-stone-600">{reward.description}</p>
                    </div>
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-amber-200/70 bg-white shadow-sm">
                      <Image
                        src={badgeTrophyImages[reward.id] ?? "/images/trophies/home.png"}
                        alt={`${reward.title} trophy`}
                        width={512}
                        height={512}
                        className={["h-full w-full object-contain", reward.unlocked ? "" : "grayscale opacity-70"].join(" ")}
                      />
                    </div>
                  </div>
                  <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-forest-800">
                    {reward.unlocked ? `Unlocked • ${reward.rarity}` : `Locked • ${reward.rarity}`}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
    </section>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="theme-shell cf-card-glass p-4 shadow-sm">
      <p className="text-[11px] uppercase tracking-[0.18em] text-stone-500">{label}</p>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-stone-950">{value}</p>
    </div>
  );
}

function MetricPanel({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.25rem] border border-white/10 bg-white/10 px-4 py-3 backdrop-blur">
      <p className="text-[11px] uppercase tracking-[0.18em] text-white/65">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-white">{value}</p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1rem] bg-white px-3 py-2 text-right shadow-sm">
      <p className="text-[11px] uppercase tracking-[0.18em] text-stone-500">{label}</p>
      <p className="mt-1 text-lg font-semibold tracking-tight text-stone-950">{value}</p>
    </div>
  );
}
