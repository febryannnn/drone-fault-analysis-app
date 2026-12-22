"use client";
import { useState } from "react";
import type { Graph } from "@/lib/types";
import { GraphView } from "@/components/graph-view";
import { cn } from "@/lib/utils";

export type ShowcaseItem = { id: string; label: string; sub: string; graph: Graph };

// Segmented tabs of real example flights.
export function Showcase({ items }: { items: ShowcaseItem[] }) {
  const [i, setI] = useState(0);
  const cur = items[i];
  return (
    <div>
      <div role="tablist" aria-label="Example flights" className="mx-auto mb-5 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full bg-secondary p-1 shadow-[inset_0_0_0_1px_var(--hair)]">
        {items.map((it, k) => (
          <button key={it.id} role="tab" aria-selected={k === i} type="button" onClick={() => setI(k)}
            className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all", k === i ? "bg-white text-foreground shadow-[var(--shadow-card)]" : "text-muted-foreground hover:text-foreground")}>
            {it.label}
          </button>
        ))}
      </div>
      <div className="rounded-[28px] bg-white p-2 shadow-[var(--shadow-lift)] md:p-3">
        <GraphView graph={cur.graph} />
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">{cur.sub}</p>
    </div>
  );
}
