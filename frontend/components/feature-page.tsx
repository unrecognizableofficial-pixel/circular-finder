"use client";

import type { ReactNode } from "react";
import { usePlatform } from "@/components/platform-state";

export function FeaturePage({
  eyebrow,
  title,
  description,
  highlights,
  children
}: {
  eyebrow: string;
  title: string;
  description: string;
  highlights: string[];
  steps?: string[];
  actions?: Array<{ href: string; label: string }>;
  children?: ReactNode;
}) {
  const { accessibilityMode } = usePlatform();

  return (
    <section className="cf-page-stack">
      <div
        className={[
          "theme-shell rounded-[1.5rem] border border-white/70 bg-gradient-to-br from-sage-100/90 via-white to-sand-100/90 shadow-soft",
          accessibilityMode ? "p-7 sm:p-9" : "p-6 sm:p-8"
        ].join(" ")}
      >
        <p className="cf-eyebrow tracking-[0.24em]">{eyebrow}</p>
        <h1 className={["mt-3 font-semibold tracking-tight text-stone-900", accessibilityMode ? "text-4xl sm:text-5xl" : "text-3xl sm:text-4xl"].join(" ")}>{title}</h1>
        <p className={["mt-4 max-w-3xl text-stone-600", accessibilityMode ? "text-base leading-8 sm:text-lg" : "text-sm leading-7 sm:text-base"].join(" ")}>{description}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {highlights.map((item) => (
            <span key={item} className="cf-chip bg-white/80 py-2 text-forest-800 shadow-sm">
              {item}
            </span>
          ))}
        </div>
      </div>

      {children}
    </section>
  );
}
