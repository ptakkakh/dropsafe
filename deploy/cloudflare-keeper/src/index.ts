// Cloudflare Worker wrapper around the same sweep the Node keeper runs
// (apps/worker/src/keeper.ts). Outbound requests only; nothing is served.
const NAMES = ["KEEPER_JSON", "COINGECKO_API_KEY", "DEVNET_RPC", "CG_PRO"];
async function run(env: Record<string, string | undefined>) {
  // The shared package reads process.env when it loads, so fill it first and import after.
  for (const n of NAMES) if (env[n] !== undefined) process.env[n] = env[n];
  const { sweep } = await import("../../../packages/shared/src/sweep.ts");
  const r = await sweep({ dry: env.DRY_RUN === "1" });
  console.log(JSON.stringify({ dry: env.DRY_RUN === "1", ...r }));
  if (r.errors) throw new Error(r.errors + " vault(s) failed");
}
export default {
  async scheduled(_event: unknown, env: Record<string, string | undefined>) {
    await run(env);
  },
  async fetch() {
    return new Response("Not found", { status: 404 });
  },
};
