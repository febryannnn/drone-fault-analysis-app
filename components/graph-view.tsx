"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minus, Plus } from "lucide-react";
import type { GEdge, Graph } from "@/lib/types";
import { groupGraph } from "@/lib/group-graph";
import { cn } from "@/lib/utils";

// Warna relasi mengikuti tampilan Neo4j pada contoh: akar hijau, DAMAGE oranye, LOCK merah, NOISE kuning, DRIFT biru muda.
export const REL_STYLE: Record<string, { color: string; name: string; desc: string; dash?: string }> = {
  ROOT_CAUSE: { color: "#7fd1a0", name: "Root (ROOT_CAUSE)", desc: "Suspected root node; its fault type is recorded too" },
  DAMAGE_FAULT: { color: "#f0935f", name: "Damage", desc: "Extreme or broken values" },
  LOCK_FAULT: { color: "#ef4a3d", name: "Lock (freezing)", desc: "Frozen signal" },
  NOISE_FAULT: { color: "#f3c451", name: "Noise", desc: "Fast variability rises" },
  DRIFT_FAULT: { color: "#62b9e6", name: "Drift", desc: "Monotonic trend" },
  BIAS_FAULT: { color: "#a58bfa", name: "Bias", desc: "Constant level offset" },
  GAIN_FAULT: { color: "#f27db5", name: "Calibration error (gain)", desc: "Wrong sensor scale; amplitude grows" },
  INDICATED_FAULT: { color: "#4d8dff", name: "Propagation (INDICATED_FAULT)", desc: "Path on the correlation graph; dashed = fails the timing/TE-direction check" },
};

type P = { x: number; y: number };
const r1 = (n: number) => Math.round(n * 10) / 10;   // bulatkan agar render server dan browser identik
// On the canvas each edge shows only its relation type (e.g. "BIAS FAULT"); the numbers stay in the details and the text table below.
const edgeText = (e: GEdge) => e.text ?? (e.type === "GAIN_FAULT" ? "CALIBRATION FAULT" : e.type.replace(/_/g, " "));
const short = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
// Group names wrap on words into at most two lines.
function groupLines(name: string): [string, string] {
  const w = name.split(" "); let a = "";
  while (w.length && (a + " " + w[0]).trim().length <= 13) a = (a + " " + w.shift()).trim();
  return [a || short(w.shift() ?? "", 13), short(w.join(" "), 13)];
}
function nodeLines(name: string): [string, string] {
  const [a, ...b] = name.split("__");
  return [short(a.replace(/_/g, " "), 14), short((b.join("__") || "").replace(/_/g, " "), 14)];
}

// Group view: few nodes, so every group sits on one ring around the flight, root group at the top,
// groups typed directly by the flight next, chain-only groups after them.
function ringLayout(g: Graph) {
  const pos = new Map<number | "flight", P>([["flight", { x: 0, y: 0 }]]);
  const direct = new Set(g.edges.filter((e) => e.from === "flight").map((e) => e.to));
  const ids = g.nodes.filter((n) => n.kind !== "flight").map((n) => n.id as number)
    .sort((a, b) => Number(b === g.root) - Number(a === g.root) || Number(direct.has(b)) - Number(direct.has(a)) || a - b);
  const R = Math.max(240, (ids.length * 120) / (2 * Math.PI));
  ids.forEach((id, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(ids.length, 1);
    pos.set(id, { x: r1(R * Math.cos(a)), y: r1(R * Math.sin(a)) });
  });
  return pos;
}

