"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, Leaf, LockKeyhole, UserRound, Users } from "lucide-react";
import { usePlatform } from "@/components/platform-state";
import { canAccessAny } from "@/lib/role-access";
import type { DemoCapability } from "@/lib/roles";

const tabs = [
  { label: "Profile", href: "/profile", icon: UserRound, capabilities: [] as DemoCapability[] },
  { label: "Rewards", href: "/impact", icon: Award, capabilities: ["analytics.role"] as DemoCapability[] },
  { label: "Community", href: "/feed", icon: Users, capabilities: ["social.grow", "social.publish", "social.moderate"] as DemoCapability[] },
  { label: "Sustainability", href: "/sustainability", icon: Leaf, capabilities: ["analytics.role"] as DemoCapability[] },
];

export default function GlobalNavigation() {
  const pathname = usePathname();
  const { canAccess, selectedRole } = usePlatform();

  return (
    <nav className="flex flex-wrap items-center gap-2" aria-label="Global sections">
      {tabs.map((tab) => {
        const tabPath = tab.href.split("#")[0];
        const active = pathname === tabPath || pathname.startsWith(`${tabPath}/`);
        const allowed = tab.capabilities.length === 0 || canAccessAny(canAccess, tab.capabilities);
        const Icon = tab.icon;
        const className = [
          "group relative inline-flex min-h-11 items-center gap-2 overflow-hidden rounded-full px-5 py-2.5 text-sm font-medium transition duration-300",
          active && allowed
            ? "bg-forest-900 text-white shadow-soft"
            : allowed
              ? "border border-white/60 bg-white/70 text-stone-700 backdrop-blur hover:-translate-y-0.5 hover:bg-white"
              : "cursor-not-allowed border border-stone-200 bg-stone-100 text-stone-400"
        ].join(" ");

        if (!allowed) {
          return (
            <span key={tab.href} aria-disabled="true" title={`${selectedRole?.label ?? "This role"} does not have access to ${tab.label}.`} className={className}>
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              <LockKeyhole aria-hidden="true" className="h-3.5 w-3.5" />
            </span>
          );
        }

        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={className}
          >
            <Icon className="h-4 w-4" />
            <span className="relative z-10">{tab.label}</span>
            {!active ? (
              <span className="absolute inset-0 bg-gradient-to-r from-sage-100/0 via-sage-100/70 to-sand-100/0 opacity-0 transition group-hover:opacity-100" />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
