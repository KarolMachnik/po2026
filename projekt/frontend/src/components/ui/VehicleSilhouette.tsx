import type { VehicleCategory } from "@/types/diskrak";

const GLASS = "oklch(0.2 0.03 240)";

function Tram({ color, battery }: { color: string; battery: boolean }) {
  return (
    <svg viewBox="0 0 320 96" className="h-full w-full" aria-hidden="true">
      <path d="M118 18h84M160 18v8M138 10l22 8 22-8" stroke="oklch(0.7 0.02 240)" strokeWidth="2" strokeLinecap="round" fill="none" />
      <rect x="40" y="26" width="248" height="6" rx="3" fill="oklch(0.45 0.03 240)" />
      <path d="M22 72V44c0-9 6-16 15-17l250-1c9 0 13 5 13 12v34z" fill={color} />
      <path d="M22 60h278" stroke="oklch(0.98 0 0 / 0.55)" strokeWidth="3" />
      {[94, 168, 242].map((x) => (
        <path key={x} d={`M${x} 28v44`} stroke={GLASS} strokeOpacity="0.55" strokeWidth="2" />
      ))}
      {[46, 70, 108, 132, 182, 206, 256].map((x) => (
        <rect key={x} x={x} y="34" width="18" height="18" rx="3" fill={GLASS} />
      ))}
      <path d="M26 46c0-7 5-13 12-14h6v20H26z" fill={GLASS} />
      {[80, 154, 228].map((x) => (
        <rect key={x} x={x} y="34" width="10" height="38" rx="2" fill={GLASS} opacity="0.85" />
      ))}
      <rect x="22" y="72" width="278" height="5" rx="2" fill="oklch(0.3 0.02 240)" />
      {[56, 150, 244].map((x) => (
        <g key={x}>
          <circle cx={x} cy="80" r="8" fill="oklch(0.25 0.02 240)" />
          <circle cx={x} cy="80" r="3" fill="oklch(0.55 0.02 240)" />
        </g>
      ))}
      {battery && (
        <g transform="translate(272 38)">
          <rect width="16" height="10" rx="2" fill="none" stroke="oklch(0.85 0.17 150)" strokeWidth="1.6" />
          <rect x="2.5" y="2.5" width="9" height="5" rx="1" fill="oklch(0.85 0.17 150)" />
        </g>
      )}
      <rect x="0" y="88" width="320" height="3" rx="1.5" fill="oklch(0.35 0.02 240)" opacity="0.6" />
    </svg>
  );
}

function Bus({ color, articulated, diesel }: { color: string; articulated: boolean; diesel: boolean }) {
  const end = articulated ? 300 : 230;
  return (
    <svg viewBox="0 0 320 96" className="h-full w-full" aria-hidden="true">
      {!diesel && <rect x="60" y="14" width="70" height="8" rx="3" fill="oklch(0.45 0.03 240)" />}
      <path d={`M20 76V34c0-8 5-13 13-13h${end - 40}c10 0 14 6 14 14v41z`} fill={color} />
      <path d={`M20 62h${end - 13}`} stroke="oklch(0.98 0 0 / 0.5)" strokeWidth="3" />
      {articulated && <rect x="166" y="22" width="12" height="54" fill="oklch(0.25 0.02 240)" />}
      <path d="M24 34c0-5 3-8 8-8h10v30H24z" fill={GLASS} />
      {(articulated ? [50, 76, 102, 128, 190, 216, 242, 268] : [50, 76, 102, 128, 154, 180, 206]).map((x) => (
        <rect key={x} x={x} y="28" width="20" height="22" rx="3" fill={GLASS} />
      ))}
      {(articulated ? [146, 284] : [146]).map((x) => (
        <rect key={x} x={x} y="28" width="12" height="48" rx="2" fill={GLASS} opacity="0.85" />
      ))}
      {(articulated ? [52, 150, 262] : [52, 194]).map((x) => (
        <g key={x}>
          <circle cx={x} cy="78" r="10" fill="oklch(0.22 0.02 240)" />
          <circle cx={x} cy="78" r="4" fill="oklch(0.55 0.02 240)" />
        </g>
      ))}
      {diesel && (
        <g opacity="0.7">
          <circle cx={end + 22} cy="70" r="5" fill="oklch(0.55 0.01 240)" />
          <circle cx={end + 32} cy="64" r="7" fill="oklch(0.5 0.01 240)" opacity="0.7" />
          <circle cx={end + 46} cy="58" r="9" fill="oklch(0.45 0.01 240)" opacity="0.45" />
        </g>
      )}
      <rect x="0" y="88" width="320" height="3" rx="1.5" fill="oklch(0.35 0.02 240)" opacity="0.6" />
    </svg>
  );
}

export function VehicleSilhouette({ category, code }: { category: VehicleCategory; code: string }) {
  if (category === "TRAM") return <Tram color={code === "LAJKONIK" ? "oklch(0.62 0.13 245)" : "oklch(0.58 0.1 230)"} battery={code === "LAJKONIK"} />;
  if (category === "ELECTRIC_BUS") return <Bus color="oklch(0.64 0.13 240)" articulated diesel={false} />;
  return <Bus color="oklch(0.66 0.1 70)" articulated={false} diesel />;
}
