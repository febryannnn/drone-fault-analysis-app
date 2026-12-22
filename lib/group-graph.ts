import type { GEdge, GNode, Graph } from "./types";
import { GROUPS, NODE_GROUP } from "./node-groups";

// Collapses the sensor-level diagnosis graph (up to 137 nodes) into sensor groups (grouping_nodes/node_groups.csv).
// - flight -> group: one edge per group. ROOT_CAUSE if the group holds the root; otherwise the most common fault type,
//   with the other types counted in the label.
// - INDICATED_FAULT between sensors in two different groups -> one group -> group edge (count, strongest |MIC|);
//   links inside one group are counted on the group node instead of drawn.

const GROUP_BASE = 1000;
const OTHER = GROUPS.length;
const groupOf = (name: string) => NODE_GROUP[name]?.[0] ?? OTHER;
const groupName = (k: number) => (k === OTHER ? "Other" : GROUPS[k]);
const pretty = (t: string) => (t === "GAIN_FAULT" ? "CALIBRATION" : t.replace(/_FAULT$/, "").replace(/_/g, " "));
// Fault-type keyword from the backend ("bias", "freezing", ...) -> relation type, as in backend REL.
const REL: Record<string, string> = { bias: "BIAS_FAULT", drift: "DRIFT_FAULT", noise: "NOISE_FAULT", gain: "GAIN_FAULT", freezing: "LOCK_FAULT", damage: "DAMAGE_FAULT" };

export function groupGraph(g: Graph): Graph {
  const byId = new Map(g.nodes.map((n) => [n.id, n] as const));
  const gid = (id: number) => GROUP_BASE + groupOf(byId.get(id)?.name ?? "");

  const groups = new Map<number, GNode>();
  for (const n of g.nodes) {
    if (n.kind !== "sensor") continue;
    const id = gid(n.id as number);
    const cur = groups.get(id) ?? { id, kind: "group", name: groupName(id - GROUP_BASE), members: [], intra: 0 };
    cur.members!.push({ name: n.name, z: n.z, frac: n.frac, onset_s: n.onset_s, sub: NODE_GROUP[n.name]?.[1] ?? "" });
    groups.set(id, cur);
  }
  for (const gn of groups.values()) {
    const m = gn.members!;
    m.sort((a, b) => (b.z ?? 0) - (a.z ?? 0));
    gn.z = Math.max(...m.map((x) => x.z ?? 0));
    gn.frac = Math.max(...m.map((x) => x.frac ?? 0));
    const on = m.map((x) => x.onset_s).filter((v): v is number => v != null);
    gn.onset_s = on.length ? Math.min(...on) : null;
  }

  const rootGroup = g.root != null ? gid(g.root) : null;
  const typed = new Map<number, Map<string, number>>();
  const chain = new Map<string, GEdge & { n: number }>();
  for (const e of g.edges) {
    if (e.from === "flight") {
      const k = gid(e.to); const t = typed.get(k) ?? new Map<string, number>();
      const type = e.type === "ROOT_CAUSE" ? (e.jenis && REL[e.jenis]) || "ROOT_CAUSE" : e.type;
      t.set(type, (t.get(type) ?? 0) + 1); typed.set(k, t);
      continue;
    }
    const a = gid(e.from as number), b = gid(e.to);
    if (a === b) { groups.get(a)!.intra! += 1; continue; }
    const key = `${a}>${b}`, cur = chain.get(key);
    if (cur) {
      cur.n += 1; cur.weight = Math.max(cur.weight ?? 0, e.weight ?? 0); cur.penuh = cur.penuh || e.penuh; cur.depth = Math.min(cur.depth ?? 9, e.depth ?? 9);
    } else chain.set(key, { from: a, to: b, type: "INDICATED_FAULT", label: "", weight: e.weight, penuh: e.penuh, depth: e.depth, n: 1 });
  }

  const edges: GEdge[] = [];
  for (const [k, t] of typed) {
    const list = [...t.entries()].sort((x, y) => y[1] - x[1]);
    const types = list.map(([ty, c]) => `${pretty(ty)} ×${c}`).join(" · ");
    const nSensors = groups.get(k)?.members?.length ?? 0;
    if (k === rootGroup) {
      const rootName = byId.get(g.root!)?.name ?? "";
      edges.push({ from: "flight", to: k, type: "ROOT_CAUSE", label: `root sensor ${rootName} · ${types} (${nSensors} sensors)` });
    } else {
      const top = list[0][0];
      edges.push({ from: "flight", to: k, type: top, text: list.length > 1 ? `${pretty(top)} +${list.length - 1}` : undefined,
        label: `${types} (${nSensors} sensors)` });
    }
  }
  for (const e of chain.values()) {
    const { n, ...rest } = e;
    edges.push({ ...rest, label: `${n} propagation link${n > 1 ? "s" : ""} between sensors${e.weight != null ? ` · strongest |MIC| ${e.weight.toFixed(2)}` : ""}` });
  }

  const flight = g.nodes.find((n) => n.kind === "flight");
  const used = new Set(edges.flatMap((e) => [e.from, e.to]));
  const nodes = [...(flight ? [flight] : []), ...[...groups.values()].filter((n) => used.has(n.id)).sort((a, b) => (a.id as number) - (b.id as number))];
  return { ...g, root: rootGroup ?? undefined, nodes, edges, truncated: undefined };
}
