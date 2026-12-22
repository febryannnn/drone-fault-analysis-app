"use client";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, FileUp, FlaskConical, Loader2, Upload, X } from "lucide-react";
import { CLASS_INFO, LABELS, pct, type Label } from "@/lib/classes";
import type { DemoItem, DiagnoseWin, Diagnosis, FaultSegment, FlightRule, Graph, Meta, ModelInfo, Prediction, SensorData, System } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { TooltipProvider } from "@/components/ui/tooltip";
import { GraphView } from "@/components/graph-view";
import { FaultTime } from "@/components/fault-time";
import { SensorView } from "@/components/sensor-view";
import { Field, Kv, ProbBar } from "@/components/bits";
import { Note } from "@/components/page-head";
import { cn } from "@/lib/utils";

type View = {
  label: Label; nWindows: number; prob: Record<Label, number>;
  windows: DiagnoseWin[]; onset: number | null; graph?: Graph; warnings: string[]; model: ModelInfo;
  sensors?: SensorData; injected?: [number, number];
  info: [string, string][]; truth?: { label: Label | null; text: string; note: string };
  rule?: { name: string; legacy: Label; basis: FlightRule["prob_basis"]; segment: FaultSegment | null; fraction?: number; runMeanPf?: number | null };
};
// Decision-rule details for the card; absent when the server runs the research rule over all windows.
function ruleOf(f: FlightRule & { decision_rule: string }, segment?: FaultSegment | null): View["rule"] {
  return f.legacy_label ? { name: f.decision_rule, legacy: f.legacy_label, basis: f.prob_basis, segment: segment ?? null, fraction: f.fault_fraction, runMeanPf: f.run_mean_pf } : undefined;
}
type Phase = "idle" | "token" | "upload" | "process";

function fromUpload(r: Diagnosis): View {
  const t = r.log.truth;
  return {
    label: r.flight.label, nWindows: r.flight.n_windows, prob: r.flight.prob, model: r.model, windows: r.windows, onset: r.onset_estimate_s, graph: r.graph, warnings: r.warnings, rule: ruleOf(r.flight, r.fault_segment),
    sensors: r.sensors, injected: t ? [t.onset_rel_s, t.offset_rel_s] : undefined,
    info: [["Format", r.log.format ?? "PX4 ULog"], ["Flight duration", `${r.log.duration_s.toFixed(0)} s`], ["Flight phase detection", r.log.air_source === "land_detected" ? "vehicle_land_detected" : r.log.air_source],
      ["Active nodes", `${r.log.active_nodes} of 137`], ["Healthy reference", `${r.log.reference_s[0].toFixed(0)}–${r.log.reference_s[1].toFixed(0)} s`],
      ["Hardware", r.log.ver_hw || "—"], ["File size", `${r.input.size_mb} MB`]],
    truth: t ? { label: t.label, text: `${t.label ? CLASS_INFO[t.label].name : `ID ${t.fault_id}`} · injection ${t.onset_rel_s.toFixed(1)}–${t.offset_rel_s.toFixed(1)} s`,
      note: "RflyMAD test logs record the injected fault ID. Real flight logs do not. The model does not read this value." } : undefined,
  };
}
function fromDemo(r: Prediction, item: DemoItem): View {
  return {
    label: r.flight.label, nWindows: r.flight.n_windows, prob: r.flight.prob, model: r.model, windows: r.windows.map((w) => ({ t: w.t, prob: w.prob, pred: w.pred, true: w.true, in_fault_segment: w.in_fault_segment })), onset: r.onset_estimate_s,
    graph: r.graph, warnings: r.warnings, rule: ruleOf(r.flight, r.fault_segment),
    info: [["Case", item.case_id.split("/").slice(-2).join(" / ")], ["Window", String(item.n_windows)], r.input.status ? ["Domain / status", `${r.input.domain} / ${r.input.status}`] : ["Domain", r.input.domain],
      ...(r.max_abs_diff_vs_ref !== null ? [["Difference vs notebook", r.max_abs_diff_vs_ref.toExponential(1)] as [string, string]] : [])],
    truth: { label: r.flight.true_label, text: CLASS_INFO[r.flight.true_label].name, note: "Ground-truth label of the test flight from the RflyMAD dataset." },
  };
}

