const nf = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 2, useGrouping: "always" as unknown as boolean });
export const liczba = (v: number) => nf.format(v).replace("-", "−");
export const zl = (v: number) => `${liczba(v)} zł`;
export const data = (ms: number) => new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Warsaw" }).format(ms);
/** odmiana: 1 zespół, 2 zespoły, 5 zespołów */
export function odmiana(n: number, one: string, few: string, many: string) {
  const d = n % 10, h = n % 100;
  return `${n} ${n === 1 ? one : d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many}`;
}
