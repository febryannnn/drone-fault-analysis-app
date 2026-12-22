import { CLASS_INFO, pct, type Label } from "@/lib/classes";
import { cn } from "@/lib/utils";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><label className="text-xs font-medium text-muted-foreground">{label}</label>{children}</div>;
}
export function Kv({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-3"><dt className="text-muted-foreground">{k}</dt><dd className="truncate font-medium">{v}</dd></div>;
}
export function ProbBar({ l, p, top, real }: { l: Label; p: number; top: boolean; real?: boolean }) {
  const I = CLASS_INFO[l].icon;
  return (
    <div className="grid grid-cols-[132px_1fr_56px] items-center gap-3 text-sm">
      <span className={cn("flex items-center gap-1.5 truncate", top && "font-semibold text-primary")}><I className="size-3.5 shrink-0" />{CLASS_INFO[l].name}</span>
      <div className="h-2.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${Math.max(p * 100, 0.5)}%`, opacity: top ? 1 : 0.4 }} />
      </div>
      <span className="tnum text-right text-xs">{pct(p)}{real ? " ◆" : ""}</span>
    </div>
  );
}
