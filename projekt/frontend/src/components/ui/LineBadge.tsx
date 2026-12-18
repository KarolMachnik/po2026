import type { RouteType } from "@/types/diskrak";

export function lineTone(type: RouteType) {
  if (type === "PERMANENT_TRAM") return "bg-tram text-[oklch(0.17_0.03_230)]";
  if (type === "PERMANENT_BUS") return "bg-bus text-[oklch(0.18_0.04_335)]";
  return "bg-warning text-[oklch(0.2_0.04_70)]";
}

export function LineBadge({ line, type, size = "md" }: { line: string; type: RouteType; size?: "sm" | "md" | "lg" }) {
  const dims = size === "lg" ? "h-11 min-w-14 text-2xl px-2.5" : size === "sm" ? "h-6 min-w-8 text-sm px-1.5" : "h-8 min-w-10 text-base px-2";
  return (
    <span className={`readout inline-grid shrink-0 place-items-center rounded-lg font-bold ${dims} ${lineTone(type)}`} aria-label={`Linia ${line}`}>
      {line}
    </span>
  );
}
