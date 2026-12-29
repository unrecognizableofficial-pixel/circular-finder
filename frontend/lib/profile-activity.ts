export const profileActivityPages = {
  "impact-points": {
    title: "Impact Points",
    eyebrow: "Profile statistics",
    description: "Your current points and the progress signals behind them.",
    kind: "impact-points"
  },
  streak: {
    title: "Streak",
    eyebrow: "Profile statistics",
    description: "Your current activity streak, tier, and next milestone.",
    kind: "streak"
  },
  "posts-likes": {
    title: "Posts liked",
    eyebrow: "Profile statistics",
    description: "Posts you have liked in Community.",
    kind: "liked-posts"
  },
  "posts-favorites": {
    title: "Posts favorited",
    eyebrow: "Profile statistics",
    description: "Posts you have marked as favorites.",
    kind: "favorited-posts"
  },
  "posts-saves": {
    title: "Posts saved",
    eyebrow: "Profile statistics",
    description: "Posts you have saved for later.",
    kind: "saved-posts"
  },
  "liked-posts": {
    title: "Liked Posts",
    eyebrow: "Profile activity",
    description: "Posts you have liked in Community.",
    kind: "liked-posts"
  },
  "favorited-posts": {
    title: "Favorited Posts",
    eyebrow: "Profile activity",
    description: "Posts you have marked as favorites.",
    kind: "favorited-posts"
  },
  "commented-posts": {
    title: "Commented Posts",
    eyebrow: "Profile activity",
    description: "Posts with comments from your account.",
    kind: "commented-posts"
  },
  "posts-saved": {
    title: "Posts Saved",
    eyebrow: "Profile activity",
    description: "Posts you have saved for later.",
    kind: "saved-posts"
  }
} as const;

export type ProfileActivitySlug = keyof typeof profileActivityPages;
export type ProfileActivityKind = (typeof profileActivityPages)[ProfileActivitySlug]["kind"];

export function isProfileActivitySlug(value: string): value is ProfileActivitySlug {
  return Object.prototype.hasOwnProperty.call(profileActivityPages, value);
}
