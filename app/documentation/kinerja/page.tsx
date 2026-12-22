import { api } from "@/lib/api";
import type { Perf } from "@/lib/types";
import { CLASS_INFO, LABELS, num, pct, type Label } from "@/lib/classes";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable } from "@/components/data-table";
import { Note, PageHead } from "@/components/page-head";

export const dynamic = "force-dynamic";
const cname = (v: string) => CLASS_INFO[v as Label]?.name ?? v;
// Report files name the systems "K1 BGNN-GAT" and "K2 iTG-Tree"; the app calls them by their model name.
const SYS: Record<string, string> = { "K1 BGNN-GAT": "BGNN-GAT", "K2 iTG-Tree": "iT-Graphormer" };
const sname = (v: string | number) => SYS[String(v)] ?? String(v);

export default async function Performance() {
  const p = await api<Perf>("/reports/performance");
  return (
    <>
      <PageHead title="Research results"
        desc="BGNN-GAT (GAT + LightGBM) and iT-Graphormer (iT-Graphormer + LightGBM + RandomForest, with a meta-learner) were evaluated on 421 test flights. Both can be chosen on the Dashboard." />
      <div className="mb-6"><Note>The numbers on this page use windows selected with onset labels (phase 2 for faults, phase 0 for no-fault). The app has no labels, so this is not live accuracy, and the dashboard&apos;s temporary rule (consecutive fault windows) is not measured here. The 95% target has not been reached. One seed and one split: differences below 0.5 points are not evidence of improvement.</Note></div>

      <div className="mb-6 grid gap-3 md:grid-cols-2">
        {p.test.map((r) => (
          <Card key={String(r.sistem)}>
            <CardHeader><CardTitle className="text-sm font-medium text-muted-foreground">{sname(r.sistem)} · meta {r.meta} · test data</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap items-end gap-x-8 gap-y-3">
              <Stat l="Accuracy" v={pct(Number(r.akurasi), 2)} big />
              <Stat l="Errors" v={`${r.salah} / 421`} />
              <Stat l="Macro F1" v={num(Number(r["macro F1"]))} />
              <Stat l="CI95 F1" v={String(r["F1 CI95"])} />
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="K2">
        <TabsList><TabsTrigger value="K2">iT-Graphormer</TabsTrigger><TabsTrigger value="K1">BGNN-GAT</TabsTrigger></TabsList>
        {(["K2", "K1"] as const).map((k) => {
          const s = p.systems[k];
          return (
            <TabsContent key={k} value={k} className="mt-4 space-y-4">
              <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                  <CardHeader><CardTitle className="text-sm">Per class (test)</CardTitle></CardHeader>
                  <CardContent>
                    <DataTable rows={s.test_per_class} first={{ key: "name", label: "Class", map: cname }}
                      cols={[{ key: "precision", label: "P", fmt: (v) => num(v) }, { key: "recall", label: "R", fmt: (v) => num(v) }, { key: "f1", label: "F1", fmt: (v) => num(v) }, { key: "support", label: "n" }]} />
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle className="text-sm">Per domain (test)</CardTitle></CardHeader>
                  <CardContent>
                    <DataTable rows={s.test_per_domain} first={{ key: "domain", label: "Domain" }}
                      cols={[{ key: "penerbangan", label: "n" }, { key: "salah", label: "Errors" }, { key: "akurasi", label: "Accuracy", fmt: (v) => pct(v) }, { key: "macro F1", label: "F1", fmt: (v) => num(v) }]} />
                  </CardContent>
                </Card>
              </div>
              <Card>
                <CardHeader><CardTitle className="text-sm">Confusion matrix (test) — rows = true label, columns = prediction</CardTitle></CardHeader>
                <CardContent><Confusion rows={s.test_confusion} /></CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-sm">Per class, cross-validation (training data)</CardTitle></CardHeader>
                <CardContent>
                  <DataTable rows={s.cv_per_class} first={{ key: "name", label: "Class", map: cname }}
                    cols={[{ key: "precision", label: "P", fmt: (v) => num(v) }, { key: "recall", label: "R", fmt: (v) => num(v) }, { key: "f1", label: "F1", fmt: (v) => num(v) }, { key: "support", label: "n" }]} />
                </CardContent>
              </Card>
            </TabsContent>
          );
        })}
      </Tabs>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-sm">Cross-validation (training data)</CardTitle></CardHeader>
          <CardContent>
            <DataTable rows={p.cv} first={{ key: "sistem", label: "Model", map: sname }}
              cols={[{ key: "CV akurasi", label: "Accuracy", fmt: (v) => pct(v) }, { key: "CV macro F1", label: "F1", fmt: (v) => num(v) }, { key: "CV Real", label: "Real", fmt: (v) => pct(v) }, { key: "CV SIL", label: "SIL", fmt: (v) => pct(v) }, { key: "CV HIL", label: "HIL", fmt: (v) => pct(v) }]} />
          </CardContent>
        </Card>
        {p.error_per_status.length > 0 && <Card>
          <CardHeader><CardTitle className="text-sm">Error rate per maneuver status (test)</CardTitle></CardHeader>
          <CardContent>
            <DataTable rows={p.error_per_status.filter((r) => r.bagian === "test").map((r) => ({ ...r, sistem: sname(r.sistem) }))} first={{ key: "status", label: "Status" }}
              cols={[{ key: "sistem", label: "Model" }, { key: "salah", label: "Errors" }, { key: "n", label: "n" }, { key: "laju", label: "Rate", fmt: (v) => pct(v) }]} />
          </CardContent>
        </Card>}
      </div>
    </>
  );
}

function Stat({ l, v, big }: { l: string; v: string; big?: boolean }) {
  return <div><div className={`tnum font-semibold tracking-tight ${big ? "text-4xl" : "text-xl"}`}>{v}</div><div className="mt-0.5 text-xs text-muted-foreground">{l}</div></div>;
}

type Row = Record<string, string | number>;
function Confusion({ rows }: { rows: Row[] }) {
  const max = Math.max(...rows.flatMap((r) => LABELS.map((l) => Number(r[`pred:${l}`]))));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] border-separate border-spacing-1 text-sm">
        <thead><tr><th />{LABELS.map((l) => <th key={l} className="px-1 pb-1 text-xs font-medium text-muted-foreground">{CLASS_INFO[l].short}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={String(r.name)}>
              <th className="pr-2 text-right text-xs font-medium">{cname(String(r.name).replace("benar:", ""))}</th>
              {LABELS.map((l) => {
                const v = Number(r[`pred:${l}`]); const diag = String(r.name) === `benar:${l}`;
                return (
                  <td key={l} className={`tnum h-10 rounded-md border text-center ${diag ? "font-semibold" : ""}`}
                    style={{ background: `color-mix(in oklab, var(--foreground) ${Math.round((v / max) * (diag ? 85 : 100))}%, var(--background))`, color: v / max > 0.45 ? "var(--background)" : "var(--foreground)" }}>
                    {v}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
