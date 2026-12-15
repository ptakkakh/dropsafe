import {
  local,
  rpc,
  program,
  decode,
  inspect,
  runKeeper,
  pk,
} from "./network.ts";
import { plan } from "./engine.ts";
import { market } from "./market.ts";
export type SweepResult = {
  vaults: number;
  active: number;
  pending: number;
  sent: string[];
  errors: number;
};
// One keeper pass over every vault. With dry set it reads and decides but sends nothing.
export async function sweep(
  opts: { dry?: boolean; log?: (...a: unknown[]) => void } = {},
): Promise<SweepResult> {
  const log = opts.log ?? console.log;
  const result: SweepResult = {
    vaults: 0,
    active: 0,
    pending: 0,
    sent: [],
    errors: 0,
  };
  const accounts = await rpc.getProgramAccounts(program, {
    filters: [{ dataSize: 199 }],
  });
  result.vaults = accounts.length;
  if (!accounts.length) return result;
  const quotes = await market();
  for (const { account } of accounts) {
    try {
      const owner = pk(decode(account.data).owner);
      const s = await inspect(owner, quotes, false);
      if (s.active && !s.paused) result.active++;
      if (opts.dry) {
        if (
          s.active &&
          !s.paused &&
          plan(s.pocket, s.limit, s.cautious).moved.length
        )
          result.pending++;
        continue;
      }
      const sig = await runKeeper(owner, s, local("keeper"));
      if (sig) {
        result.sent.push(sig);
        log(new Date(), String(owner), sig);
      }
    } catch (e) {
      result.errors++;
      console.error(e instanceof Error ? e.message : "Keeper failed");
    }
  }
  return result;
}
