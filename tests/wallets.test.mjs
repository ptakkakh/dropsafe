import test from "node:test";
import assert from "node:assert/strict";
import { discover } from "../packages/shared/wallets.mjs";
import { Keypair, Transaction, SystemProgram } from "@solana/web3.js";
const chain = "solana:devnet";
const sign = "solana:signTransaction";
function standard(name) {
  const kp = Keypair.generate();
  const account = {
    address: String(kp.publicKey),
    chains: [chain],
    features: [sign],
  };
  const wallet = {
    name,
    chains: [chain],
    accounts: [account],
    features: {
      "standard:connect": { connect: async () => ({ accounts: [account] }) },
      [sign]: {
        signTransaction: async (input) => {
          assert.equal(input.account, account);
          assert.equal(input.chain, chain);
          const tx = Transaction.from(input.transaction);
          tx.partialSign(kp);
          return [{ signedTransaction: tx.serialize() }];
        },
      },
    },
  };
  return { wallet, kp };
}
test("detect and deduplicate registered and injected wallets", () => {
  const { wallet } = standard("Phantom");
  const injected = { connect() {}, signTransaction() {} };
  const results = discover(
    [
      wallet,
      standard("Another wallet").wallet,
      { ...wallet, name: "Mainnet", chains: ["solana:mainnet"] },
      { ...wallet, name: "Unsupported", features: {} },
    ],
    { phantom: { solana: injected }, solflare: { ...injected } },
  );
  assert.deepEqual(
    results.map((w) => w.name),
    ["Another wallet", "Phantom", "Solflare"],
  );
});
test("standard signing preserves other signatures", async () => {
  const { wallet, kp } = standard("Any wallet");
  const [adapter] = discover([wallet], {});
  await adapter.connect();
  const mint = Keypair.generate();
  const tx = new Transaction({
    feePayer: kp.publicKey,
    recentBlockhash: String(Keypair.generate().publicKey),
  });
  tx.add(
    SystemProgram.transfer({
      fromPubkey: mint.publicKey,
      toPubkey: kp.publicKey,
      lamports: 1,
    }),
  );
  tx.partialSign(mint);
  const result = await adapter.signTransaction(tx);
  assert.ok(result.verifySignatures());
  wallet.accounts = [];
  assert.equal(adapter.publicKey, undefined);
});
test("wallet with only signAndSend can use devnet", async () => {
  const { wallet } = standard("Send");
  const method = "solana:signAndSendTransaction";
  delete wallet.features[sign];
  wallet.accounts[0].features = [method];
  wallet.features[method] = {
    signAndSendTransaction: async (input) => {
      assert.equal(input.chain, chain);
      return [{ signature: new Uint8Array(64) }];
    },
  };
  const [adapter] = discover([wallet], {});
  await adapter.connect();
  assert.equal(
    (await adapter.signTransaction({ serialize: () => new Uint8Array() }))
      .submitted,
    "1".repeat(64),
  );
});
