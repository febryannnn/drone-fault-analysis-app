import { CLASS_INFO, type Label } from "@/lib/classes";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function ClassBadge({ label, size = "sm", solid = false }: { label: Label; size?: "sm" | "lg"; solid?: boolean }) {
  const c = CLASS_INFO[label]; const I = c.icon;
  return (
    <Badge variant={solid ? "default" : "outline"} className={cn("gap-1.5 font-medium", size === "lg" && "h-8 px-3 text-sm")}>
      <I className={size === "lg" ? "size-4" : "size-3"} aria-hidden />
      {c.name}
    </Badge>
  );
}
