"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, LockKeyhole, Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import GlobalNavigation from "@/components/global-navigation";
import { PlatformNavigation } from "@/components/platform-navigation";
import { usePlatform } from "@/components/platform-state";
import { canAccessAny, roleRouteAccess } from "@/lib/role-access";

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
  "/profile": { eyebrow: "Profile", title: "Profile" },
  "/profile/impact-points": { eyebrow: "Profile", title: "Impact Points" },
  "/profile/streak": { eyebrow: "Profile", title: "Streak" },
  "/profile/posts-likes": { eyebrow: "Profile", title: "Posts liked" },
  "/profile/posts-favorites": { eyebrow: "Profile", title: "Posts favorited" },
  "/profile/posts-saves": { eyebrow: "Profile", title: "Posts saved" },
  "/profile/liked-posts": { eyebrow: "Profile activity", title: "Liked Posts" },
  "/profile/favorited-posts": { eyebrow: "Profile activity", title: "Favorited Posts" },
  "/profile/commented-posts": { eyebrow: "Profile activity", title: "Commented Posts" },
  "/profile/posts-saved": { eyebrow: "Profile activity", title: "Posts Saved" }
};

export function PlatformShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { hydrated, selectedRole, selectedRoleId, accountRole, token, roles, selectRole, canAccess, notifications, accessibilityMode } =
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
        <div className="cf-card-glass px-8 py-6 text-center">
          <p className="text-[11px] uppercase tracking-[0.24em] text-forest-700">Preparing demo</p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-stone-900">
            {hydrated ? "Loading role selection" : "Syncing saved session"}
          </h1>
        </div>
      </div>
    );
  }

  const normalizedPathname = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  const currentRole = token ? accountRole : selectedRole;
  const header = pageTitles[normalizedPathname] ?? pageTitles["/dashboard"];
  const routeAccess = roleRouteAccess[normalizedPathname as keyof typeof roleRouteAccess];
  const routeAllowed = !routeAccess || canAccessAny(canAccess, routeAccess.capabilities);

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
                    {currentRole?.accessLevel ?? (token ? "Loading assigned role" : "")}
                  </span>
                </div>
              </div>

              <div className="grid gap-3 xl:min-w-[38rem] xl:grid-cols-[minmax(0,1fr)_13rem_auto]">
                <label className="flex min-h-11 items-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-[0_12px_32px_-28px_rgba(24,24,24,0.22)]">
                  <Search className="h-4 w-4 text-stone-400" />
                  <input
                    type="search"
                    placeholder="Search"
                    className="w-full border-0 bg-transparent p-0 text-sm text-stone-700 placeholder:text-stone-400 focus:ring-0"
                  />
                </label>

                <select
                  value={token ? accountRole?.id ?? "" : selectedRoleId}
                  disabled={Boolean(token)}
                  onChange={(event) => selectRole(event.target.value as typeof selectedRoleId)}
                  className="cf-input bg-white font-medium text-stone-700 shadow-[0_12px_32px_-28px_rgba(24,24,24,0.22)] disabled:cursor-not-allowed disabled:opacity-80"
                >
                  {token && !accountRole ? <option value="">Loading assigned role…</option> : null}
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
                    className="inline-flex h-[3.25rem] w-full items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 text-sm font-medium text-stone-700 shadow-[0_12px_32px_-28px_rgba(24,24,24,0.22)]"
                  >
                    <Bell className="h-4 w-4" />
                    <span className="rounded-full bg-sand-100 px-2 py-0.5 text-xs font-semibold text-stone-700">{notifications.length}</span>
                  </button>

                  {notificationsOpen ? (
                    <div className="cf-card absolute right-0 top-[calc(100%+0.75rem)] z-40 w-[min(22rem,calc(100vw-2rem))] p-4">
                      <h3 className="text-base font-semibold tracking-tight text-stone-950">Notifications</h3>

                      <div className="mt-4 grid gap-3">
                        {notifications.slice(0, 4).map((notification) => (
                          <article key={notification.id} className="cf-card-muted px-4 py-3">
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

            <div className="min-w-0">
              <GlobalNavigation />
            </div>
          </div>
        </header>

        <main className="mx-auto flex min-h-[calc(100vh-84px)] w-full max-w-[1680px] flex-col gap-8 px-4 py-6 sm:px-6 xl:px-10">
          {routeAllowed ? children : (
            <section className="cf-card-glass mx-auto w-full max-w-3xl p-7 sm:p-10" role="status">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-stone-600">
                <LockKeyhole aria-hidden="true" className="h-5 w-5" />
              </div>
              <p className="cf-eyebrow mt-5">Role access boundary</p>
              <h1 className="cf-title-lg mt-2">{routeAccess?.label ?? "This area"} is restricted for this role</h1>
              <p className="cf-body mt-3">
                {currentRole?.label ?? "This role"} does not have permission to open this area. Switch demo roles to use this workspace.
              </p>
              <Link href="/settings" className="cf-button-pill cf-button-primary mt-6">
                Switch demo role
              </Link>
            </section>
          )}
        </main>

        <footer className="mx-auto w-full max-w-[1720px] px-4 pb-10 pt-2 text-sm text-stone-600 sm:px-6 xl:px-8">
          <div className="theme-shell cf-card-glass flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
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
