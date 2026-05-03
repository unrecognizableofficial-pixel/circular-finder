"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import GlobalNavigation from "@/components/global-navigation";
import { PlatformNavigation } from "@/components/platform-navigation";
import { usePlatform } from "@/components/platform-state";

const pageTitles: Record<string, { eyebrow: string; title: string }> = {
  "/dashboard": { eyebrow: "Home", title: "Dashboard" },
  "/profiles": { eyebrow: "Profiles", title: "People, brands, and vendors to follow" },
  "/impact": { eyebrow: "Rewards", title: "Points, streaks, and progress" },
  "/feed": { eyebrow: "Community", title: "Posts, creators, and shared products" },
  "/scanner": { eyebrow: "Scanner", title: "Scan an item and open its passport" },
  "/styling": { eyebrow: "Fit & Style", title: "Save fit profiles and compare looks" },
  "/suppliers": { eyebrow: "Suppliers", title: "See sourcing, factories, and certifications" },
  "/marketplace": { eyebrow: "Shop & Resale", title: "Browse trusted listings and resale flows" },
  "/sustainability": { eyebrow: "Sustainability", title: "See the circular impact behind every action" },
  "/settings": { eyebrow: "Settings", title: "Make the app easier to use for you" },
  "/trust": { eyebrow: "Trust Center", title: "Privacy, permissions, and policy in one place" },
  "/profile": { eyebrow: "Account", title: "Your sign-in, saved fits, and session details" }
};

const pageGuides: Record<string, { summary: string; steps: string[]; nextHref: string; nextLabel: string }> = {
  "/dashboard": {
    summary: "See the main tasks and tools here.",
    steps: ["Start with the cards.", "Open the next task.", "Move page by page."],
    nextHref: "/scanner",
    nextLabel: "Open Scanner"
  },
  "/profiles": {
    summary: "This page helps you find people, brands, and vendors that match your interests or role.",
    steps: ["Pick one profile card first.", "Use Follow, Message, or Open profile one at a time.", "Check the spotlight panel to understand why that profile appears."],
    nextHref: "/feed",
    nextLabel: "Next: Open Community"
  },
  "/impact": {
    summary: "See how points, streaks, challenges, and badges grow as you use the platform.",
    steps: ["Start with the points and streak summary.", "Complete one challenge to watch progress update.", "Check the rewards area to see what unlocks next."],
    nextHref: "/sustainability",
    nextLabel: "Next: Open Sustainability"
  },
  "/feed": {
    summary: "Browse posts, creators, and trusted product stories in a simpler social view.",
    steps: ["Choose one feed tab first.", "Open one post and use one action at a time.", "Use Save or Follow to test the flow without losing your place."],
    nextHref: "/marketplace",
    nextLabel: "Next: Open Shop"
  },
  "/scanner": {
    summary: "Use QR, barcode, NFC, camera, or image upload to open a Digital Product Passport.",
    steps: ["Pick just one scan method first.", "Run the lookup or scan and wait for the passport result.", "Open the passport card before moving to shopping or rewards."],
    nextHref: "/marketplace",
    nextLabel: "Next: See the item in Shop"
  },
  "/styling": {
    summary: "Save fitting profiles, compare match signals, and preview outfit suggestions more easily.",
    steps: ["Choose or create one fitting profile first.", "Adjust the measurements and fit settings you care about most.", "Use the suggestions area after the fit profile feels right."],
    nextHref: "/profile",
    nextLabel: "Next: Review your saved profile"
  },
  "/suppliers": {
    summary: "Search the supplier network and inspect sourcing details without digging through dense data.",
    steps: ["Start with one filter or search term.", "Pick one supplier from the map or list.", "Review certifications, materials, and brand links in the detail panel."],
    nextHref: "/trust",
    nextLabel: "Next: Open Trust Center"
  },
  "/marketplace": {
    summary: "Browse resale listings, open the passport behind them, and follow the buyer or seller flow step by step.",
    steps: ["Use one filter at a time.", "Open a passport before deciding on a listing.", "Only use the listing form if your role can publish items."],
    nextHref: "/impact",
    nextLabel: "Next: See rewards and impact"
  },
  "/sustainability": {
    summary: "See how scans, resale, supplier transparency, and community actions add up to visible impact.",
    steps: ["Start with the top impact cards.", "Open one outcome driver at a time.", "Use the action tiles to jump into the linked demo flows."],
    nextHref: "/scanner",
    nextLabel: "Next: Open Scanner"
  },
  "/settings": {
    summary: "Use this page to make the app easier to read, hear, and navigate before you keep exploring.",
    steps: ["Choose the theme you prefer.", "Turn on accessibility mode if you want larger, easier-to-scan UI.", "Switch roles here if the current experience is not the one you want to test."],
    nextHref: "/dashboard",
    nextLabel: "Next: Return to Home"
  },
  "/trust": {
    summary: "This is the easiest place to review privacy, permissions, and policy without hunting through settings.",
    steps: ["Start with the trust overview at the top.", "Use one toggle or section at a time.", "Download or review your trust summary only after the preferences look right."],
    nextHref: "/settings",
    nextLabel: "Next: Return to Settings"
  },
  "/profile": {
    summary: "Sign in, review your account, and check which saved fitting profiles are available in this session.",
    steps: ["Check whether you are signed in first.", "Review saved fitting profiles next.", "Use Trust Center for privacy questions instead of searching through forms."],
    nextHref: "/styling",
    nextLabel: "Next: Open Fit & Style"
  }
};

