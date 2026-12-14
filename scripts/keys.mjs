import { Keypair } from "@solana/web3.js";
import fs from "node:fs";
const mints = [];
fs.mkdirSync(".local", { recursive: true });
for (const name of ["keeper", "usdc", "bonk", "tester", "guardian"]) {
  const file = ".local/" + name + ".json";
  if (!fs.existsSync(file))
    fs.writeFileSync(file, JSON.stringify([...Keypair.generate().secretKey]), {
      mode: 0o600,
    });
  const kp = Keypair.fromSecretKey(
    Uint8Array.from(JSON.parse(fs.readFileSync(file))),
  );
  console.log(name, kp.publicKey.toString());
  if (["usdc", "bonk"].includes(name)) mints.push(kp.publicKey.toString());
}
fs.writeFileSync(".local/mints.json", JSON.stringify(mints));
