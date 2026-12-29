"use client";

import * as React from "react";
import { ArrowDown, ArrowRight, Crown, Layers3, Shield, Sparkles, Store, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import DemoPreviewPlayer from "@/components/demo-preview-remotion-player";
import { usePlatform } from "@/components/platform-state";
import { roles, type DemoRole, type DemoRoleId } from "@/lib/roles";

const iconMap = {
  Crown,
  Shield,
  Layers3,
  Sparkles,
  Store,
  UserRound
};

const roleCardCopy: Record<
  DemoRoleId,
  {
    summary: string;
    toolHighlights: string[];
  }
> = {
  "master-admin": {
    summary: "Best for the team overseeing the whole brand, its rules, and the overall business view.",
    toolHighlights: ["Brand approvals", "Policy tools"]
  },
  "compliance-admin": {
    summary: "Best for the team that reviews policy problems and helps accounts get back to a safe status.",
    toolHighlights: ["Alerts", "Training"]
  },
  "sub-brand-manager": {
    summary: "Best for the team running one brand or sub-brand day to day.",
    toolHighlights: ["Campaigns", "Listings"]
  },
  creator: {
    summary: "Best for creators sharing products, stories, and community content.",
    toolHighlights: ["Posts", "Growth"]
  },
  vendor: {
    summary: "Best for marketplace sellers managing products and customer orders.",
    toolHighlights: ["Inventory", "Orders"]
  },
  user: {
    summary: "Best for everyday shoppers and community members exploring the app.",
    toolHighlights: ["Fit check", "Discovery"]
  }
};

export default function RoleSelection() {
  const router = useRouter();
  const { selectRole, selectedRoleId, themeMode, token, accountRole } = usePlatform();
  const [selected, setSelected] = React.useState<DemoRole | null>(null);
  const [entered, setEntered] = React.useState(false);
  const [playRequest, setPlayRequest] = React.useState(0);
  const roleSectionRef = React.useRef<HTMLElement | null>(null);
  const previewSectionRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    router.prefetch("/dashboard/");
  }, [router]);

  React.useEffect(() => {
    if (token && accountRole) router.replace("/dashboard/");
  }, [accountRole, router, token]);

  const handleSelect = React.useCallback(
    (role: DemoRole) => {
      if (token) {
        router.push("/dashboard/");
        return;
      }
      setSelected(role);
      selectRole(role.id);
      window.setTimeout(() => {
        router.push("/dashboard/");
      }, 280);
    },
    [router, selectRole, token]
  );

  const handleEnterDemo = React.useCallback(() => {
    setEntered(true);
    window.setTimeout(() => {
      roleSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }, []);

  const handlePlayPreview = React.useCallback(() => {
    setPlayRequest((request) => request + 1);
    window.setTimeout(() => {
      previewSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }, []);

  const isDarkTheme = themeMode === "dark";

  if (token) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-sand-50 px-4 py-8">
        <section className="cf-card-glass max-w-xl p-7 text-center sm:p-9">
          <p className="cf-eyebrow">Assigned account role</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-forest-900">{accountRole?.label ?? "Loading your role…"}</h1>
          <p className="cf-body mt-3">Account permissions are set by your organization and will stay in sync across the platform.</p>
          <button type="button" onClick={() => router.push("/dashboard/")} className="cf-button-pill cf-button-primary mt-5 min-h-11 px-5">
            Continue <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      </main>
    );
  }

  return (
    <main
      className={
        isDarkTheme
          ? "min-h-screen bg-[linear-gradient(180deg,_#1c2225_0%,_#252c2f_36%,_#d9dfdb_36.1%,_#eef2ef_100%)]"
          : "min-h-screen bg-[linear-gradient(180deg,_#f4f9f5_0%,_#eaf3eb_100%)]"
      }
    >
      <section className="px-4 pb-8 pt-8 sm:px-6 sm:pt-10 lg:px-10 lg:pt-11">
        <div className="mx-auto max-w-[1792px]">
          <div
            className={[
              "theme-shell overflow-hidden rounded-[2rem] border shadow-shell backdrop-blur-xl sm:rounded-[2.5rem] lg:rounded-[3.25rem]",
              isDarkTheme
                ? "border-white/10 bg-[radial-gradient(circle_at_top,_rgba(187,247,208,0.12),_transparent_28%),linear-gradient(180deg,_rgba(31,38,42,0.96),_rgba(23,29,32,0.94))]"
                : "border-forest-200/80 bg-[radial-gradient(circle_at_top,_rgba(143,194,151,0.16),_transparent_28%),linear-gradient(180deg,_rgba(252,254,252,0.96),_rgba(242,248,242,0.96))]"
            ].join(" ")}
          >
            <div className="px-6 pb-8 pt-20 sm:px-10 sm:pb-10 sm:pt-24 lg:px-[46px] lg:pb-12 lg:pt-[7rem]">
              <h1 className={["max-w-none font-bold tracking-[-0.055em]", isDarkTheme ? "text-white" : "text-forest-950"].join(" ")}>
                <span className="block text-[clamp(3.5rem,7.1vw,8.5rem)] leading-[0.9]">Circular Finder</span>
                <span className={["mt-5 block text-[clamp(1.55rem,2.5vw,2.5rem)] font-bold leading-tight tracking-[-0.025em]", isDarkTheme ? "text-slate-100" : "text-forest-800"].join(" ")}>
                  Know how it&apos;s made. Know how it fits. Know your impact.
                </span>
              </h1>

              <div className="mt-4 grid max-w-[516px] grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handlePlayPreview}
                  className={[
                    "inline-grid min-h-[60px] grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-full px-6 text-[17px] font-medium shadow-soft transition hover:-translate-y-0.5",
                    isDarkTheme ? "bg-emerald-300 text-stone-950 hover:bg-emerald-200" : "bg-forest-700 text-white hover:bg-forest-600"
                  ].join(" ")}
                >
                  <span />
                  Play Preview
                  <ArrowDown className="h-4 w-4 justify-self-end" />
                </button>
                <button
                  type="button"
                  onClick={handleEnterDemo}
                  className="inline-grid min-h-[60px] grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-full bg-[#ff6b4a] px-6 text-[17px] font-medium text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-[#f45d3c]"
                >
                  <span />
                  Choose Your Role
                  <ArrowDown className="h-4 w-4 justify-self-end" />
                </button>
                <a
                  href="#preview-overview"
                  className={[
                    "inline-grid min-h-[60px] grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-full px-6 text-[17px] font-medium shadow-soft transition hover:-translate-y-0.5",
                    isDarkTheme ? "bg-emerald-300 text-stone-950 hover:bg-emerald-200" : "bg-forest-700 text-white hover:bg-forest-600"
                  ].join(" ")}
                >
                  <span />
                  Read Overview
                  <ArrowDown className="h-4 w-4 justify-self-end" />
                </a>
                {selectedRoleId ? (
                  <button
                    type="button"
                    onClick={() => router.push("/dashboard/")}
                    className="inline-flex min-h-[60px] items-center justify-center gap-2 rounded-full border border-white/12 bg-white/6 px-6 text-sm font-semibold uppercase tracking-[0.16em] text-white shadow-sm transition hover:bg-white/10"
                  >
                    Open Last Role
                  </button>
                ) : null}
              </div>

              <div ref={previewSectionRef} className="mt-10 scroll-mt-6 sm:mt-12 lg:mt-14">
                <DemoPreviewPlayer onOpenRoles={handleEnterDemo} playRequest={playRequest} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        ref={roleSectionRef}
        className="px-4 py-10 sm:px-6 lg:px-10"
        aria-label="Choose your role"
      >
        <div className="mx-auto max-w-[1560px]">
          <div className="theme-shell rounded-[1.5rem] border border-white/70 bg-white/75 p-8 shadow-soft backdrop-blur-xl sm:p-10">
            <p className="text-[11px] uppercase tracking-[0.28em] text-forest-700">Choose Your Role</p>
            <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-4xl">
                <h2 className="text-4xl font-semibold tracking-tight text-stone-950 sm:text-5xl">2. Choose a role.</h2>
                <p className="mt-4 text-base leading-8 text-stone-600">Pick one role and the app will open with that view first.</p>
              </div>
              <span className="rounded-full bg-sand-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-stone-700">
                {entered ? "Demo unlocked" : "Choose a role to open the demo"}
              </span>
            </div>

            <div className="mt-8 grid gap-4 transition duration-500 md:grid-cols-2 xl:grid-cols-3">
              {roles.map((role) => {
                const Icon = iconMap[role.icon as keyof typeof iconMap];
                const active = selected?.id === role.id;
                const friendlyCopy = roleCardCopy[role.id];

                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => handleSelect(role)}
                    className={[
                      "group relative overflow-hidden rounded-[1.5rem] border border-white/70 bg-white/85 p-6 text-left shadow-soft backdrop-blur-xl transition duration-300",
                      active ? "scale-[1.02] ring-2 ring-forest-700" : "hover:-translate-y-1 hover:shadow-shell"
                    ].join(" ")}
                  >
                    <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${role.accent}`} />
                    <div className="flex items-start justify-between gap-4">
                      <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${role.accent} text-white shadow-soft`}>
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="rounded-full bg-sand-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-600">
                        {role.accessLevel}
                      </span>
                    </div>

                    <h3 className="mt-5 text-2xl font-semibold tracking-tight text-stone-950">{role.label}</h3>
                    <p className="mt-3 text-sm leading-6 text-stone-600">{friendlyCopy.summary}</p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      {friendlyCopy.toolHighlights.map((item) => (
                        <span key={item} className="rounded-full bg-sand-50 px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-stone-700">
                          {item}
                        </span>
                      ))}
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-forest-900">
                        Open demo
                        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <footer className="px-4 pb-10 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-[1560px]">
          <div className="theme-shell flex flex-col gap-3 rounded-[1.5rem] border border-white/70 bg-white/75 px-6 py-5 shadow-soft backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
            <p className="font-medium tracking-[0.16em] text-forest-800">REUSE • REPAIR • REIMAGINE</p>
            <p className="text-sm text-stone-600">© 2026 Circular Finder, LLC All Rights Reserved</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
