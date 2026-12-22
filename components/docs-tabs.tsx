"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/documentation", label: "Guide" },
  { href: "/documentation/kinerja", label: "Research results" },
  { href: "/documentation/importance", label: "Feature importance" },
];

export function DocsTabs() {
  const path = usePathname();
  return (
    <div role="tablist" aria-label="Documentation sections" className="mb-10 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full bg-secondary p-1 shadow-[inset_0_0_0_1px_var(--hair)]">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} role="tab" aria-selected={path === t.href}
          className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all", path === t.href ? "bg-white text-foreground shadow-[var(--shadow-card)]" : "text-muted-foreground hover:text-foreground")}>{t.label}</Link>
      ))}
    </div>
  );
}
