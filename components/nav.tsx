"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS: { href: string; label: string; short?: string }[] = [
  { href: "/", label: "Home" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/documentation", label: "Documentation", short: "Docs" },
];

// Transparent with white text over the hero photo; turns into a white pill after scrolling or on other pages.
export function Nav() {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const clear = path === "/" && !scrolled;

  return (
    <header className="sticky top-3 z-40 px-3 md:px-5">
      <div className={cn("mx-auto flex h-14 max-w-[1180px] items-center gap-3 rounded-full px-3 transition-[background-color,box-shadow,color] duration-300 md:px-4",
        clear ? "bg-transparent text-white" : "bg-white/90 text-foreground shadow-[var(--shadow-lift)] backdrop-blur-md")}>
        <Link href="/" className="flex shrink-0 items-center gap-2 pl-1 text-sm font-bold tracking-tight">
          <span className={cn("grid size-7 place-items-center rounded-full text-[12px] font-bold", clear ? "bg-white text-primary" : "bg-primary text-primary-foreground")}>U</span>
          <span className="hidden sm:inline">UAV Fault</span>
        </Link>
        <nav className="mx-auto flex min-w-0 gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {ITEMS.map((i) => {
            const on = i.href === "/" ? path === "/" : path.startsWith(i.href);
            return (
              <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined}
                className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-sm transition-colors",
                  on ? (clear ? "bg-white/20 font-semibold" : "bg-[var(--pale)] font-semibold text-primary")
                     : (clear ? "text-white/80 hover:text-white" : "text-muted-foreground hover:text-foreground"))}>
                {i.short ? <><span className="sm:hidden">{i.short}</span><span className="hidden sm:inline">{i.label}</span></> : i.label}
              </Link>
            );
          })}
        </nav>
        <Link href="/dashboard" className={cn("hidden h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors sm:flex",
          clear ? "bg-white text-primary hover:bg-white/90" : "bg-primary text-primary-foreground hover:bg-[#162b63]")}>
          Start diagnosis <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </header>
  );
}