export function PlatformShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { hydrated, selectedRole, selectedRoleId, roles, selectRole, notifications, accessibilityMode } =
    usePlatform();
  const [notificationsOpen, setNotificationsOpen] = React.useState(false);

  React.useEffect(() => {
    if (hydrated && !selectedRoleId) {
      router.replace("/");
    }
  }, [hydrated, router, selectedRoleId]);

  React.useEffect(() => {
    setNotificationsOpen(false);
  }, [pathname]);

  if (!hydrated || !selectedRoleId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sand-50">
        <div className="rounded-shell border border-white/70 bg-white/80 px-8 py-6 text-center shadow-soft backdrop-blur-xl">
          <p className="text-[11px] uppercase tracking-[0.24em] text-forest-700">Preparing demo</p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-stone-900">
            {hydrated ? "Loading role selection" : "Syncing saved session"}
          </h1>
        </div>
      </div>
    );
  }

  const normalizedPathname = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  const header = pageTitles[normalizedPathname] ?? pageTitles["/dashboard"];
  const guide = pageGuides[normalizedPathname] ?? pageGuides["/dashboard"];
  const isDashboardRoute = normalizedPathname === "/dashboard";

  const startHereCard = (
    <div className="flex h-full flex-col justify-between gap-4 rounded-[1.5rem] border border-stone-200/80 bg-white px-6 py-6 shadow-[0_16px_40px_-32px_rgba(24,24,24,0.2)]">
      <div className="min-w-0">
        <p className="text-sm font-medium text-stone-500">Start here</p>
        <p className="mt-2 text-lg font-semibold tracking-tight text-stone-900">{guide.steps[0]}</p>
        <p className="mt-2 max-w-xl text-sm leading-6 text-stone-500">{guide.summary}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={guide.nextHref} className="rounded-full bg-forest-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800">
          {guide.nextLabel}
        </Link>
        {!accessibilityMode ? (
          <Link href="/settings" className="rounded-full border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-sand-50">
            Easier view
          </Link>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className={["min-h-screen bg-sand-50 lg:grid lg:grid-cols-[18.5rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)]", accessibilityMode ? "text-[15px] lg:text-[16px]" : ""].join(" ")}>
      <PlatformNavigation />

      <div className="min-w-0 pb-24 lg:pb-0">
        <header className="border-b border-stone-200/80 bg-sand-50">
          <div className="mx-auto flex max-w-[1680px] flex-col gap-5 px-4 py-6 sm:px-6 xl:px-10">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="truncate text-2xl font-semibold tracking-tight text-stone-950 sm:text-3xl">{header.title}</h2>
                  <span className="inline-flex items-center rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-medium text-stone-600 shadow-[0_8px_24px_-22px_rgba(24,24,24,0.32)]">
                    {selectedRole?.accessLevel}
                  </span>
                </div>
              </div>

              <div className="grid gap-3 xl:min-w-[38rem] xl:grid-cols-[minmax(0,1fr)_13rem_auto]">
                <label className="flex items-center gap-2 rounded-[1.35rem] border border-stone-200 bg-white px-4 py-3 shadow-[0_12px_32px_-28px_rgba(24,24,24,0.22)]">
                  <Search className="h-4 w-4 text-stone-400" />
                  <input
                    type="search"
                    placeholder="Search"
                    className="w-full border-0 bg-transparent p-0 text-sm text-stone-700 placeholder:text-stone-400 focus:ring-0"
                  />
                </label>

                <select
                  value={selectedRoleId}
                  onChange={(event) => selectRole(event.target.value as typeof selectedRoleId)}
                  className="rounded-[1.35rem] border border-stone-200 bg-white px-4 py-3 text-sm font-medium text-stone-700 shadow-[0_12px_32px_-28px_rgba(24,24,24,0.22)]"
                >
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.label}
                    </option>
                  ))}
                </select>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen((current) => !current)}
                    className="inline-flex h-[3.25rem] w-full items-center justify-center gap-2 rounded-[1.35rem] border border-stone-200 bg-white px-4 text-sm font-medium text-stone-700 shadow-[0_12px_32px_-28px_rgba(24,24,24,0.22)]"
                  >
                    <Bell className="h-4 w-4" />
                    <span className="rounded-full bg-sand-100 px-2 py-0.5 text-xs font-semibold text-stone-700">{notifications.length}</span>
                  </button>

                  {notificationsOpen ? (
                    <div className="absolute right-0 top-[calc(100%+0.75rem)] z-40 w-[22rem] rounded-[1.5rem] border border-stone-200 bg-white p-4 shadow-[0_24px_60px_-32px_rgba(24,24,24,0.24)]">
                      <h3 className="text-base font-semibold tracking-tight text-stone-950">Notifications</h3>

                      <div className="mt-4 grid gap-3">
                        {notifications.slice(0, 4).map((notification) => (
                          <article key={notification.id} className="rounded-[1.25rem] border border-stone-200 bg-sand-50 px-4 py-3">
                            <div className="flex items-center justify-between gap-3">
                              <p className="text-sm font-semibold text-stone-950">{notification.title}</p>
                              <span className="text-xs text-stone-400">{notification.createdAt}</span>
                            </div>
                            <p className="mt-2 text-sm leading-6 text-stone-500">{notification.body}</p>
                          </article>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {isDashboardRoute ? (
              null
            ) : (
              <>
                <div className="min-w-0">
                  <GlobalNavigation />
                </div>
                <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(22rem,30rem)] xl:items-start">
                  <div className="min-w-0">
                    {startHereCard}
                  </div>
                  <div className="rounded-[1.5rem] border border-stone-200/80 bg-white px-6 py-6 shadow-[0_16px_40px_-32px_rgba(24,24,24,0.2)]">
                    <p className="text-sm font-medium text-stone-500">Next up</p>
                    <p className="mt-2 text-lg font-semibold tracking-tight text-stone-900">{guide.nextLabel}</p>
                    <div className="mt-4">
                      <Link href={guide.nextHref} className="rounded-full bg-forest-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800">
                        Open
                      </Link>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </header>

        <main className="mx-auto flex min-h-[calc(100vh-84px)] w-full max-w-[1680px] flex-col gap-8 px-4 py-6 sm:px-6 xl:px-10">
          {children}
        </main>

        <footer className="mx-auto w-full max-w-[1720px] px-4 pb-10 pt-2 text-sm text-stone-600 sm:px-6 xl:px-8">
          <div className="theme-shell flex flex-col gap-3 rounded-shell border border-white/70 bg-white/75 px-5 py-4 shadow-soft backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2">
              <p className="font-medium tracking-[0.14em] text-forest-800">REUSE • REPAIR • REIMAGINE</p>
              <div className="flex flex-wrap gap-2 text-xs font-medium uppercase tracking-[0.16em] text-stone-600">
                <Link href="/trust#terms-policies" className="rounded-full bg-white/80 px-3 py-2 transition hover:bg-white">
                  Terms
                </Link>
                <Link href="/trust#privacy-center" className="rounded-full bg-white/80 px-3 py-2 transition hover:bg-white">
                  Privacy
                </Link>
                <Link href="/trust#security" className="rounded-full bg-white/80 px-3 py-2 transition hover:bg-white">
                  Security
                </Link>
                <Link href="/trust#ai-transparency" className="rounded-full bg-white/80 px-3 py-2 transition hover:bg-white">
                  AI Transparency
                </Link>
                <a href="mailto:trust@circularfinder.demo" className="rounded-full bg-white/80 px-3 py-2 transition hover:bg-white">
                  Contact
                </a>
                <Link href="/trust#legal-hub" className="rounded-full bg-white/80 px-3 py-2 transition hover:bg-white">
                  Trademark
                </Link>
              </div>
            </div>
            <p>© 2026 Circular Finder, LLC All Rights Reserved</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
