"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Award, Bookmark, Heart, MessageCircle, Star } from "lucide-react";
import { usePlatform } from "@/components/platform-state";
import { StreakLogo } from "@/components/streak-logo";
import { profileActivityPages, type ProfileActivityKind, type ProfileActivitySlug } from "@/lib/profile-activity";
import type { FeedPost } from "@/lib/mock-data";

export default function ProfileActivityPage({ activity }: { activity: ProfileActivitySlug }) {
  const {
    impactMetrics,
    impactPoints,
    streak,
    challenges,
    likedPosts,
    favoritedPosts,
    savedPosts,
    allFeedPosts
  } = usePlatform();
  const page = profileActivityPages[activity];
  const kind: ProfileActivityKind = page.kind;

  let postIds: string[] | null = null;
  if (kind === "liked-posts") postIds = likedPosts;
  if (kind === "favorited-posts") postIds = favoritedPosts;
  if (kind === "saved-posts") postIds = savedPosts;
  const posts = postIds ? postIds.flatMap((id) => {
    const post = allFeedPosts.find((item) => item.id === id);
    return post ? [post] : [];
  }) : [];

  return (
    <section className="grid gap-5" aria-labelledby="profile-activity-title">
      <header className="theme-shell rounded-[1.5rem] border border-white/70 bg-gradient-to-br from-sage-100/90 via-white to-sand-100/90 p-5 shadow-soft sm:p-6">
        <Link href="/profile" className="inline-flex min-h-10 items-center gap-2 rounded-full px-2 text-sm font-semibold text-forest-800 transition hover:bg-white/75 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700 focus-visible:ring-offset-2">
          <ArrowLeft className="h-4 w-4" />
          Back to Profile
        </Link>
        <p className="cf-eyebrow mt-4">{page.eyebrow}</p>
        <h1 id="profile-activity-title" className="mt-2 text-3xl font-semibold tracking-tight text-forest-900 sm:text-4xl">
          {page.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600 sm:text-base">{page.description}</p>
      </header>

      {kind === "impact-points" ? (
        <section className="grid gap-4" aria-label="Impact Points details">
          <div className="theme-shell rounded-[1.5rem] border border-white/70 bg-gradient-to-br from-forest-900 to-sage-800 p-5 text-white shadow-soft sm:p-6">
            <div className="flex items-center gap-3">
              <Award className="h-6 w-6 text-sage-100" />
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75">Current total</p>
            </div>
            <p className="mt-3 text-4xl font-semibold tracking-tight">{impactPoints.toLocaleString()}</p>
            <p className="mt-2 text-sm leading-6 text-white/80">Impact Points™ from your current role activity and progress.</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <ImpactMetric label="Reach" value={`${impactMetrics.reach}/100`} />
            <ImpactMetric label="Followers" value={impactMetrics.followers.toLocaleString()} />
            <ImpactMetric label="Conversions" value={impactMetrics.conversions.toLocaleString()} />
            <ImpactMetric label="Sustainability" value={`${impactMetrics.sustainability}/100`} />
          </div>

          <section className="theme-shell rounded-[1.5rem] border border-white/70 bg-white/85 p-5 shadow-soft" aria-labelledby="points-progress-title">
            <h2 id="points-progress-title" className="text-lg font-semibold tracking-tight text-stone-950">Challenge progress</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {challenges.map((challenge) => (
                <div key={challenge.id} className="rounded-2xl border border-stone-200/70 bg-sand-50 px-4 py-3">
                  <p className="text-sm font-semibold text-stone-900">{challenge.title}</p>
                  <p className="mt-1 text-xs leading-5 text-stone-600">{challenge.progress} of {challenge.target} · {challenge.rewardPoints} points</p>
                </div>
              ))}
            </div>
          </section>
        </section>
      ) : null}

      {kind === "streak" ? (
        <section className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]" aria-label="Streak details">
          <div className="theme-shell flex items-center gap-5 rounded-[1.5rem] border border-white/70 bg-white/85 p-5 shadow-soft sm:p-6">
            <StreakLogo days={streak.days} state={streak.visualState} size="lg" showDayBadge />
            <div>
              <p className="text-3xl font-semibold tracking-tight text-stone-950">{streak.days} days</p>
              <p className="mt-1 text-sm font-medium text-forest-800">{streak.rankLabel}</p>
              <p className="mt-1 text-sm text-stone-600">{streak.tierLabel}</p>
            </div>
          </div>
          <div className="theme-shell rounded-[1.5rem] border border-white/70 bg-white/85 p-5 shadow-soft sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">Streak status</p>
            <p className="mt-2 text-base font-medium leading-6 text-stone-900">{streak.statusMessage}</p>
            <div className="mt-4 rounded-2xl bg-sand-50 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">Next milestone</p>
              <p className="mt-1 text-sm font-semibold text-stone-900">
                {streak.nextMilestoneDays
                  ? `${streak.nextMilestoneDays} days · ${Math.max(0, streak.nextMilestoneDays - streak.days)} to go`
                  : "All streak milestones reached"}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {kind !== "impact-points" && kind !== "streak" ? (
        <PostActivityList kind={kind} count={postIds?.length ?? 0} posts={posts} />
      ) : null}
    </section>
  );
}

function PostActivityList({ kind, count, posts }: { kind: ProfileActivityKind; count: number; posts: FeedPost[] }) {
  const icon = kind === "liked-posts" ? Heart : kind === "favorited-posts" ? Star : kind === "saved-posts" ? Bookmark : MessageCircle;
  const Icon = icon;
  const isCommentActivity = kind === "commented-posts";

  return (
    <section className="theme-shell rounded-[1.5rem] border border-white/70 bg-white/85 p-5 shadow-soft sm:p-6" aria-label={`${count} ${isCommentActivity ? "commented" : "activity"} posts`}>
      <div className="flex items-center justify-between gap-3 border-b border-stone-200/70 pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sage-50 text-forest-800"><Icon className="h-5 w-5" /></span>
          <div>
            <h2 className="text-base font-semibold text-stone-950">Your posts</h2>
            <p className="mt-0.5 text-sm text-stone-500">{count.toLocaleString()} {count === 1 ? "post" : "posts"}</p>
          </div>
        </div>
        <Link href="/feed" className="inline-flex min-h-10 items-center gap-1 rounded-full px-3 text-sm font-semibold text-forest-800 transition hover:bg-sand-50 active:scale-[0.98]">
          Community <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {posts.length ? (
        <div className="mt-4 grid gap-3">
          {posts.map((post) => <ActivityPost key={post.id} post={post} />)}
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-stone-200 bg-sand-50 px-4 py-8 text-center">
          <Icon className="mx-auto h-6 w-6 text-stone-400" />
          <p className="mt-2 text-sm font-semibold text-stone-800">{isCommentActivity ? "No commented posts to show" : "Nothing here yet"}</p>
          <p className="mt-1 text-sm leading-6 text-stone-500">
            {isCommentActivity
              ? "Your comment activity will appear here when it is available."
              : "Posts you interact with in Community will appear here."}
          </p>
        </div>
      )}
    </section>
  );
}

function ActivityPost({ post }: { post: FeedPost }) {
  return (
    <article className="rounded-2xl border border-stone-200/70 bg-white p-4 transition hover:border-sage-300 hover:shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">{post.authorRole}</p>
          <h3 className="mt-1 text-base font-semibold tracking-tight text-stone-950">{post.author}</h3>
          <p className="mt-1 text-sm font-medium text-stone-700">{post.visualTitle}</p>
        </div>
        <span className="shrink-0 rounded-full bg-sand-50 px-3 py-1 text-xs font-medium text-stone-600">{post.section}</span>
      </div>
      <p className="mt-3 text-sm leading-6 text-stone-600">{post.caption}</p>
      <Link href="/feed" className="mt-3 inline-flex min-h-9 items-center gap-1 rounded-full px-2 text-sm font-semibold text-forest-800 transition hover:bg-sand-50 active:scale-[0.98]">
        View in Community <ArrowRight className="h-4 w-4" />
      </Link>
    </article>
  );
}

function ImpactMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.25rem] border border-stone-200/70 bg-white px-4 py-3 shadow-sm">
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-stone-500">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight text-stone-950">{value}</p>
    </div>
  );
}
