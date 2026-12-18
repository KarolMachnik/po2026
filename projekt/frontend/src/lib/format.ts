const plnFormatter = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 0 });
const decimalFormatter = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 1, minimumFractionDigits: 0 });

export function formatPln(value: number) {
  return `${plnFormatter.format(Math.round(value))} zł`;
}

const rateFormatter = new Intl.NumberFormat("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatRate(value: number) {
  return `${rateFormatter.format(value)} zł/h`;
}

export function formatSignedPln(value: number) {
  const rounded = Math.round(value);
  return `${rounded > 0 ? "+" : rounded < 0 ? "−" : "±"}${plnFormatter.format(Math.abs(rounded))} zł`;
}

export function formatCompactPln(value: number) {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${decimalFormatter.format(value / 1_000_000)} mln zł`;
  if (abs >= 10_000) return `${plnFormatter.format(Math.round(value / 1000))} tys. zł`;
  return formatPln(value);
}

export function formatNumber(value: number) {
  return plnFormatter.format(Math.round(value));
}

export function formatDecimal(value: number) {
  return decimalFormatter.format(value);
}

export function formatMinutes(totalMinutes: number) {
  const minutes = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, "0")} min`;
}

export function formatHm(totalMinutes: number) {
  const minutes = Math.max(0, Math.round(totalMinutes));
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

export function shortDistrict(name: string) {
  return name.replace(/^[IVXLC]+\s+/, "");
}

export function districtNumeral(name: string) {
  return /^([IVXLC]+)\s+/.exec(name)?.[1] ?? "";
}

export function initials(first: string, last: string) {
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

export function plural(count: number, one: string, few: string, many: string) {
  const abs = Math.abs(count);
  if (abs === 1) return one;
  const lastDigit = abs % 10;
  const lastTwo = abs % 100;
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) return few;
  return many;
}
