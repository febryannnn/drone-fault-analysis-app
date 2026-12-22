"use client";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// "On this page": the active marker follows the section being read.
export function DocsToc({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((es) => { const v = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]; if (v) setActive(v.target.id); }, { rootMargin: "-90px 0px -65% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);
  return (
    <nav aria-label="On this page" className="hidden lg:block">
      <div className="sticky top-24">
        <div className="mb-3 text-xs font-medium text-muted-foreground">On this page</div>
        <ul className="border-l border-border">
          {items.map((i) => (
            <li key={i.id}>
              <a href={`#${i.id}`} className={cn("-ml-px block border-l-2 py-1.5 pl-3 text-sm transition-colors", active === i.id ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>{i.label}</a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
