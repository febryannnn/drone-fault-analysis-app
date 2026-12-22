"use client";
import { useState } from "react";
import { CLASS_INFO, LABELS, type Label } from "@/lib/classes";
import type { DiagnoseWin, SensorData, SensorPanel } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WIN_S, ranges, fmtRange } from "@/components/fault-time";
import { cn } from "@/lib/utils";

const COLORS = ["#111f4d", "#4f7de0", "#d9772f"];

// Fault times and window counts, then the raw sensor values with the detected fault period shaded.
export function SensorView({ windows, label, tau, sensors, injected }: {
  windows: DiagnoseWin[]; label: Label; tau: number; sensors?: SensorData; injected?: [number, number];
}) {
  const ws = windows.filter((w) => !w.reference);
  const flagged = ws.map((w) => 1 - w.prob[0] >= tau);
  const nFault = flagged.filter(Boolean).length;
  const inSegment = ws.map((w) => !!w.in_fault_segment);
  const segment = ranges(ws, inSegment);
  const nSegment = inSegment.filter(Boolean).length;
  const fault = label !== "no-fault" && segment.length > 0;
  const available = LABELS.filter((l) => sensors?.groups[l]);
  const [pick, setPick] = useState<Label | null>(null);
  const shown = pick && sensors?.groups[pick] ? pick : sensors?.groups[label] ? label : available[0];
  const span = fault ? `${segment[0][0].toFixed(1)} to ${segment[segment.length - 1][1].toFixed(1)} s` : "None";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Fault period and sensor values</CardTitle>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {fault
            ? <>{CLASS_INFO[label].name} fault is detected from <b className="text-foreground">second {segment[0][0].toFixed(1)}</b> to <b className="text-foreground">second {segment[segment.length - 1][1].toFixed(1)}</b> after takeoff
              {segment.length > 1 && <> in {segment.length} separate periods ({segment.map(fmtRange).join(", ")})</>}.</>
            : <>No sustained fault was detected in this flight.</>}
          {" "}Of {ws.length} scored windows, <b className="text-foreground">{nFault} are detected as fault</b> and <b className="text-foreground">{ws.length - nFault} as normal</b>.
          {fault && nFault > nSegment && <> {nFault - nSegment} of the fault windows are isolated ones outside the fault period.</>}
          {" "}Each window is {WIN_S} s long and starts 1.6 s after the previous one, so the start and end are only accurate to a few seconds.
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat name="Fault period" value={span} />
          <Stat name="Windows detected as fault" value={String(nFault)} />
          <Stat name="Windows detected as normal" value={String(ws.length - nFault)} />
        </div>

        <FaultProbChart ws={ws} flagged={flagged} tau={tau} />

        {!sensors || !shown ? (
          <p className="rounded-xl bg-[var(--pale)] px-3 py-2 text-xs text-muted-foreground">No sensor values in this result. Upload the log again to see them; test flights store only normalised windows.</p>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {available.map((l) => (
                <button key={l} type="button" onClick={() => setPick(l)} aria-pressed={l === shown}
                  className={cn("rounded-full px-3 py-1 text-xs font-medium transition-colors", l === shown ? "bg-primary text-primary-foreground" : "bg-[var(--pale)] text-primary hover:bg-accent")}>
                  {CLASS_INFO[l].name}{l === label ? " (detected)" : ""}
                </button>
              ))}
            </div>
            {sensors.groups[shown]!.map((p) => <Chart key={p.title} panel={p} dt={sensors.dt} duration={sensors.duration_s} segment={fault ? segment : []} injected={injected} />)}
            <p className="text-xs text-muted-foreground">Shaded = detected fault period{injected ? " · dashed lines = fault injection recorded in the log (not read by the model)" : ""}. Values are 0.1 s averages in physical units.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// P(fault) = 1 − P(Normal) of every scored window as a line, each point labelled with its value (scrolls sideways on long flights).
function FaultProbChart({ ws, flagged, tau }: { ws: DiagnoseWin[]; flagged: boolean[]; tau: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const n = ws.length;
  if (!n) return null;
  const step = 40, left = 8, top = 22, H = 150;
  const W = Math.max(900, n * step + 2 * left);
  const gap = (W - 2 * left) / n;
  const x = (i: number) => left + gap * (i + 0.5);
  const y = (p: number) => top + (1 - p) * H;
  const p = ws.map((w) => 1 - w.prob[0]);
  const label = (v: number) => v.toFixed(2);
  return (
    <figure>
      <figcaption className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-xs">
        <span className="font-semibold">Fault probability per window <span className="font-normal text-muted-foreground">(0 to 1)</span></span>
        <span className="text-muted-foreground">filled point = detected as fault · dashed = {tau.toFixed(2)} threshold · bottom row = window start (s)</span>
      </figcaption>
      <div className="overflow-x-auto rounded-lg border">
        <svg width={W} height={top + H + 30} viewBox={`0 0 ${W} ${top + H + 30}`} className="block min-w-full" role="img" onPointerLeave={() => setHover(null)}
          aria-label={`Fault probability of ${n} windows: ${p.map((v, i) => `${ws[i].t.toFixed(1)} s ${label(v)}`).join(", ")}`}>
          <line x1={0} x2={W} y1={y(tau)} y2={y(tau)} stroke="var(--muted-foreground)" strokeDasharray="5 4" />
          <line x1={0} x2={W} y1={y(0)} y2={y(0)} stroke="var(--border)" />
          <polyline points={p.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" stroke="#111f4d" strokeWidth={2} />
          {p.map((v, i) => (
            <g key={ws[i].t}>
              <circle cx={x(i)} cy={y(v)} r={hover === i ? 6 : 4} fill={flagged[i] ? "#111f4d" : "#ffffff"} stroke="#111f4d" strokeWidth={1.5} />
              <text x={x(i)} y={y(v) - 9} textAnchor="middle" fontSize={11} fontWeight={flagged[i] ? 700 : 400} fill="var(--foreground)">{label(v)}</text>
              <text x={x(i)} y={top + H + 18} textAnchor="middle" fontSize={10} fill="var(--muted-foreground)">{ws[i].t.toFixed(0)}</text>
            </g>
          ))}
          {/* one full-height hit area per window, so the pointer does not have to land on the point */}
          {p.map((_, i) => <rect key={ws[i].t} x={x(i) - gap / 2} y={0} width={gap} height={top + H + 30} fill="transparent" onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)} />)}
          {hover !== null && hover < n && (() => {
            const t = ws[hover].t, first = Math.round(t * 10), bw = 196, bh = 66;
            const bx = Math.min(Math.max(x(hover) - bw / 2, 4), W - bw - 4);
            const by = p[hover] > 0.5 ? y(p[hover]) + 14 : y(p[hover]) - bh - 24;
            return (
              <g pointerEvents="none">
                <line x1={x(hover)} x2={x(hover)} y1={top} y2={y(0)} stroke="#4f7de0" strokeWidth={1} />
                <rect x={bx} y={by} width={bw} height={bh} rx={8} fill="#111f4d" />
                <g fill="#ffffff" fontSize={11}>
                  <text x={bx + 10} y={by + 19} fontWeight={700}>Second {t.toFixed(1)} – {(t + WIN_S).toFixed(1)}</text>
                  <text x={bx + 10} y={by + 37}>Timestep {first} – {first + 63} (10 Hz)</text>
                  <text x={bx + 10} y={by + 55}>P(fault) {p[hover].toFixed(3)} · {flagged[hover] ? "fault" : "normal"}</text>
                </g>
              </g>
            );
          })()}
        </svg>
      </div>
    </figure>
  );
}

function Stat({ name, value }: { name: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[var(--pale)] px-4 py-3">
      <div className="text-xs text-muted-foreground">{name}</div>
      <div className="tnum mt-0.5 text-2xl font-semibold tracking-tight text-primary">{value}</div>
    </div>
  );
}

function Chart({ panel, dt, duration, segment, injected }: { panel: SensorPanel; dt: number; duration: number; segment: [number, number][]; injected?: [number, number] }) {
  const [at, setAt] = useState<number | null>(null);
  const all = panel.series.flatMap((s) => s.v).filter((v): v is number => v !== null);
  let lo = Math.min(...all), hi = Math.max(...all);
  if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
  const W = 1000, H = 160, pad = 6;
  const x = (t: number) => (t / duration) * W;
  const y = (v: number) => H - pad - ((v - lo) / (hi - lo)) * (H - 2 * pad);
  const path = (v: (number | null)[]) => v.map((q, i) => (q === null ? "" : `${i === 0 || v[i - 1] === null ? "M" : "L"}${x((i + 0.5) * dt).toFixed(1)},${y(q).toFixed(1)}`)).join("");
  const i = at === null ? null : Math.min(panel.series[0].v.length - 1, Math.floor(at / dt));
  const num = (v: number) => (Math.abs(v) >= 100 ? v.toFixed(1) : v.toFixed(2));
  return (
    <figure>
      <figcaption className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-xs">
        <span className="font-semibold">{panel.title} <span className="font-normal text-muted-foreground">({panel.unit})</span></span>
        <span className="tnum flex flex-wrap items-center gap-3 text-muted-foreground">
          {at !== null && <span>t = {at.toFixed(1)} s</span>}
          {panel.series.map((s, k) => (
            <span key={s.name} className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full" style={{ background: COLORS[k] }} />{s.name}{i !== null && s.v[i] !== null ? ` ${num(s.v[i]!)}` : ""}</span>
          ))}
        </span>
      </figcaption>
      <div className="flex gap-2">
        <div className="tnum flex w-12 shrink-0 flex-col justify-between text-right text-[10px] text-muted-foreground"><span>{num(hi)}</span><span>{num(lo)}</span></div>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block h-40 min-w-0 flex-1 rounded-lg border" role="img" aria-label={`${panel.title} over ${duration.toFixed(0)} seconds`}
          onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * duration); }}
          onPointerLeave={() => setAt(null)}>
          {segment.map(([a, b]) => <rect key={a} x={x(a)} width={x(Math.min(b, duration)) - x(a)} y={0} height={H} fill="#4f7de0" fillOpacity={0.16} />)}
          {injected?.filter((t) => t >= 0 && t <= duration).map((t) => <line key={t} x1={x(t)} x2={x(t)} y1={0} y2={H} stroke="#a23b3b" strokeWidth={1.5} strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />)}
          {panel.series.map((s, k) => <path key={s.name} d={path(s.v)} fill="none" stroke={COLORS[k]} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />)}
          {at !== null && <line x1={x(at)} x2={x(at)} y1={0} y2={H} stroke="var(--muted-foreground)" strokeWidth={1} vectorEffect="non-scaling-stroke" />}
        </svg>
      </div>
      <div className="tnum ml-14 mt-1 flex justify-between text-[10px] text-muted-foreground"><span>0 s (takeoff)</span><span>{(duration / 2).toFixed(0)} s</span><span>{duration.toFixed(0)} s</span></div>
    </figure>
  );
}
