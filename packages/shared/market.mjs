import { volatility } from "./engine.mjs";
import { ratesFromQuotes } from "./currency.mjs";
const mint = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
const cache = new Map();
async function get(path, ttl = 60000) {
  const hit = cache.get(path);
  if (hit?.until > Date.now()) return hit.data;
  const key = process.env.COINGECKO_API_KEY,
    pro = process.env.CG_PRO === "1";
  const res = await fetch(
    "https://" + (pro ? "pro-api" : "api") + ".coingecko.com/api/v3/" + path,
    {
      headers: key
        ? { [pro ? "x-cg-pro-api-key" : "x-cg-demo-api-key"]: key }
        : {},
      signal: AbortSignal.timeout(12000),
      cache: "no-store",
    },
  );
  if (!res.ok) throw Error("CoinGecko HTTP " + res.status);
  const data = await res.json();
  cache.set(path, { until: Date.now() + ttl, data });
  return data;
}
export async function market() {
  const root = "onchain/networks/solana/";
  const prices = await get(
    "simple/price?ids=solana,usd-coin,bonk&vs_currencies=pln,usd,gbp,eur",
  );
  const sol = {
    symbol: "SOL",
    rates: ratesFromQuotes(prices.solana),
    price: prices.solana.pln,
    direct: true,
    sigma: 0,
  };
  const usd = {
    symbol: "USDC",
    price: prices["usd-coin"].pln,
    direct: true,
    sigma: 0,
  };
  const [pools, info] = await Promise.all([
    get(root + "tokens/" + mint + "/pools", 180000),
    get(root + "tokens/" + mint + "/info", 3600000),
  ]);
  const top = pools.data.filter(
    (p) => p.relationships.base_token.data.id === "solana_" + mint,
  );
  const reserve =
    (top.reduce((sum, p) => sum + Number(p.attributes.reserve_in_usd), 0) *
      usd.price) /
    prices["usd-coin"].usd;
  const flags = info.data.attributes;
  const history = await get(
    root +
      "pools/" +
      top[0].attributes.address +
      "/ohlcv/hour?aggregate=1&limit=168",
    3600000,
  );
  const bonk = {
    symbol: "BONK",
    price: prices.bonk.pln,
    reserve,
    score: Number(flags.gt_score),
    trap: flags.is_honeypot,
    sigma: volatility(history.data.attributes.ohlcv_list),
  };
  if (
    ![sol.price, usd.price, bonk.price, reserve].every(
      (n) => Number.isFinite(n) && n > 0,
    ) ||
    bonk.sigma == null
  )
    throw Error("Incomplete CoinGecko data");
  return [sol, usd, bonk];
}