function layout(g: Graph) {
  const pos = new Map<number | "flight", P>([["flight", { x: 0, y: 0 }]]);
  const direct = g.edges.filter((e) => e.from === "flight").map((e) => e.to);
  const R1 = 235, R2 = 385;
  const nd = direct.length;
  const ang = new Map<number, number>();
  direct.forEach((id, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(nd, 1);
    ang.set(id, a); pos.set(id, { x: R1 * Math.cos(a), y: R1 * Math.sin(a) });
  });
  // node yang hanya muncul di rantai: di luar cincin, searah induknya
  const children = new Map<number, number[]>();
  for (const e of g.edges) if (e.from !== "flight" && !pos.has(e.to) && typeof e.from === "number") {
    if (!children.get(e.from)?.includes(e.to)) children.set(e.from, [...(children.get(e.from) ?? []), e.to]);
  }
  let guard = 0;
  while (children.size && guard++ < 6) {
    for (const [p, cs] of [...children]) {
      if (!pos.has(p)) continue;
      const pa = ang.get(p) ?? Math.atan2(pos.get(p)!.y, pos.get(p)!.x);
      const base = (ang.has(p) ? R2 : R2 + 130);
      cs.filter((c) => !pos.has(c)).forEach((c, i, arr) => {
        const a = pa + (i - (arr.length - 1) / 2) * 0.2;
        ang.set(c, a); pos.set(c, { x: base * Math.cos(a), y: base * Math.sin(a) });
      });
      children.delete(p);
    }
  }
  // longgarkan tumpang tindih untuk node di luar cincin pertama
  const fixed = new Set<number | "flight">(["flight", ...direct]);
  const ids = [...pos.keys()];
  for (let it = 0; it < 80; it++) {
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = pos.get(ids[i])!, b = pos.get(ids[j])!;
      let dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || 0.01, min = 104;
      if (d >= min) continue;
      dx /= d; dy /= d; const push = (min - d) / 2;
      const fa = fixed.has(ids[i]), fb = fixed.has(ids[j]);
      if (!fa) { a.x -= dx * (fb ? push * 2 : push); a.y -= dy * (fb ? push * 2 : push); }
      if (!fb) { b.x += dx * (fa ? push * 2 : push); b.y += dy * (fa ? push * 2 : push); }
    }
  }
  for (const p of pos.values()) { p.x = r1(p.x); p.y = r1(p.y); }
  for (const n of g.nodes) if (!pos.has(n.id as number)) pos.set(n.id as number, { x: 0, y: R2 + 150 });
  return pos;
}

// Two views of the same diagnosis: every sensor node, or sensors merged into their groups (grouping_nodes).
export function GraphView({ graph, className }: { graph: Graph; className?: string }) {
  const [mode, setMode] = useState<"sensors" | "groups">("sensors");
  const grouped = useMemo(() => groupGraph(graph), [graph]);
  const nSensors = graph.nodes.filter((n) => n.kind === "sensor").length;
  const nGroups = grouped.nodes.filter((n) => n.kind === "group").length;
  return (
    <div className={cn("space-y-3", className)}>
      <div className="inline-flex rounded-full bg-secondary p-1 text-sm shadow-[inset_0_0_0_1px_var(--hair)]" role="tablist" aria-label="Graph view">
        {([["sensors", "All sensors", nSensors], ["groups", "Sensor groups", nGroups]] as const).map(([k, l, n]) => (
          <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => setMode(k)}
            className={cn("rounded-full px-3.5 py-1.5 font-medium transition-all", mode === k ? "bg-white text-foreground shadow-[var(--shadow-card)]" : "text-muted-foreground hover:text-foreground")}>
            {l} <span className="tnum text-xs text-muted-foreground">{n}</span>
          </button>
        ))}
      </div>
      <GraphCanvas key={mode} graph={mode === "groups" ? grouped : graph} grouped={mode === "groups"} />
    </div>
  );
}

