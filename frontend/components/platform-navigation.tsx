"use client";

import type { ComponentType } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, LockKeyhole, MapPinned, ScanLine, Settings2, Shirt, ShoppingBag } from "lucide-react";
import { usePlatform } from "@/components/platform-state";
import type { DemoCapability } from "@/lib/roles";

type NavItem = {
  label: string;
  href: string;
  capability: DemoCapability;
  icon: ComponentType<{ className?: string }>;
};

const navItems: NavItem[] = [
  { label: "Home", href: "/dashboard", capability: "analytics.role", icon: BarChart3 },
  { label: "Scan", href: "/scanner", capability: "scanner.use", icon: ScanLine },
  { label: "Style", href: "/styling", capability: "style.use", icon: Shirt },
  { label: "Shop", href: "/marketplace", capability: "marketplace.browse", icon: ShoppingBag },
  { label: "Suppliers", href: "/suppliers", capability: "supplier.view", icon: MapPinned },
  { label: "Settings", href: "/settings", capability: "settings.access", icon: Settings2 }
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function PlatformNavigation({ hideDesktop = false }: { hideDesktop?: boolean }) {
  const pathname = usePathname();
  const { canAccess } = usePlatform();

  return (
    <>
      <aside className={hideDesktop ? "hidden" : "hidden lg:block lg:px-6 lg:py-6 xl:px-7"}>
        <div className="lg:sticky lg:top-6 lg:h-fit">
          <div className="flex flex-col gap-6">
            <div className="theme-shell rounded-[1.5rem] border border-white/70 bg-gradient-to-br from-stone-950 via-forest-900 to-sage-700 px-5 py-6 text-white shadow-[0_24px_60px_-36px_rgba(10,30,18,0.72)]">
              <p className="text-[11px] uppercase tracking-[0.24em] text-white/68">Circular Finder</p>
              <h1 className="mt-4 text-[2rem] font-semibold tracking-tight">Scan. Fit. Impact.</h1>
            </div>

            <nav aria-label="Primary tools" className="space-y-3">
              {navItems.map((item) => {
                const active = isActive(pathname, item.href);
                const allowed = canAccess(item.capability);
                const Icon = item.icon;
                const className = [
                  "theme-shell group flex h-[4.5rem] items-center justify-between gap-4 rounded-[1.25rem] border px-4 transition",
                  !allowed
                    ? "cursor-not-allowed border-stone-200 bg-stone-100 text-stone-400 opacity-60"
                    : active
                    ? "border-forest-900/15 bg-forest-900 text-white shadow-[0_18px_36px_-24px_rgba(15,62,39,0.78)] ring-1 ring-emerald-300/18"
                    : "border-stone-200/80 bg-white/78 text-stone-700 shadow-[0_12px_30px_-28px_rgba(24,24,24,0.18)] hover:border-forest-900/8 hover:bg-white hover:shadow-[0_14px_32px_-28px_rgba(24,24,24,0.2)]"
                ].join(" ");

                const content = (
                  <>
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span
                        className={[
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-[1rem] border transition",
                          active ? "border-white/12 bg-white/10 text-white" : "border-stone-200/80 bg-sand-50 text-forest-900"
                        ].join(" ")}
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <span className="truncate text-[13px] font-medium tracking-tight">{item.label}</span>
                    </div>
                    {allowed ? (
                      <span
                        className={[
                          "h-2.5 w-2.5 shrink-0 rounded-full transition",
                          active ? "bg-white shadow-[0_0_0_4px_rgba(255,255,255,0.12)]" : "bg-stone-300/70 group-hover:bg-emerald-400/70"
                        ].join(" ")}
                      />
                    ) : <LockKeyhole aria-hidden="true" className="h-4 w-4 shrink-0 text-stone-400" />}
                  </>
                );

                if (!allowed) {
                  return (
                    <div key={item.href} className={className} aria-disabled="true">
                      {content}
                    </div>
                  );
                }

                return (
                  <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={className}>
                    {content}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </aside>

      <nav
        aria-label="Primary mobile"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/60 bg-white/90 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 backdrop-blur-xl lg:hidden"
      >
        <ul className="grid grid-cols-6 gap-1">
          {navItems.map((item) => {
            const active = isActive(pathname, item.href);
            const allowed = canAccess(item.capability);
            const Icon = item.icon;

            return (
              <li key={item.href}>
                {allowed ? (
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={[
                      "flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-center transition",
                      active ? "bg-forest-900 text-white" : "text-stone-500 hover:bg-sand-50 hover:text-stone-900"
                    ].join(" ")}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="text-[11px] font-medium leading-tight">{item.label}</span>
                  </Link>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-center text-stone-300" aria-disabled="true">
                    <Icon className="h-5 w-5" />
                    <span className="text-[11px] font-medium leading-tight">{item.label}</span>
                    <LockKeyhole aria-hidden="true" className="h-3 w-3" />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
