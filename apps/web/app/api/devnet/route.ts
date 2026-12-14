import {
  pk,
  rpc,
  inspect,
  build,
  local,
  runKeeper,
  program,
  historyFor,
  pendingFor,
} from "@dropsafe/shared/network";
import type { ActionArgs } from "@dropsafe/shared/network";
import { Transaction } from "@solana/web3.js";
export const runtime = "nodejs";
export async function POST(req: Request) {
  try {
    if (req.headers.get("content-type") !== "application/json")
      return Response.json({ error: "JSON" }, { status: 400 });
    const {
      action,
      address,
      actor = address,
      raw,
      ...args
    } = (await req.json()) as ActionArgs & {
      action: string;
      address: string;
      actor?: string;
      raw?: string;
    };
    const owner = pk(address),
      user = pk(actor);
    if (action === "history") return Response.json(await historyFor(owner));
    if (action === "pending") return Response.json(await pendingFor(owner));
    if (action === "submit" || action === "confirm") {
      let sig;
      if (action === "confirm") {
        if (
          typeof raw !== "string" ||
          !/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(raw)
        )
          throw Error("Invalid signature");
        sig = raw;
      } else {
        if (typeof raw !== "string") throw Error("Invalid transaction");
        const tx = Transaction.from(Buffer.from(raw, "base64"));
        if (
          !tx.instructions.some(
            (i) =>
              i.programId.equals(program) ||
              i.keys.some(
                (k) => k.isSigner && k.pubkey.equals(local("keeper").publicKey),
              ),
          )
        )
          throw Error("Invalid transaction");
        if (!tx.feePayer?.equals(user) || !tx.verifySignatures())
          throw Error("Invalid signature");
        sig = await rpc.sendRawTransaction(tx.serialize(), {
          preflightCommitment: "confirmed",
        });
      }
      for (let i = 0; i < 35; i++) {
        await new Promise((r) => setTimeout(r, 950));
        const {
          value: [state],
        } = await rpc.getSignatureStatuses([sig]);
        if (state?.err) throw Error("Transaction rejected");
        if (
          ["confirmed", "finalized"].includes(state?.confirmationStatus ?? "")
        )
          return Response.json({ sig });
      }
      throw Error("Check the status in Explorer using this signature · " + sig);
    }
    const s = await inspect(owner, undefined, action !== "sync");
    if (s.offline && action === "save" && !args.paused)
      throw Error("CoinGecko offline");
    if (action === "read")
      return Response.json({ ...s, offset: s.clock - Date.now() });
    const keeper = local("keeper");
    if (action === "sync") {
      const sig = await runKeeper(owner, s, keeper);
      return Response.json({ sig });
    }
    const tx = build(action, user, owner, s, args, keeper.publicKey);
    tx.feePayer = user;
    tx.recentBlockhash = (await rpc.getLatestBlockhash()).blockhash;
    if (action === "fund") tx.partialSign(keeper);
    return Response.json({
      tx: tx.serialize({ requireAllSignatures: false }).toString("base64"),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    const error = msg.includes("429")
      ? "Too many requests. Try again in a minute."
      : msg.includes("CoinGecko")
        ? "CoinGecko data is unavailable. Try again later."
        : msg.includes("Public key") || msg.includes("base58")
          ? "Invalid Solana address."
          : /^(Choose|Token already|Check the status|Insufficient funds|Invalid limit)/.test(
                msg,
              )
            ? msg
            : "Devnet request failed. Check your SOL balance and refresh.";
    return Response.json({ error }, { status: 400 });
  }
}
