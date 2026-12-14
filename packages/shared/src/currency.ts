export const demoRates: Record<string, number> = {
  USD: 0.25,
  EUR: 0.23,
  GBP: 0.195,
  PLN: 1,
};
export function ratesFromQuotes(
  quote: Record<string, number>,
): Record<string, number> {
  const entries = Object.keys(demoRates).map((code): [string, number] => [
    code,
    quote[code.toLowerCase()] / quote.pln,
  ]);
  return Object.fromEntries(
    entries.filter(([, rate]) => Number.isFinite(rate) && rate > 0),
  );
}
export function formatValue(
  pln: number,
  code: string,
  rate: number,
  price = false,
) {
  if (!rate || !Number.isFinite(pln)) return "—";
  const value = pln * rate;
  const label = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: code,
    minimumFractionDigits: price || Math.round(value * 100) % 100 === 0 ? 0 : 2,
    maximumFractionDigits: price ? 10 : 2,
  }).format(value);
  return label;
}
export const asInput = (pln: number, rate: number) =>
  Number((pln * rate).toFixed(2));
export function baseLimit(input: string | number, rate: number) {
  if (input === "") return "";
  return Math.min(1e8, Math.max(1, Math.floor(Number(input) / rate + 1e-8)));
}