function GraphCanvas({ graph, grouped }: { graph: Graph; grouped: boolean }) {
  const base = useMemo(() => (grouped ? ringLayout(graph) : layout(graph)), [graph, grouped]);
  // Positions of nodes the user has dragged; reset when the graph changes.
  const [moved, setMoved] = useState<Map<number | "flight", P>>(new Map());
  useEffect(() => setMoved(new Map()), [graph]);
  const pos = useMemo(() => { const m = new Map(base); for (const [k, v] of moved) m.set(k, v); return m; }, [base, moved]);
  const scene = useRef<SVGGElement>(null);
  const nodeDrag = useRef<{ id: number | "flight"; dx: number; dy: number; sx: number; sy: number; far: boolean } | null>(null);
  const justDragged = useRef(false);
  // Screen point -> layout coordinates, exact under zoom, pan and the SVG's aspect scaling.
  const toScene = (cx: number, cy: number): P => {
    const m = scene.current?.getScreenCTM(); if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(cx, cy).matrixTransform(m.inverse()); return { x: p.x, y: p.y };
  };
  const nodeById = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n] as const)), [graph]);
  const [hover, setHover] = useState<number | "flight" | null>(null);
  const [sel, setSel] = useState<number | "flight" | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<P>({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  const xs = [...base.values()].map((p) => p.x), ys = [...base.values()].map((p) => p.y);
  const pad = 70;
  const minX = r1(Math.min(...xs) - pad), maxX = r1(Math.max(...xs) + pad), minY = r1(Math.min(...ys) - pad), maxY = r1(Math.max(...ys) + pad);
  const W = maxX - minX, H = maxY - minY;
  const active = hover ?? sel;
  const linked = useMemo(() => {
    if (active === null) return null;
    const s = new Set<number | "flight">([active]);
    for (const e of graph.edges) { if (e.from === active) s.add(e.to); if (e.to === active) s.add(e.from); }
    return s;
  }, [active, graph]);
  const types = [...new Set(graph.edges.map((e) => e.type))];
  const selNode = sel !== null ? nodeById.get(sel) : undefined;
  const selEdges = sel !== null ? graph.edges.filter((e) => e.from === sel || e.to === sel) : [];

  const edgePath = (e: GEdge) => {
    const a = pos.get(e.from)!, b = pos.get(e.to)!;
    const ra = e.from === "flight" ? 56 : 44, rb = 44;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    const ux = dx / d, uy = dy / d;
    const x1 = a.x + ux * ra, y1 = a.y + uy * ra, x2 = b.x - ux * (rb + 5), y2 = b.y - uy * (rb + 5);
    const curved = e.from !== "flight";
    const mx = (x1 + x2) / 2 - uy * (curved ? d * 0.12 : 0), my = (y1 + y2) / 2 + ux * (curved ? d * 0.12 : 0);
    const R = [x1, y1, x2, y2, mx, my].map(r1);
    const [a1, b1, a2, b2, m1, m2] = R;
    return { d: curved ? `M${a1},${b1} Q${m1},${m2} ${a2},${b2}` : `M${a1},${b1} L${a2},${b2}`, lx: curved ? m1 : r1((a1 + a2) / 2), ly: curved ? m2 : r1((b1 + b2) / 2), ang: r1((Math.atan2(b2 - b1, a2 - a1) * 180) / Math.PI) };
  };

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-[20px] bg-[#0b1630]">
        <div className="absolute right-3 top-3 z-10 flex gap-1 rounded-lg border border-white/15 bg-[#12204a]/90 p-1 text-white">
          <button type="button" aria-label="Zoom in" className="grid size-8 place-items-center rounded-md hover:bg-white/10" onClick={() => setZoom((z) => Math.min(3, z * 1.25))}><Plus className="size-4" /></button>
          <button type="button" aria-label="Zoom out" className="grid size-8 place-items-center rounded-md hover:bg-white/10" onClick={() => setZoom((z) => Math.max(0.5, z / 1.25))}><Minus className="size-4" /></button>
          <button type="button" aria-label="Reset view" className="grid size-8 place-items-center rounded-md hover:bg-white/10" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); setMoved(new Map()); }}><Maximize2 className="size-4" /></button>
        </div>
        <svg viewBox={`${minX} ${minY} ${W} ${H}`} className="block h-[560px] w-full cursor-grab touch-none select-none active:cursor-grabbing md:h-[640px]"
          role="img" aria-label="Diagnosis graph: root, fault types, and propagation chain"
          onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y }; (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { if (!drag.current) return; const k = W / (e.currentTarget as SVGSVGElement).clientWidth / zoom; setPan({ x: drag.current.px + (e.clientX - drag.current.x) * k, y: drag.current.py + (e.clientY - drag.current.y) * k }); }}
          onPointerUp={() => (drag.current = null)} onClick={(e) => { if (e.target === e.currentTarget) setSel(null); }}>
          <defs>
            {Object.entries(REL_STYLE).map(([k, v]) => (
              <marker key={k} id={`ar-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill={v.color} /></marker>
            ))}
          </defs>
          <g ref={scene} transform={`translate(${(minX + maxX) / 2} ${(minY + maxY) / 2}) scale(${zoom}) translate(${-(minX + maxX) / 2 + pan.x} ${-(minY + maxY) / 2 + pan.y})`}>
            {graph.edges.map((e, i) => {
              const st = REL_STYLE[e.type] ?? REL_STYLE.INDICATED_FAULT, p = edgePath(e);
              const dim = linked && !(linked.has(e.from) && linked.has(e.to));
              const flip = p.ang > 90 || p.ang < -90;
              return (
                <g key={i} opacity={dim ? 0.12 : 1} style={{ transition: "opacity .15s" }}>
                  <path d={p.d} fill="none" stroke={st.color} strokeWidth={e.type === "ROOT_CAUSE" ? 4 : e.type === "INDICATED_FAULT" ? 2 : 3}
                    strokeDasharray={e.type === "INDICATED_FAULT" && e.penuh === false ? "7 5" : undefined} markerEnd={`url(#ar-${e.type})`} />
                  <text transform={`translate(${p.lx} ${p.ly}) rotate(${flip ? p.ang + 180 : p.ang})`} textAnchor="middle" dy={-5} fontSize={12} fill="#d6def5"
                    stroke="#0b1630" strokeWidth={3} paintOrder="stroke">{edgeText(e)}</text>
                </g>
              );
            })}
            {graph.nodes.map((n) => {
              const p = pos.get(n.id)!; const isF = n.kind === "flight", isG = n.kind === "group"; const dim = linked && !linked.has(n.id);
              const [l1, l2] = isF ? [n.name, ""] : isG ? groupLines(n.name) : nodeLines(n.name);
              return (
                <g key={String(n.id)} transform={`translate(${p.x} ${p.y})`} opacity={dim ? 0.2 : 1} style={{ cursor: "pointer", transition: "opacity .15s" }}
                  onPointerEnter={() => setHover(n.id)} onPointerLeave={() => setHover(null)}
                  onPointerDown={(ev) => { ev.stopPropagation(); const q = toScene(ev.clientX, ev.clientY); nodeDrag.current = { id: n.id, dx: p.x - q.x, dy: p.y - q.y, sx: ev.clientX, sy: ev.clientY, far: false }; (ev.currentTarget as SVGGElement).setPointerCapture(ev.pointerId); }}
                  onPointerMove={(ev) => {
                    const d = nodeDrag.current; if (!d || d.id !== n.id) return;
                    if (!d.far && Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) < 4) return;
                    d.far = true; const q = toScene(ev.clientX, ev.clientY);
                    setMoved((m) => new Map(m).set(n.id, { x: q.x + d.dx, y: q.y + d.dy }));
                  }}
                  onPointerUp={() => { justDragged.current = !!nodeDrag.current?.far; nodeDrag.current = null; }}
                  onClick={(ev) => { ev.stopPropagation(); if (justDragged.current) { justDragged.current = false; return; } setSel((s) => (s === n.id ? null : n.id)); }}>
                  <circle r={isF ? 56 : 44} fill={isF ? "#a3d6b6" : isG ? "#cfdcff" : "#f3d3f7"} stroke={sel === n.id ? "#ffffff" : isF ? "#6fb58b" : isG ? "#8faaf0" : "#d9a9e3"} strokeWidth={sel === n.id ? 4 : 2} />
                  <title>{n.name}</title>
                  {isF ? (
                    <text textAnchor="middle" fontSize={13} fontWeight={600} fill="#0f2a1f"><tspan x={0} dy={-2}>Flight</tspan><tspan x={0} dy={16}>{short(n.name, 14)}</tspan></text>
                  ) : isG ? (
                    <text textAnchor="middle" fill="#10234f">
                      <tspan x={0} dy={l2 ? -9 : -3} fontSize={11.5} fontWeight={600}>{l1}</tspan>{l2 && <tspan x={0} dy={13} fontSize={11.5} fontWeight={600}>{l2}</tspan>}
                      <tspan x={0} dy={15} fontSize={10} fill="#3b4f86">{n.members?.length} sensor{n.members?.length === 1 ? "" : "s"}</tspan>
                    </text>
                  ) : (
                    <text textAnchor="middle" fontSize={11} fill="#2b1236" fontWeight={500}><tspan x={0} dy={l2 ? -3 : 4}>{l1}</tspan>{l2 && <tspan x={0} dy={13}>{l2}</tspan>}</text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
        {types.map((t) => {
          const st = REL_STYLE[t]; if (!st) return null;
          return (
            <span key={t} className="inline-flex items-center gap-2" title={st.desc}>
              <svg width="30" height="8"><line x1="0" y1="4" x2="30" y2="4" stroke={st.color} strokeWidth={3} strokeDasharray={t === "INDICATED_FAULT" ? "7 5" : undefined} /></svg>
              <span className="text-muted-foreground">{st.name}</span>
            </span>
          );
        })}
        <span className="text-muted-foreground">· Drag a node to move it, drag the background to pan, click a node for details.{grouped && " In group view, propagation inside one group is counted on the node, not drawn."}</span>
      </div>

      {selNode && selNode.kind === "group" && (
        <div className="rounded-lg border bg-card p-4 text-sm">
          <div className="font-semibold text-primary">{selNode.name}</div>
          <dl className="mt-2 grid gap-x-6 gap-y-1 text-xs sm:grid-cols-4">
            <div><dt className="text-muted-foreground">Sensors in this diagnosis</dt><dd className="tnum font-medium">{selNode.members?.length}</dd></div>
            <div><dt className="text-muted-foreground">Highest mean z-score</dt><dd className="tnum font-medium">{selNode.z?.toFixed(1)}</dd></div>
            <div><dt className="text-muted-foreground">Earliest deviation</dt><dd className="tnum font-medium">{selNode.onset_s != null ? `${selNode.onset_s} s` : "—"}</dd></div>
            <div><dt className="text-muted-foreground">Propagation links inside</dt><dd className="tnum font-medium">{selNode.intra ?? 0}</dd></div>
          </dl>
          <ul className="mt-3 grid gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
            {selNode.members?.map((m) => (
              <li key={m.name} className="tnum flex justify-between gap-3"><span className="truncate">{m.name}{m.sub && <span className="text-muted-foreground"> · {m.sub}</span>}</span><span className="shrink-0 text-muted-foreground">z {m.z?.toFixed(1) ?? "—"}</span></li>
            ))}
          </ul>
          {selEdges.length > 0 && (
            <ul className="mt-3 space-y-1 border-t pt-2 text-xs text-muted-foreground">
              {selEdges.map((e, i) => <li key={i}><b className="text-foreground">{REL_STYLE[e.type]?.name ?? e.type}</b> · {e.from === "flight" ? "" : `${nodeById.get(e.from)?.name} → ${nodeById.get(e.to)?.name} · `}{e.label}</li>)}
            </ul>
          )}
        </div>
      )}

      {selNode && selNode.kind === "sensor" && (
        <div className="rounded-lg border bg-card p-4 text-sm">
          <div className="font-semibold text-primary">{selNode.name}</div>
          <dl className="mt-2 grid gap-x-6 gap-y-1 text-xs sm:grid-cols-4">
            <div><dt className="text-muted-foreground">Topic</dt><dd className="font-medium">{selNode.topic}</dd></div>
            <div><dt className="text-muted-foreground">Mean z-score</dt><dd className="tnum font-medium">{selNode.z?.toFixed(1)}</dd></div>
            <div><dt className="text-muted-foreground">Fault windows flagging it</dt><dd className="tnum font-medium">{selNode.frac !== undefined ? `${Math.round(selNode.frac * 100)}%` : "—"}</dd></div>
            <div><dt className="text-muted-foreground">Deviation starts</dt><dd className="tnum font-medium">{selNode.onset_s != null ? `${selNode.onset_s} s` : "—"}</dd></div>
          </dl>
          {selEdges.length > 0 && (
            <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
              {selEdges.map((e, i) => <li key={i}><b className="text-foreground">{REL_STYLE[e.type]?.name ?? e.type}</b> · {e.label}{e.from !== "flight" && e.penuh === false ? " · fails timing/TE direction" : ""}</li>)}
            </ul>
          )}
        </div>
      )}

      <details className="rounded-lg border bg-card text-sm">
        <summary className="cursor-pointer px-4 py-2.5 font-medium">Relations as text ({graph.edges.length})</summary>
        <div className="overflow-x-auto px-4 pb-3">
          <table className="w-full min-w-[560px] text-xs">
            <thead><tr className="text-left text-muted-foreground"><th className="py-1 pr-3 font-medium">From</th><th className="pr-3 font-medium">Relation</th><th className="pr-3 font-medium">To</th><th className="font-medium">Details</th></tr></thead>
            <tbody>
              {graph.edges.map((e, i) => (
                <tr key={i} className="border-t"><td className="py-1 pr-3">{e.from === "flight" ? "Flight" : nodeById.get(e.from)?.name}</td><td className="pr-3 font-medium">{REL_STYLE[e.type]?.name ?? e.type}</td><td className="pr-3">{nodeById.get(e.to)?.name}</td><td className="tnum">{e.label}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
