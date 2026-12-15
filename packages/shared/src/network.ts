import type { Quote, Portfolio } from "./engine.ts";
type Snapshot = Awaited<ReturnType<typeof inspect>>;
export type ActionArgs = {
  limit?: number;
  guardian?: string;
  paused?: boolean;
  cautious?: boolean;
  mint?: string;
};
import {
  Connection,
  PublicKey,
  TransactionInstruction,
  Transaction,
  SystemProgram,
  Keypair,
} from "@solana/web3.js";
import {
  getAssociatedTokenAddressSync as ata,
  createAssociatedTokenAccountIdempotentInstruction as createAta,
  createApproveInstruction,
  createRevokeInstruction,
  createMintToInstruction,
  unpackAccount,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { SYSVAR_CLOCK_PUBKEY } from "@solana/web3.js";
import bs58 from "bs58";
import { market } from "./market.ts";
import { plan } from "./engine.ts";
export const rpc = new Connection(
  process.env.DEVNET_RPC || "https://api.devnet.solana.com",
  "confirmed",
);
export const pk = (x: string | Uint8Array) => new PublicKey(x);
export const program = pk("CRuJfRMBgNwH1e6NeHY39me5Bg9mAB8L2ACtgc7E7EPs");
export const vaultFor = (owner: PublicKey) =>
  PublicKey.findProgramAddressSync(
    [Buffer.from("vault"), owner.toBuffer()],
    program,
  )[0];
// Next runs from apps/web. The keeper and CLI run from the repository root.
const localDir = path.resolve(
  process.cwd(),
  process.cwd().endsWith(path.join("apps", "web")) ? "../../.local" : ".local",
);
const mintFile = path.join(localDir, "mints.json");
export function local(name: string) {
  const bytes =
    name === "keeper" && process.env.KEEPER_JSON
      ? process.env.KEEPER_JSON
      : fs.readFileSync(path.join(localDir, name + ".json"), "utf8");
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(bytes)));
}
export const mints: PublicKey[] = fs.existsSync(mintFile)
  ? JSON.parse(fs.readFileSync(mintFile, "utf8")).map(pk)
  : [
      pk("52XQTJbKDHbeytyBGZFgwLrweLUTP9jgL2hzodqJMTUK"),
      pk("Cen355CpHYZFfRrDwNVpT6uPZVBiqy8gfkeicpLMihv4"),
    ];
