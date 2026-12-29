"use client";

import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Heart,
  LockKeyhole,
  MessageCircle,
  Share2,
  Star,
  UsersRound
} from "lucide-react";
import { usePlatform } from "@/components/platform-state";

export default function SocialFeed() {
  const {
    feedSections,
    activeFeedSection,
    setActiveFeedSection,
    feedPosts,
    likedPosts,
    savedPosts,
    favoritedPosts,
    toggleLikePost,
    toggleSavePost,
    toggleFavoritePost,
    followedProfileIds,
    toggleFollowProfile,
    discoveryProfiles,
    canAccess
  } = usePlatform();
  const canEngage = canAccess("social.grow") || canAccess("social.publish");
  const isModerator = canAccess("social.moderate");

  return (
    <section className="grid gap-5" aria-labelledby="community-title">
      <header className="theme-shell relative isolate flex min-h-[11.5rem] items-center overflow-hidden rounded-[1.5rem] border border-white/70 bg-[#f1f0e9] px-6 py-7 shadow-soft sm:px-8 lg:min-h-[11.75rem]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-40 h-[25rem] w-[31rem] rotate-[22deg] rounded-full bg-sage-200/55" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 top-24 h-[17rem] w-[30rem] rotate-[-22deg] rounded-full bg-sage-400/45" />
        <div aria-hidden="true" className="pointer-events-none absolute right-40 -bottom-44 h-[18rem] w-[25rem] rounded-full bg-sage-100/90" />
        <div className="relative z-10 max-w-3xl">
          <h1 id="community-title" className="text-4xl font-semibold tracking-tight text-forest-900 sm:text-5xl">
            Community
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-7 text-stone-700 sm:text-lg sm:leading-7">
            Follow creators, brands, and vendors through a feed tuned by mutuals,
            <br className="hidden xl:block" /> growth velocity, engagement, and verified account signals.
          </p>
        </div>
      </header>

      <nav className="flex flex-wrap gap-2.5" aria-label="Community feed sections">
        {feedSections.map((section) => {
          const active = section === activeFeedSection;
          return (
            <button
              key={section}
              type="button"
              aria-pressed={active}
              onClick={() => setActiveFeedSection(section)}
              className={[
                "cf-button-pill min-h-[3.1rem] px-5 text-sm sm:px-6 sm:text-base",
                active
                  ? "bg-forest-900 text-white shadow-soft"
                  : "border border-stone-200/70 bg-white/85 text-stone-800 shadow-[0_8px_22px_-18px_rgba(24,24,24,0.3)] hover:bg-white"
              ].join(" ")}
            >
              {section}
            </button>
          );
        })}
      </nav>

      <div className="grid gap-4">
        {feedPosts.map((post) => {
          const profile = discoveryProfiles.find((item) => item.name === post.author);
          const following = profile ? followedProfileIds.includes(profile.id) : false;
          const liked = likedPosts.includes(post.id);
          const saved = savedPosts.includes(post.id);
          const favorited = favoritedPosts.includes(post.id);

          return (
            <article
              key={post.id}
              className="theme-shell grid gap-3 rounded-[1.75rem] border border-white/75 bg-white/85 p-3 shadow-[0_22px_48px_-36px_rgba(26,39,31,0.28)] backdrop-blur-xl lg:grid-cols-[minmax(18rem,0.52fr)_minmax(0,1fr)]"
            >
              <div className="relative flex min-h-[26rem] flex-col justify-between overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[#788d70] via-[#8c9b7b] to-[#b0b69a] p-6 text-white sm:p-7">
                <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-16 h-72 w-[130%] -rotate-[17deg] rounded-[50%] border-t border-white/10 bg-forest-900/10" />
                <div aria-hidden="true" className="pointer-events-none absolute bottom-8 -right-16 h-36 w-[120%] -rotate-[17deg] rounded-[50%] border-t border-white/10 bg-sage-100/10" />
                <div className="relative z-10 flex items-start justify-between gap-4">
                  <span className="rounded-full bg-white/20 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/95 backdrop-blur-sm">
                    {post.authorRole}
                  </span>
                  {canEngage ? (
                    <button
                      type="button"
                      aria-label={favorited ? `Remove ${post.author}'s post from favorites` : `Favorite ${post.author}'s post`}
                      aria-pressed={favorited}
                      onClick={() => toggleFavoritePost(post.id)}
                      className="rounded-full p-1.5 text-white transition hover:bg-white/15"
                    >
                      <Star className={favorited ? "h-7 w-7 fill-current stroke-[1.7]" : "h-7 w-7 stroke-[1.7]"} />
                    </button>
                  ) : null}
                </div>
                <div className="relative z-10 py-8">
                  <p className="max-w-lg text-3xl font-semibold leading-tight tracking-tight sm:text-[2.5rem]">
                    {post.visualTitle}
                  </p>
                  <p className="mt-3 text-base leading-7 text-white/90">{post.visualSubtitle}.</p>
                </div>
                <div className="relative z-10 border-t border-white/15 pt-6">
                  <div className="rounded-[1.5rem] bg-[#263d2e]/55 p-5 backdrop-blur-sm sm:p-6">
                    <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/90">
                      <span aria-hidden="true" className="text-base">✦</span>
                      Auto caption
                    </p>
                    <p className="mt-2 text-sm leading-6 text-white/90">
                      {post.autoCaption.replace(/^Auto caption:\s*/i, "")}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex min-w-0 flex-col gap-4 px-2 py-2 sm:px-4 sm:py-3 lg:px-3 lg:py-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="flex h-[4.4rem] w-[4.4rem] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#546e57] to-[#809276] text-lg font-semibold text-white shadow-sm">
                      {post.initials}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-lg font-semibold tracking-tight text-stone-950">{post.author}</p>
                      <p className="mt-0.5 text-sm text-stone-600 sm:text-base">{post.authorRole}</p>
                    </div>
                  </div>
                  {profile && canEngage ? (
                    <button
                      type="button"
                      onClick={() => toggleFollowProfile(profile.id)}
                      aria-pressed={following}
                      className={[
                        "cf-button-pill min-h-11 shrink-0 border px-4 sm:px-5 sm:text-base",
                        following
                          ? "border-[#d6d9cd] bg-[#f4f4ee] text-forest-900"
                          : "border-stone-200 bg-white text-stone-800 hover:bg-sand-50"
                      ].join(" ")}
                    >
                      {following ? "Following" : "Follow"}
                    </button>
                  ) : null}
                </div>

                <p className="text-base leading-7 text-stone-800 sm:text-lg sm:leading-7">{post.caption}</p>

                <div className="grid grid-cols-2 gap-0 rounded-[1.25rem] border border-stone-200/60 bg-[#f7f6f2] px-2 py-3.5 sm:grid-cols-4 sm:px-3">
                  <InlineStat label="Likes" value={post.likes.toLocaleString()} />
                  <InlineStat label="Favorite" value={post.favorites.toLocaleString()} />
                  <InlineStat label="Comments" value={post.comments.toLocaleString()} />
                  <InlineStat label="Shares" value={post.shares.toLocaleString()} />
                </div>

                {canEngage ? <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleLikePost(post.id)}
                    aria-pressed={liked}
                    className={[
                      "cf-button-pill min-h-11 border px-4",
                      liked ? "border-rose-200 bg-rose-50 text-rose-700" : "border-stone-200 bg-white text-stone-800 hover:bg-sand-50"
                    ].join(" ")}
                  >
                    <Heart className={liked ? "h-5 w-5 fill-current" : "h-5 w-5"} />
                    Like
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavoritePost(post.id)}
                    aria-pressed={favorited}
                    className={[
                      "cf-button-pill min-h-11 border px-4",
                      favorited ? "border-amber-200 bg-amber-50 text-amber-800" : "border-stone-200 bg-white text-stone-800 hover:bg-sand-50"
                    ].join(" ")}
                  >
                    <Star className={favorited ? "h-5 w-5 fill-current" : "h-5 w-5"} />
                    Favorite
                  </button>
                  <button type="button" className="cf-button-pill min-h-11 border border-stone-200 bg-white px-4 text-stone-800 hover:bg-sand-50">
                    <MessageCircle className="h-5 w-5" />
                    Comment
                  </button>
                  <button type="button" className="cf-button-pill min-h-11 border border-stone-200 bg-white px-4 text-stone-800 hover:bg-sand-50">
                    <Share2 className="h-5 w-5" />
                    Share
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSavePost(post.id)}
                    aria-pressed={saved}
                    className={[
                      "cf-button-pill min-h-11 border px-4",
                      saved ? "border-amber-200 bg-amber-50 text-amber-800" : "border-stone-200 bg-white text-stone-800 hover:bg-sand-50"
                    ].join(" ")}
                  >
                    <Bookmark className={saved ? "h-5 w-5 fill-current" : "h-5 w-5"} />
                    Save
                  </button>
                </div> : (
                  <div className="flex items-start gap-3 rounded-2xl border border-stone-200 bg-stone-50 px-4 py-4 text-sm text-stone-600">
                    <LockKeyhole aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{isModerator ? "Read-only moderation view. Community engagement actions are not part of this role." : "Community engagement is not available to this role."}</span>
                  </div>
                )}

                <div className="mt-auto border-t border-stone-200 pt-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-stone-500">CTA + Circular ID</p>
                      <p className="mt-1.5 text-lg font-semibold tracking-tight text-stone-950">{post.cta}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.17em] text-stone-500">Circular ID badge {post.qrCode}</p>
                    </div>
                    <Link
                      href="/marketplace"
                      className="cf-button-pill cf-button-primary min-h-[3.5rem] shrink-0 px-6 text-sm uppercase tracking-wide"
                    >
                      Buy now
                      <ArrowRight className="h-5 w-5" />
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          );
        })}

        {feedPosts.length === 0 ? (
          <div className="theme-shell rounded-[1.5rem] border border-white/70 bg-white/85 px-6 py-12 text-center shadow-soft">
            <UsersRound className="mx-auto h-9 w-9 text-forest-700" />
            <p className="mt-3 text-lg font-semibold text-stone-900">No posts in this feed yet</p>
            <p className="mt-1 text-sm text-stone-600">Choose another community tab to explore more stories.</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function InlineStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-r border-stone-200/80 px-3 odd:border-r even:border-r-0 last:border-r-0 sm:px-4 sm:even:border-r sm:last:border-r-0">
      <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-stone-500 sm:text-[11px] sm:tracking-[0.18em]">{label}</p>
      <p className="mt-1.5 text-lg font-semibold tracking-tight text-stone-950 sm:text-xl">{value}</p>
    </div>
  );
}
