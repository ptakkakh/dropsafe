import {
  rpc,
  local,
  inspect,
  build,
  program,
  runKeeper,
  ix,
  pk,
} from "../../packages/shared/src/network.ts";
import { sendAndConfirmTransaction, Transaction } from "@solana/web3.js";
import assert from "node:assert/strict";
const k = local("keeper"),
  a = local("tester"),
  g = local("guardian"),
  o = a.publicKey;
const read = () => inspect(o, undefined, false);
assert.ok((await rpc.getAccountInfo(program))?.executable, "Program missing");
let s = await read();
async function act(action, args = {}, signer = a) {
  const tx = build(action, signer.publicKey, o, s, args, k.publicKey);
  tx.feePayer = o;
  const sig = await sendAndConfirmTransaction(
    rpc,
    tx,
    action === "fund" ? [a, k] : signer === a ? [a] : [a, signer],
    { commitment: "confirmed" },
  );
  console.log(action, sig);
  s = await read();
}
if (!s.active) await act("fund");
if (!s.active)
  await act("save", {
    guardian: String(g.publicKey),
    limit: 500,
    cautious: false,
  });
assert.equal(s.limit, 500);
console.log("sweep", await runKeeper(o, s, k));
s = await read();
const token = s.vault.find((t) => t.qty > 0);
assert.ok(token);
if (!s.request) await act("request", { mint: token.mint });
assert.ok(s.request.time > Date.now() + 71 * 3600000);
const tx = build("execute", o, o, s, {}, k.publicKey);
const check = await rpc.simulateTransaction(tx, [a]);
assert.ok(check.value.logs.some((x) => x.includes("Locked")));
console.log("Early withdrawal rejected");
await act("cancel", {}, g);
assert.equal(s.request, null);
console.log("Verified", s.vaultAddress);