const account = (pubkey: PublicKey, isWritable = false, isSigner = false) => ({
  pubkey,
  isWritable,
  isSigner,
});
export function ix(
  name: string,
  actor: PublicKey,
  owner: PublicKey,
  data: Buffer[] = [],
  mint?: PublicKey,
) {
  const vault = vaultFor(owner);
  const keys = [account(actor, false, true), account(vault, true)];
  if (name === "init_vault") {
    keys[0].isWritable = true;
    keys.push(account(SystemProgram.programId));
  }
  if (mint)
    keys.push(
      account(ata(mint, owner), true),
      account(ata(mint, vault, true), true),
      account(TOKEN_PROGRAM_ID),
    );
  const tag = createHash("sha256")
    .update("global:" + name)
    .digest()
    .subarray(0, 8);
  return new TransactionInstruction({
    programId: program,
    keys,
    data: Buffer.concat([tag, ...data]),
  });
}
export function u64(n: number | bigint | string) {
  const b = Buffer.alloc(8);
  b.writeBigUInt64LE(BigInt(n));
  return b;
}
export function decode(b: Buffer) {
  const key = (i: number) => pk(b.subarray(i, i + 32)).toString();
  return {
    owner: key(8),
    guardian: key(40),
    keeper: key(72),
    next: b.readBigInt64LE(168)
      ? { time: Number(b.readBigInt64LE(168)) * 1000, name: key(104) }
      : null,
    request: b.readBigUInt64LE(184)
      ? {
          time: Number(b.readBigInt64LE(176)) * 1000,
          mint: key(136),
          raw: b.readBigUInt64LE(184).toString(),
        }
      : null,
    limit: b.readUInt32LE(193),
    cautious: !!b[197],
    paused: !!b[198],
  };
}
export async function inspect(
  owner: PublicKey,
  quotes?: Quote[],
  history = true,
) {
  const vault = vaultFor(owner);
  const addresses = [
    owner,
    vault,
    ...mints.map((m) => ata(m, owner)),
    ...mints.map((m) => ata(m, vault, true)),
    SYSVAR_CLOCK_PUBKEY,
  ];
  const [infos, prices, sigs] = await Promise.all([
    rpc.getMultipleAccountsInfo(addresses),
    quotes || market().catch(() => null),
    history ? rpc.getSignaturesForAddress(vault, { limit: 12 }) : [],
  ]);
  if (!prices && !history) throw Error("CoinGecko offline");
  const assets: Quote[] =
    prices ||
    ["SOL", "USDC", "BONK"].map((symbol) => ({
      symbol,
      price: 0,
      direct: true,
      sigma: 0,
    }));
  const config = infos[1] ? decode(infos[1].data) : null;
  const token = (i: number, safe: boolean) => {
    const pos = i + (safe ? 4 : 2);
    const a = infos[pos] && unpackAccount(addresses[pos], infos[pos]);
    const amount = a?.amount || 0n;
    return {
      ...assets[i + 1],
      mint: mints[i].toString(),
      raw: String(amount),
      qty: Number(amount) / 1e6,
      approved: !!a?.delegate?.equals(vault) && a.delegatedAmount >= amount,
      other: !!a?.delegate && !a.delegate.equals(vault),
    };
  };
  const sol = (infos[0]?.lamports || 0) / 1e9;
  if (!infos[6]) throw Error("Devnet clock unavailable");
  const clock = Number(infos[6].data.readBigInt64LE(32)) * 1000;
  return {
    clock,
    offline: !prices,
    address: String(owner),
    vaultAddress: String(vault),
    active: !!config,
    limit: 500,
    guardian: "",
    cautious: false,
    ...config,
    pocket: [
      { ...assets[0], qty: sol, readonly: true },
      token(0, false),
      token(1, false),
    ],
    vault: [token(0, true), token(1, true)],
    log: sigs
      .filter((s) => !s.err)
      .map((s) => ({
        now: (s.blockTime ?? 0) * 1000,
        title: "Vault transaction",
        sig: s.signature,
      })),
  } satisfies Portfolio & { clock: number; keeper?: string; owner?: string };
}
const names = {
  init_vault: "Vault created",
  configure: "Settings updated",
  set_guardian: "Guardian change requested",
  apply_guardian: "Guardian changed",
  sweep: "Moved to vault",
  cancel_withdrawal: "Withdrawal cancelled",
  request_withdrawal: "Withdrawal requested",
  execute_withdrawal: "Withdrawal claimed",
};
export async function historyFor(owner: PublicKey) {
  const vault = vaultFor(owner);
  const sigs = (await rpc.getSignaturesForAddress(vault, { limit: 12 })).filter(
    (s) => !s.err,
  );
  if (!sigs.length) return [];
  const txs = await rpc.getParsedTransactions(
    sigs.map((s) => s.signature),
    { maxSupportedTransactionVersion: 0, commitment: "confirmed" },
  );
  return sigs.map((s, i) => {
    const actions = [];
    for (const ix of txs[i]?.transaction.message.instructions || []) {
      if (!("data" in ix) || !ix.programId.equals(program)) continue;
      const data = Buffer.from(bs58.decode(ix.data));
      for (const [name, title] of Object.entries(names)) {
        if (
          !data.subarray(0, 8).equals(
            createHash("sha256")
              .update("global:" + name)
              .digest()
              .subarray(0, 8),
          )
        )
          continue;
        if (name === "sweep") {
          const mint = txs[i]?.meta?.postTokenBalances?.find(
            (t) =>
              t.owner === String(vault) &&
              ata(pk(t.mint), vault, true).equals(ix.accounts[3]),
          )?.mint;
          actions.push(
            title +
              " · " +
              (Number(data.readBigUInt64LE(8)) / 1e6).toLocaleString("en-US", {
                maximumFractionDigits: 6,
              }) +
              " " +
              (mint === String(mints[0]) ? "USDC" : "BONK"),
          );
        } else actions.push(title);
      }
    }
    return {
      now: (s.blockTime ?? 0) * 1000,
      title: actions.join(" / ") || "Vault transaction",
      sig: s.signature,
    };
  });
}
export async function pendingFor(user: PublicKey) {
  const accounts = await rpc.getProgramAccounts(program, {
    filters: [
      { dataSize: 199 },
      { memcmp: { offset: 40, bytes: String(user) } },
    ],
  });
  return accounts
    .map((a) => decode(a.account.data))
    .filter((c) => c.request)
    .map((c) => c.owner);
}
export function build(
  action: string,
  actor: PublicKey,
  owner: PublicKey,
  s: Snapshot,
  args: ActionArgs,
  keeper: PublicKey,
) {
  const tx = new Transaction(),
    v = vaultFor(owner);
  if (action !== "cancel" && !owner.equals(actor))
    throw Error("Owner access required");
  const manage = (name: string, ...data: Buffer[]) =>
    tx.add(ix(name, actor, owner, data));
  if (action === "fund") {
    for (const [i, m] of mints.entries()) {
      const dest = ata(m, owner);
      tx.add(
        createAta(actor, dest, owner, m),
        createMintToInstruction(
          m,
          dest,
          keeper,
          i ? 500000000000000n : 250000000n,
        ),
      );
    }
  } else if (action === "save") {
    const { limit, cautious, paused } = args;
    if (
      typeof limit !== "number" ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100000000
    )
      throw Error("Invalid limit");
    const settings = Buffer.alloc(5);
    settings.writeUInt32LE(limit);
    settings[4] = Number(!!cautious);
    if (!args.guardian) throw Error("Choose a guardian");
    const g = pk(args.guardian);
    if (!PublicKey.isOnCurve(g.toBytes()) || g.equals(owner))
      throw Error("Choose a different guardian address");
    if (!s.active)
      manage("init_vault", g.toBuffer(), keeper.toBuffer(), settings);
    else {
      manage("configure", settings, Buffer.from([Number(!!paused)]));
      if (String(g) !== s.guardian && String(g) !== s.next?.name)
        manage("set_guardian", g.toBuffer());
    }
    for (const [i, m] of mints.entries()) {
      const a = ata(m, owner);
      const balance = s.pocket[i + 1];
      if ("other" in balance && balance.other)
        throw Error("Token already has another delegate");
      tx.add(createAta(actor, a, owner, m));
      if (paused) tx.add(createRevokeInstruction(a, owner));
      else
        tx.add(
          createAta(actor, ata(m, v, true), v, m),
          createApproveInstruction(a, v, owner, 18446744073709551615n),
        );
    }
  } else if (action === "request") {
    const token = s.vault.find((t) => t.mint === args.mint && t.qty > 0);
    if (!token) throw Error("Insufficient funds");
    manage("request_withdrawal", pk(token.mint).toBuffer(), u64(token.raw));
  } else if (action === "cancel") manage("cancel_withdrawal");
  else if (action === "apply") manage("apply_guardian");
  else if (action === "execute") {
    if (!s.request) throw Error("No withdrawal requested");
    const mint = pk(s.request.mint);
    tx.add(
      createAta(actor, ata(mint, owner), owner, mint),
      ix("execute_withdrawal", actor, owner, [], mint),
    );
  } else throw Error("Unknown action");
  return tx;
}
export async function runKeeper(
  owner: PublicKey,
  s: Snapshot,
  keeper: Keypair,
) {
  if (!s.active || s.paused || s.keeper !== String(keeper.publicKey)) return;
  const { moved } = plan(s.pocket, s.limit, s.cautious);
  const tx = new Transaction();
  for (const t of moved) {
    if (!t.approved || !t.raw || !t.mint) continue;
    const n = BigInt(Math.ceil(t.qty * 1e6)),
      raw = BigInt(t.raw);
    if (n > 0n)
      tx.add(
        ix(
          "sweep",
          keeper.publicKey,
          owner,
          [u64(n > raw ? raw : n)],
          pk(t.mint),
        ),
      );
  }
  if (tx.instructions.length) {
    // Poll for confirmation instead of a WebSocket subscription, which Workers cannot hold open.
    tx.feePayer = keeper.publicKey;
    tx.recentBlockhash = (await rpc.getLatestBlockhash()).blockhash;
    tx.sign(keeper);
    const sig = await rpc.sendRawTransaction(tx.serialize(), {
      preflightCommitment: "confirmed",
    });
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      const {
        value: [state],
      } = await rpc.getSignatureStatuses([sig]);
      if (state?.err) throw Error("Keeper transaction rejected");
      if (["confirmed", "finalized"].includes(state?.confirmationStatus ?? ""))
        return sig;
    }
    throw Error("Keeper transaction not confirmed · " + sig);
  }
}
