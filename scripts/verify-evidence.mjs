import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import bs58 from "bs58";

const data = JSON.parse(readFileSync("evidence/devnet.json", "utf8"));
assert.equal(data.cluster, "devnet");
const artifact = readFileSync("chain/artifacts/dropsafe-devnet.so");
assert.equal(createHash("sha256").update(artifact).digest("hex"), data.sha256);
assert.equal(bs58.decode(data.program).length, 32);
assert.equal(bs58.decode(data.vault).length, 32);
assert.ok(artifact.includes(bs58.decode(data.program)));
for (const file of [
  "chain/Anchor.toml",
  "chain/programs/dropsafe/src/lib.rs",
  "packages/shared/src/network.ts",
])
  assert.ok(readFileSync(file, "utf8").includes(data.program), file);
const signatures = ["initialize", "sweep", "request", "veto"].map(
  (key) => data.transactions[key],
);
assert.equal(new Set(signatures).size, 4);
for (const sig of signatures) assert.equal(bs58.decode(sig).length, 64);
console.log(
  "Program digest, addresses and Devnet transaction references match the manifest.",
);
