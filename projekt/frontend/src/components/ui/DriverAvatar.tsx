import { Avatar } from "@heroui/react";
import { initials } from "@/lib/format";

function hashHue(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return hash % 360;
}

export function DriverAvatar({ seed, firstName, lastName, size = "md" }: { seed: string; firstName: string; lastName: string; size?: "sm" | "md" | "lg" }) {
  const hue = hashHue(seed);
  return (
    <Avatar size={size} className={size === "lg" ? "size-16 rounded-2xl" : undefined}>
      <Avatar.Fallback
        className="readout font-semibold text-[oklch(0.97_0.01_240)]"
        style={{ background: `linear-gradient(140deg, oklch(0.5 0.12 ${hue}), oklch(0.32 0.08 ${(hue + 40) % 360}))` }}
      >
        {initials(firstName, lastName)}
      </Avatar.Fallback>
    </Avatar>
  );
}
