import { Keypair, SystemProgram, Transaction } from "@solana/web3.js";
import {
  TOKEN_PROGRAM_ID,
  createInitializeMintInstruction,
  createAssociatedTokenAccountInstruction,
  getAssociatedTokenAddressSync as ata,
  createMintToInstruction,
  createApproveInstruction,
  unpackAccount,
} from "@solana/spl-token";
import { program, ix, u64, vaultFor } from "../../packages/shared/src/network.ts";
const [owner, guardian, keeper, mint] = Array.from({ length: 4 }, () =>
  Keypair.generate(),
);
const o = owner.publicKey,
  m = mint.publicKey,
  v = vaultFor(o),
  p = ata(m, o),
  a = ata(m, v, true);
const transactions = [];
function send(ixs, extra = []) {
  const tx = new Transaction({
    feePayer: o,
    recentBlockhash: process.argv[2],
  }).add(...ixs);
  tx.sign(owner, ...extra);
  transactions.push(tx.serialize().toString("base64"));
}
send(
  [
    SystemProgram.createAccount({
      fromPubkey: o,
      newAccountPubkey: m,
      lamports: 2000000,
      space: 82,
      programId: TOKEN_PROGRAM_ID,
    }),
    createInitializeMintInstruction(m, 6, o, null),
    createAssociatedTokenAccountInstruction(o, p, o, m),
    createMintToInstruction(m, p, o, 1000),
  ],
  [mint],
);
send([
  ix("init_vault", o, o, [
    guardian.publicKey.toBuffer(),
    keeper.publicKey.toBuffer(),
    Buffer.from([100, 0, 0, 0, 0]),
  ]),
  createAssociatedTokenAccountInstruction(o, a, v, m),
  createApproveInstruction(p, v, o, 1000),
]);

send([ix("sweep", guardian.publicKey, o, [u64(900)], m)], [guardian]);
send([ix("sweep", keeper.publicKey, o, [u64(900)], m)], [keeper]);
send([ix("request_withdrawal", o, o, [m.toBuffer(), u64(900)])]);
send([ix("execute_withdrawal", o, o, [], m)]);
console.log(JSON.stringify({ program, owner: o, pocket: p, transactions }));
