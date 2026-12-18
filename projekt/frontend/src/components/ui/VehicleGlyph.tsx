import { BusFront, TramFront } from "lucide-react";
import type { VehicleCategory } from "@/types/diskrak";

export function VehicleGlyph({ category, className = "size-8" }: { category: VehicleCategory; className?: string }) {
  const tone =
    category === "TRAM"
      ? "bg-tram/15 text-tram ring-tram/40"
      : category === "DIESEL_BUS"
        ? "bg-diesel/15 text-diesel ring-diesel/40"
        : "bg-bus/15 text-bus ring-bus/40";
  return (
    <span className={`grid shrink-0 place-items-center rounded-lg ring-1 ${tone} ${className}`}>
      {category === "TRAM" ? <TramFront className="size-[55%]" /> : <BusFront className="size-[55%]" />}
    </span>
  );
}