export function DashboardClient({ meta, items }: { meta: Meta; items: DemoItem[] }) {
  const systems: System[] = meta.systems?.length ? meta.systems : [{ id: "k1", name: "BGNN-GAT", members: ["GAT", "LightGBM"] }];
  const [source, setSource] = useState<"upload" | "demo">("upload");
  const [model, setModel] = useState(systems[0].id);
  const [domain, setDomain] = useState(meta.domains[0]);
  const [status, setStatus] = useState(meta.statuses.includes("hover") ? "hover" : meta.statuses[0] ?? "");
  const hasStatus = meta.statuses.length > 0; // newer models do not take the maneuver status
  const [file, setFile] = useState<File | null>(null);
  const [demoId, setDemoId] = useState<number>(items[0].flight);
  const [demoDom, setDemoDom] = useState<string | null>(null);
  const [demoSt, setDemoSt] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [prog, setProg] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const busy = phase !== "idle";
  const cur = items.find((i) => i.flight === demoId)!;

  // Test flights: the prediction is recomputed on the server whenever a choice changes
  useEffect(() => {
    if (source !== "demo") return;
    const ctl = new AbortController(); setView(null); setErr(null); setPhase("process");
    const dom = demoDom ?? cur.domain, st = demoSt ?? cur.status;
    const go = async (retry: boolean): Promise<void> => {
      try {
        const r = await fetch(`/api/demo/${demoId}?domain=${dom}&status=${st}&model=${model}`, { signal: ctl.signal });
        if (!r.ok) throw new Error((await r.json()).detail ?? String(r.status));
        setView(fromDemo((await r.json()) as Prediction, cur)); setPhase("idle");
      } catch (e) {
        if (ctl.signal.aborted) return;
        if (retry) return go(false);
        setErr(e instanceof Error ? e.message : "failed"); setPhase("idle");
      }
    };
    go(true);
    return () => ctl.abort();
  }, [source, demoId, demoDom, demoSt, cur, model]);

  const pickFile = (f: File | undefined | null) => {
    if (!f) return;
    if (!/\.(ulg|csv|zip|bin|log|tlog|txt)$/i.test(f.name)) { setErr("Supported files: .ulg, .csv, .zip (per-topic CSVs), .bin, .log, .tlog, .txt"); return; }
    setErr(null); setFile(f);
  };

  const runUpload = async () => {
    if (!file) return;
    setErr(null); setView(null); setProg(0); setPhase("token");
    try {
      const t = await fetch("/api/token", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ domain, status }) });
      if (!t.ok) throw new Error((await t.json()).detail ?? "failed to request a token");
      const { token, url } = (await t.json()) as { token: string; url: string };
      const fd = new FormData(); fd.append("domain", domain); fd.append("status", status); fd.append("model", model); fd.append("file", file);
      setPhase("upload");
      const out = await new Promise<Diagnosis>((resolve, reject) => {
        const x = new XMLHttpRequest();
        x.open("POST", `${url}/predict/ulog`); x.setRequestHeader("Authorization", `Bearer ${token}`);
        x.upload.onprogress = (e) => e.lengthComputable && setProg(e.loaded / e.total);
        x.upload.onload = () => setPhase("process");
        x.onerror = () => reject(new Error("cannot reach the model server (check CORS/ALLOW_ORIGINS or your connection)"));
        x.ontimeout = () => reject(new Error("timed out")); x.timeout = 240000;
        x.onload = () => {
          let j: unknown = null; try { j = JSON.parse(x.responseText); } catch { /* not JSON */ }
          if (x.status >= 200 && x.status < 300) return resolve(j as Diagnosis);
          const d = (j as { detail?: string } | null)?.detail;
          reject(new Error(x.status === 413 ? "File too large (maximum 200 MB)" : d ?? `error ${x.status}`));
        };
        x.send(fd);
      });
      setView(fromUpload(out));
    } catch (e) { setErr(e instanceof Error ? e.message : "failed"); }
    finally { setPhase("idle"); }
  };

  const modelField = (
    <Field label="Model">
      <Select value={model} onValueChange={(v) => v && setModel(v)} disabled={busy && source === "upload"}>
        <SelectTrigger className="w-full"><SelectValue>{systems.find((s) => s.id === model)?.name}</SelectValue></SelectTrigger>
        <SelectContent className="min-w-[17rem]">{systems.map((s) => (
          <SelectItem key={s.id} value={s.id}>
            <span className="flex flex-col"><span>{s.name}</span><span className="text-[11px] text-muted-foreground">{s.members.join(" + ")}</span></span>
          </SelectItem>
        ))}</SelectContent>
      </Select>
    </Field>
  );

  return (
    <TooltipProvider>
      <Card className="mb-6">
        <CardContent className="grid gap-4 p-4 md:grid-cols-[auto_1fr_auto] md:items-end md:p-5">
          <div className="inline-flex rounded-full bg-secondary p-1 text-sm shadow-[inset_0_0_0_1px_var(--hair)]" role="tablist" aria-label="Data source">
            {([["upload", "Upload log", Upload], ["demo", "Test flights", FlaskConical]] as const).map(([k, l, I]) => (
              <button key={k} role="tab" aria-selected={source === k} type="button" disabled={busy && source !== k}
                onClick={() => { setSource(k); setErr(null); setView(null); }}
                className={cn("flex items-center gap-2 rounded-full px-3.5 py-2 font-medium transition-all", source === k ? "bg-white text-foreground shadow-[var(--shadow-card)]" : "text-muted-foreground hover:text-foreground")}>
                <I className="size-4" />{l}
              </button>
            ))}
          </div>

          {source === "upload" ? (
            <div className={cn("grid gap-3 sm:grid-cols-2", hasStatus ? "lg:grid-cols-[1.4fr_1fr_1fr_1.1fr]" : "lg:grid-cols-[1.4fr_1fr_1.1fr]")}>
              <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
                onDrop={(e) => { e.preventDefault(); setOver(false); pickFile(e.dataTransfer.files[0]); }}
                className={cn("flex items-center gap-3 rounded-xl border border-dashed border-input px-3 py-2 transition-colors", over && "border-primary bg-accent")}>
                <input ref={input} type="file" accept=".ulg,.csv,.zip,.bin,.log,.tlog,.txt" className="hidden" onChange={(e) => pickFile(e.target.files?.[0])} />
                <FileUp className="size-5 shrink-0 text-primary" />
                <div className="min-w-0 flex-1 text-xs"><div className="truncate font-medium">{file ? file.name : "Drop a flight log here"}</div><div className="text-muted-foreground">{file ? `${(file.size / 2 ** 20).toFixed(1)} MB` : ".ulg .csv .zip .bin .tlog .txt"}</div></div>
                <button type="button" disabled={busy} onClick={() => input.current?.click()} className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-lift)] disabled:opacity-50">{file ? "Change" : "Browse"}</button>
              </div>
              <Field label="Domain"><Select value={domain} onValueChange={(v) => v && setDomain(v)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{meta.domains.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent></Select></Field>
              {hasStatus && <Field label="Maneuver status"><Select value={status} onValueChange={(v) => v && setStatus(v)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{meta.statuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></Field>}
              {modelField}
            </div>
          ) : (
            <div className={cn("grid gap-3 sm:grid-cols-2", hasStatus ? "lg:grid-cols-[1.6fr_1fr_1fr_1.1fr]" : "lg:grid-cols-[1.6fr_1fr_1.1fr]")}>
              <Field label="Flight">
                <Select value={String(demoId)} onValueChange={(v) => { if (v) { setDemoId(Number(v)); setDemoDom(null); setDemoSt(null); } }}>
                  <SelectTrigger className="w-full"><SelectValue>{`#${cur.flight} · ${CLASS_INFO[cur.label].name} · ${cur.domain}`}</SelectValue></SelectTrigger>
                  <SelectContent>{items.map((i) => <SelectItem key={i.flight} value={String(i.flight)}>#{i.flight} · {CLASS_INFO[i.label].name} · {i.domain}{i.status ? `/${i.status}` : ""}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Domain"><Select value={demoDom ?? cur.domain} onValueChange={(v) => setDemoDom(v)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{meta.domains.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent></Select></Field>
              {hasStatus && <Field label="Maneuver status"><Select value={demoSt ?? cur.status} onValueChange={(v) => setDemoSt(v)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{meta.statuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></Field>}
              {modelField}
            </div>
          )}

          {source === "upload" ? (
            <button type="button" disabled={!file || busy} onClick={runUpload}
              className="btn-dark !h-10 disabled:opacity-40">
              {busy && <Loader2 className="size-4 animate-spin" />}
              {phase === "token" ? "Preparing…" : phase === "upload" ? `Uploading ${Math.round(prog * 100)}%` : phase === "process" ? "Processing…" : "Run diagnosis"}
            </button>
          ) : <div className="hidden md:block" />}
        </CardContent>
      </Card>

      {err && <Note>Failed: {err}</Note>}
      {phase === "process" && !view && <Loading />}
      {!view && !err && !busy && source === "upload" && <Note>No result yet. Choose a flight log, set the domain{hasStatus ? " and maneuver status" : ""}, then run the diagnosis. The domain cannot be read from the log. No log at hand? Try the Test flights tab.</Note>}
      {view && <Result v={view} />}
    </TooltipProvider>
  );
}

// Each member model's own flight call, before the meta-learner combines them.
function Members({ m, basis }: { m: Record<string, Record<Label, number>>; basis: string }) {
  return (
    <div className="border-t pt-3">
      <div className="mb-2 text-xs font-medium text-muted-foreground">Member models ({basis})</div>
      <dl className="space-y-1.5 text-xs">
        {Object.entries(m).map(([name, p]) => {
          const top = (Object.keys(p) as Label[]).reduce((a, b) => (p[b] > p[a] ? b : a));
          return <div key={name} className="tnum flex justify-between gap-3"><dt className="text-muted-foreground">{name}</dt><dd className="font-medium">{CLASS_INFO[top].name} {pct(p[top])}</dd></div>;
        })}
      </dl>
    </div>
  );
}

function Result({ v }: { v: View }) {
  const match = v.truth?.label ? v.truth.label === v.label : null;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-[1fr_1.2fr]">
        <Card className="overflow-hidden py-0">
          <div className="bg-primary px-5 py-4 text-primary-foreground">
            <div className="text-xs font-medium uppercase tracking-wider opacity-70">Classification result · {v.model.name}</div>
            <div className="mt-1 text-3xl font-semibold tracking-tight">{CLASS_INFO[v.label].name}</div>
            <div className="flex flex-wrap items-center gap-2"><code className="text-xs opacity-70">{v.label}</code>
              {v.rule && <span className="rounded-full bg-primary-foreground/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">Temporary rule</span>}</div>
          </div>
          <CardContent className="space-y-3 py-5">
            {v.rule?.basis === "fault_windows" && v.rule.segment
              ? <div className="tnum text-sm">Fault-type share {pct(v.prob[v.label])} over {v.rule.segment.n_windows} fault windows <span className="text-muted-foreground">(of {v.nWindows} scored)</span></div>
              : <div className="tnum text-sm">{v.rule ? "Mean class probability" : "Flight probability"} {pct(v.prob[v.label])} over {v.nWindows} windows</div>}
            {match !== null && (
              <div className={cn("inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs font-medium", match ? "border-primary/30 bg-accent text-primary" : "border-destructive/40 text-destructive")}>
                {match ? <Check className="size-3.5" /> : <X className="size-3.5" />}
                {match ? "Matches the recorded label" : `Differs from the recorded label (${CLASS_INFO[v.truth!.label as Label].name})`}
              </div>
            )}
            <FaultTime windows={v.windows} label={v.label} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm font-medium text-muted-foreground">{v.rule?.basis === "fault_windows" ? "Fault-type share" : "Six-class probability"} <span className="font-normal">({v.model.name})</span></CardTitle></CardHeader>
          <CardContent className="space-y-2.5">
            {[...LABELS].sort((a, b) => v.prob[b] - v.prob[a]).map((l) => <ProbBar key={l} l={l} p={v.prob[l]} top={l === v.label} real={v.truth?.label === l} />)}
            {v.truth?.label && <p className="pt-1 text-xs text-muted-foreground">◆ = recorded label</p>}
            {v.model.members && Object.keys(v.model.members).length > 1 && <Members m={v.model.members} basis={v.rule?.basis === "fault_windows" ? "over the fault segment" : "before the meta-learner"} />}
          </CardContent>
        </Card>
      </div>

      <SensorView key={`${v.model.name}-${v.windows.length}-${v.label}`} windows={v.windows} label={v.label} tau={Number(/tau=([\d.]+)/.exec(v.rule?.name ?? "")?.[1] ?? 0.5)} sensors={v.sensors} injected={v.injected} />

      {v.warnings.map((w) => <div key={w} className="flex items-start gap-2 rounded-2xl bg-accent/70 px-4 py-3 text-sm shadow-[inset_0_0_0_1px_var(--hair)]"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-primary" />{w}</div>)}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Diagnosis graph</CardTitle>
          <p className="text-xs leading-relaxed text-muted-foreground">The visualization follows the Neo4j schema: the flight in the center, the root (ROOT_CAUSE), nodes with a fault type, and the propagation chain (INDICATED_FAULT) on the sensor correlation graph.
            {v.graph?.method === "12d"
              ? <> Computed with the notebook 12d logic (classifier C trained on injected faults, per-domain calibration). Fault types and propagation are inferences from the signal, not ground truth.</>
              : <>{" "}<b className="text-foreground">Approximate rules:</b> the notebook 12d constants are not installed on the server yet, so the root, types, and chain are computed with simple rules. Read them as estimates.</>}
            {v.graph?.truncated && (v.graph.truncated.typed[1] > v.graph.truncated.typed[0] || v.graph.truncated.chain[1] > v.graph.truncated.chain[0]) &&
              <> Showing {v.graph.truncated.typed[0]} of {v.graph.truncated.typed[1]} typed nodes and {v.graph.truncated.chain[0]} of {v.graph.truncated.chain[1]} propagation edges.</>}</p>
        </CardHeader>
        <CardContent>
          {v.graph && v.graph.nodes.length > 0 ? <GraphView graph={v.graph} /> : (
            <Note>{v.graph?.status === "no_fault" ? "The research rule predicts Normal, so there is no fault graph." : v.graph?.message ?? (v.graph?.status === "error" ? `Graph computation failed: ${v.graph.error}` : "No graph is available for this result.")}</Note>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card><CardHeader><CardTitle className="text-sm font-medium text-muted-foreground">About this data</CardTitle></CardHeader><CardContent><dl className="space-y-1.5 text-xs">{v.info.map(([k, x]) => <Kv key={k} k={k} v={x} />)}</dl></CardContent></Card>
        {v.truth && (
          <Card><CardHeader><CardTitle className="text-sm font-medium text-muted-foreground">Recorded label (for validation)</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs"><div className="font-medium">{v.truth.text}</div><p className="text-muted-foreground">{v.truth.note}</p></CardContent></Card>
        )}
      </div>
    </div>
  );
}

function Loading() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Processing… the model server may need a few seconds to start if it has been idle.</p>
      <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-52" /><Skeleton className="h-52" /></div>
      <Skeleton className="h-96" />
    </div>
  );
}
