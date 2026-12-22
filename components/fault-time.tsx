import { CLASS_INFO, pct, LABELS, type Label } from "@/lib/classes";
import type { DiagnoseWin } from "@/lib/types";

export const WIN_S = 6.4;
const NF: Label = "no-fault";

// Consecutive windows that hit are merged into one time range: [first window start, last window start + 6.4 s].
export function ranges(ws: DiagnoseWin[], hit: boolean[]) {
  const out: [number, number][] = [];
  hit.forEach((h, i) => {
    if (!h) return;
    if (i > 0 && hit[i - 1]) out[out.length - 1][1] = ws[i].t + WIN_S;
    else out.push([ws[i].t, ws[i].t + WIN_S]);
  });
  return out;
}

export const fmtRange = (r: [number, number]) => `${r[0].toFixed(1)}–${r[1].toFixed(1)} s`;

// When the predicted fault shows up in the flight, plus a small bar chart of its probability per window.
// For a Normal prediction the bars show P(fault) = 1 − P(Normal) instead.
export function FaultTime({ windows, label }: { windows: DiagnoseWin[]; label: Label }) {
  const ws = windows.filter((w) => !w.reference);
  if (!ws.length) return null;
  const fault = label !== NF;
  const ci = LABELS.indexOf(label);
  const series = ws.map((w) => (fault ? w.prob[ci] : 1 - w.prob[0]));
  // With the server rule, the fault windows are the ones in the fault segment; otherwise the windows whose top class matches.
  const ruled = ws.some((w) => w.in_fault_segment !== undefined);
  const hit = ws.map((w) => (fault ? (ruled ? !!w.in_fault_segment : w.pred === label) : w.pred !== NF));
  const rs = ranges(ws, hit);
  const n = hit.filter(Boolean).length;

  // For a Normal flight, name the fault class that tops the most windows (if any).
  let lean: Label | null = null;
  if (!fault && n) {
    const c = new Map<Label, number>();
    ws.forEach((w, i) => hit[i] && c.set(w.pred, (c.get(w.pred) ?? 0) + 1));
    lean = [...c.entries()].sort((a, b) => b[1] - a[1])[0][0];
  }
  const shown = rs.slice(0, 3);
  const more = rs.length - shown.length;

  return (
    <div className="space-y-2 border-t pt-3 text-xs">
      <div className="font-medium">
        {fault ? <>{CLASS_INFO[label].name} fault detected at</> : n ? <>{ruled ? "No sustained fault segment · isolated windows leaning" : "Fault-leaning windows"} ({CLASS_INFO[lean!].name})</> : <>No fault in any window</>}
      </div>
      {n > 0 && (
        <div className="tnum flex flex-wrap items-center gap-1.5">
          {shown.map((r) => <span key={r[0]} className="rounded-full bg-[var(--pale)] px-2.5 py-0.5 font-semibold text-primary">{fmtRange(r)}</span>)}
          {more > 0 && <span className="text-muted-foreground">+{more} more</span>}
          <span className="text-muted-foreground">· {n} of {ws.length} windows</span>
        </div>
      )}
      <Bars ws={ws} series={series} hit={hit} name={fault ? `P(${CLASS_INFO[label].name})` : "P(fault)"} />
    </div>
  );
}

function Bars({ ws, series, hit, name }: { ws: DiagnoseWin[]; series: number[]; hit: boolean[]; name: string }) {
  const n = ws.length;
  const H = 40;
  // Bars sit at each window's real start time (stride 1.6 s), so gaps in the log stay visible.
  const t0 = ws[0].t, t1 = ws[n - 1].t + 1.6, bw = 1.6 * 0.76;
  return (
    <figure className="pt-1">
      <svg viewBox={`${t0} 0 ${t1 - t0} ${H}`} preserveAspectRatio="none" className="block h-12 w-full" role="img"
        aria-label={`${name} per window, from ${ws[0].t.toFixed(1)} s to ${(ws[n - 1].t + WIN_S).toFixed(1)} s`}>
        <line x1={t0} x2={t1} y1={H / 2} y2={H / 2} stroke="var(--muted-foreground)" strokeOpacity={0.5} strokeWidth={0.6}
          strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />
        {series.map((p, i) => {
          const h = Math.max(p * H, 0.8);
          return (
            <rect key={i} x={ws[i].t + 0.19} width={bw} y={H - h} height={h} rx={0.25}
              fill={hit[i] ? "var(--primary)" : "color-mix(in oklab, var(--primary) 22%, var(--background))"}>
              <title>{`t = ${ws[i].t.toFixed(1)} s · ${name} ${pct(p)}`}</title>
            </rect>
          );
        })}
      </svg>
      <figcaption className="tnum mt-1 flex justify-between text-[10px] text-muted-foreground">
        <span>{ws[0].t.toFixed(0)} s</span>
        <span>{name} per window · dashed = 50%</span>
        <span>{(ws[n - 1].t + WIN_S).toFixed(0)} s</span>
      </figcaption>
    </figure>
  );
}
