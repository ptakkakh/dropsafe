export type Quote = {
  symbol: string;
  price: number;
  sigma: number;
  direct?: boolean;
  score?: number;
  reserve?: number;
  trap?: boolean | null;
  rates?: Record<string, number>;
};
export type Token = Quote & {
  qty: number;
  readonly?: boolean;
  mint?: string;
  raw?: string;
  approved?: boolean;
  other?: boolean;
};
export type Entry = {
  now: number;
  title: string;
  tokens?: Token[];
  limit?: number;
  sig?: string;
};
export type Portfolio = {
  active: boolean;
  limit: number;
  guardian: string;
  cautious: boolean;
  paused?: boolean;
  pocket: Token[];
  vault: Token[];
  log: Entry[];
  next?: { name: string; time: number } | null;
  request?: {
    time: number;
    count?: number;
    mint?: string;
    raw?: string;
  } | null;
  offline?: boolean;
  offset?: number;
  address?: string;
  vaultAddress?: string;
  language?: string;
};
export const delay = 72 * 3600000;
export const demo: Token[] = [
  { symbol: "USDC", qty: 100, price: 4, direct: true, sigma: 0 },
  { symbol: "SOL", qty: 4, price: 500, direct: true, sigma: 0.04 },
  {
    symbol: "BONK",
    qty: 20000000,
    price: 0.0001,
    reserve: 1000000,
    score: 80,
    sigma: 0.08,
  },
  {
    symbol: "MEME",
    qty: 96000,
    price: 0.1,
    reserve: (4850 * 38) / 0.975,
    score: 41,
    sigma: 0.25,
  },
];
export function volatility(candles: number[][]) {
  const prices = candles.map((c) => Number(c[4])).filter((x) => x > 0);
  if (prices.length < 3) return null;
  const changes = prices.slice(1).map((x, i) => Math.log(x / prices[i]));
  const avg = changes.reduce((a, b) => a + b) / changes.length;
  return Math.sqrt(
    (24 * changes.reduce((s, x) => s + (x - avg) ** 2, 0)) /
      (changes.length - 1),
  );
}
export function value(t: Token) {
  const paper = t.qty * t.price;
  const k =
    t.trap === true ? 0 : t.trap !== false && (t.score ?? 0) < 30 ? 0.5 : 1;
  const liquid = t.direct
    ? paper
    : Math.min(paper, (t.reserve ?? 0) / 38) * 0.975 * k;
  return { paper, liquid, forecast: liquid * Math.exp(1.65 * (t.sigma || 0)) };
}
export function totals(tokens: Token[]) {
  return tokens.reduce(
    (r, t) => {
      const v = value(t);
      for (const key of ["paper", "liquid", "forecast"] as const)
        r[key] += v[key];
      return r;
    },
    { paper: 0, liquid: 0, forecast: 0 },
  );
}
export function plan(tokens: Token[], limit: number, cautious = false) {
  const pocket = structuredClone(tokens),
    moved = [];
  const metric = cautious ? "paper" : "forecast";
  let excess = totals(pocket)[metric] - limit;
  const priority = (t: Token) =>
    (t.direct ? 0 : 1) + (t.sigma || 0) + (100 - (t.score ?? 100)) / 100;
  for (const t of [...pocket].sort((a, b) => priority(b) - priority(a))) {
    if (excess < 0.000001) break;
    const before = value(t)[metric];
    if (!before || t.readonly || t.trap === true) continue;
    let lo = t.symbol === "SOL" && t.direct ? Math.min(0.05, t.qty) : 0,
      hi = t.qty;
    for (let i = 0; i < 55; i++) {
      const qty = (lo + hi) / 2;
      if (value({ ...t, qty })[metric] > before - excess) hi = qty;
      else lo = qty;
    }
    const qty = t.qty - lo;
    if (qty > 0) moved.push({ ...t, qty });
    t.qty = lo;
    excess -= before - value(t)[metric];
  }
  return { pocket: pocket.filter((t) => t.qty > 1e-10), moved };
}
export function sweep(s: Portfolio, now = Date.now()) {
  const { pocket, moved } = plan(s.pocket, s.limit, s.cautious);
  if (!moved.length) return s;
  return {
    ...s,
    pocket,
    vault: [...s.vault, ...moved],
    log: [{ now, title: "Moved to vault", tokens: moved }, ...s.log],
  };
}
export function settle(s: Portfolio, now = Date.now()) {
  if (s.next && s.next.time <= now)
    s = { ...s, guardian: s.next.name, next: null };
  if (s.request && s.request.time <= now) {
    const tokens = s.vault.slice(0, s.request.count);
    return {
      ...s,
      vault: s.vault.slice(tokens.length),
      pocket: [...s.pocket, ...tokens],
      request: null,
      paused: true,
      log: [{ now, title: "Returned to pocket", tokens }, ...s.log],
    };
  }
  return s;
}
