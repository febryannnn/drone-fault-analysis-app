import { api } from "@/lib/api";
import type { Importance } from "@/lib/types";
import { CLASS_INFO, LABELS, num } from "@/lib/classes";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Note, PageHead } from "@/components/page-head";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const dynamic = "force-dynamic";
const GROUP_DESC: Record<string, string> = {
  base: "basic statistics", A: "group A statistics", B: "group B statistics", C: "group C statistics",
  spec: "spectral statistics", F: "sensor-family features", S: "F normalized by the domain|status baseline", status: "maneuver status one-hot",
};

export default async function ImportancePage() {
  const d = await api<Importance>("/reports/importance?top=30").catch(() => null);
  if (!d) return (
    <>
      <PageHead title="Feature importance" desc="Which feature groups the tree models rely on." />
      <Note>The training run behind the current models did not export a feature-importance report.</Note>
    </>
  );
  const by = (lv: string) => d.summary.filter((r) => r.level === lv).sort((a, b) => Number(b["gain % rata-rata"]) - Number(a["gain % rata-rata"]));
  return (
    <>
      <PageHead title="Feature importance"
        desc="Gain measures the contribution of tree splits; Δ accuracy is the accuracy drop when a group is shuffled (permutation). Both are read from the research report, not recomputed." />
      <div className="mb-6"><Note>Features are correlated, so importance can shift from one column to a similar one. These results are for LightGBM only, not GAT or iT-Graphormer.</Note></div>
      <Tabs defaultValue="grup">
        <TabsList className="flex-wrap">
          {[["grup", "Group"], ["rumpun", "Family"], ["node", "Node"], ["statistik", "Statistic"], ["kolom", "Column"]].map(([v, l]) => <TabsTrigger key={v} value={v}>{l}</TabsTrigger>)}
        </TabsList>
        {["grup", "rumpun", "node", "statistik", "kolom"].map((lv) => {
          const rows = lv === "kolom" ? d.top_columns.slice(0, 30).map((r) => ({ kelompok: r.kolom, n_kolom: 1, "gain % rata-rata": r["gain % rata-rata"], "Δ akurasi (poin)": null })) : by(lv).slice(0, 20);
          const max = Math.max(...rows.map((r) => Number(r["gain % rata-rata"])));
          return (
            <TabsContent key={lv} value={lv} className="mt-4">
              <Card>
                <CardContent className="pt-4">
                  <Table>
                    <TableHeader><TableRow><TableHead>{lv === "kolom" ? "Column" : "Name"}</TableHead><TableHead className="w-[40%]">Mean gain %</TableHead><TableHead className="text-right">Columns</TableHead><TableHead className="text-right">Δ accuracy (points)</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {rows.map((r) => (
                        <TableRow key={String(r.kelompok)}>
                          <TableCell className="max-w-[260px] truncate font-medium" title={String(r.kelompok)}>
                            {String(r.kelompok)}{lv === "grup" && GROUP_DESC[String(r.kelompok)] && <span className="ml-2 font-normal text-muted-foreground">{GROUP_DESC[String(r.kelompok)]}</span>}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-foreground" style={{ width: `${(Number(r["gain % rata-rata"]) / max) * 100}%` }} /></div>
                              <span className="tnum w-12 text-right text-xs">{num(Number(r["gain % rata-rata"]), 2)}</span>
                            </div>
                          </TableCell>
                          <TableCell className="tnum text-right">{r.n_kolom}</TableCell>
                          <TableCell className="tnum text-right">{r["Δ akurasi (poin)"] == null ? "—" : num(Number(r["Δ akurasi (poin)"]), 2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
          );
        })}
      </Tabs>
      <Card className="mt-4">
        <CardHeader><CardTitle className="text-sm">Per-class recall drop when a group is shuffled (points)</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Group</TableHead>{LABELS.map((l) => <TableHead key={l} className="text-right">{CLASS_INFO[l].short}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {d.recall_drop.filter((r) => r.level === "grup").map((r) => (
                <TableRow key={String(r.kelompok)}>
                  <TableCell className="font-medium">{r.kelompok}</TableCell>
                  {LABELS.map((l) => { const v = Number(r[`Δrecall ${l}`]); return <TableCell key={l} className={`tnum text-right ${Math.abs(v) >= 4 ? "font-bold" : "text-muted-foreground"}`}>{num(v, 1)}</TableCell>; })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
