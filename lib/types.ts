import type { Label } from "./classes";
export type Health = { status: string; n_models: number; artifact_sig: string; manifest_ok: boolean };
export type DemoItem = { flight: number; label: Label; domain: string; status: string; n_windows: number; case_id: string };
export type Win = { t: number; prob: number[]; pred: Label; true: Label; phase: number; in_fault_segment?: boolean };
// Flight-level decision (temporary rule: consecutive fault windows). legacy_label = the research rule over all windows.
export type FlightRule = { prob_basis?: "fault_windows" | "all_windows" | "none"; legacy_label?: Label; fault_fraction?: number; longest_run?: number; run_mean_pf?: number | null };
export type FaultSegment = { start_window: number; start_t: number; n_windows: number; windows: number[] };
export type Prediction = {
  flight: { id: number; label: Label; prob: Record<Label, number>; n_windows: number; decision_rule: string; true_label: Label; case_id: string } & FlightRule;
  fault_segment?: FaultSegment | null;
  windows: Win[]; onset_estimate_s: number | null; input: { domain: string; status: string };
  max_abs_diff_vs_ref: number | null; episode?: EpisodeSummary; graph?: Graph; model: ModelInfo; warnings: string[];
};
export type System = { id: string; name: string; members: string[] };
export type Meta = { domains: string[]; statuses: string[]; systems?: System[] };
export type ModelInfo = { id?: string; name: string; members?: Record<string, Record<Label, number>>; artifact_sig: string };
type Row = Record<string, string | number>;
export type Perf = {
  cv: Row[]; test: Row[]; error_per_status: Row[];
  systems: Record<"K1" | "K2", { test_summary: Row[]; test_per_class: Row[]; test_per_domain: Row[]; test_confusion: Row[]; cv_per_class: Row[]; cv_per_domain: Row[] }>;
};
export type Importance = { summary: Row[]; recall_drop: Row[]; top_columns: Row[] };
export type DiagnoseWin = { t: number; prob: number[]; pred: Label; true?: Label; reference?: boolean; in_fault_segment?: boolean };
export type SensorPanel = { title: string; unit: string; series: { name: string; v: (number | null)[] }[] };
export type SensorData = { dt: number; duration_s: number; groups: Partial<Record<Label, SensorPanel[]>> };
export type Diagnosis = {
  sensors?: SensorData;
  graph?: Graph;
  flight: { label: Label; prob: Record<Label, number>; n_windows: number; decision_rule: string } & FlightRule;
  fault_segment?: FaultSegment | null;
  episode: { label: Label; fault_windows: number; n_windows: number; fraction: number; rule: string; class_mass: Record<string, number> | null };
  windows: DiagnoseWin[]; onset_estimate_s: number | null;
  input: { domain: string; status: string; size_mb: number };
  log: { format?: string; duration_s: number; air_source: string; active_nodes: number; reference_s: [number, number]; ver_hw: string;
         truth: { label: Label | null; fault_id: number; onset_rel_s: number; offset_rel_s: number; source: string } | null };
  model: ModelInfo; warnings: string[];
};

export type GMember = { name: string; z?: number; frac?: number; onset_s?: number | null; sub: string };
export type GNode = {
  id: number | "flight"; kind: "flight" | "sensor" | "group"; name: string; topic?: string; z?: number; frac?: number; onset_s?: number | null;
  members?: GMember[]; intra?: number;   // group view only: member sensors, and propagation links inside the group
};
export type GEdge = {
  from: number | "flight"; to: number; type: string; label: string; jenis?: string | null; text?: string;
  weight?: number; depth?: number; waktu_ok?: boolean; te_ok?: boolean; penuh?: boolean;
};
export type Graph = {
  status: "ok" | "bukti_sedikit" | "no_fault" | "no_flagged_windows" | "no_root" | "error";
  message?: string; error?: string; root?: number; class?: string; n_flagged_windows?: number;
  nodes: GNode[]; edges: GEdge[]; method?: string; truncated?: { typed: [number, number]; chain: [number, number] };
};
export type EpisodeSummary = { label: Label; fault_windows: number; n_windows: number; fraction: number; rule: string; class_mass: Record<string, number> | null };
