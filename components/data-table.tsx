import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
type Row = Record<string, string | number>;
export function DataTable({ rows, cols, first }: { rows: Row[]; cols: { key: string; label: string; fmt?: (v: number) => string }[]; first?: { key: string; label: string; map?: (v: string) => string } }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {first && <TableHead>{first.label}</TableHead>}
          {cols.map((c) => <TableHead key={c.key} className="text-right">{c.label}</TableHead>)}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r, i) => (
          <TableRow key={i}>
            {first && <TableCell className="font-medium">{first.map ? first.map(String(r[first.key])) : r[first.key]}</TableCell>}
            {cols.map((c) => {
              const v = r[c.key];
              return <TableCell key={c.key} className="tnum text-right">{typeof v === "number" ? (c.fmt ? c.fmt(v) : v) : v}</TableCell>;
            })}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
