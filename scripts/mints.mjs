import { local, rpc, mints } from "../packages/shared/src/network.ts";
import { createMint } from "@solana/spl-token";
const k = local("keeper");
for (const [i, name] of ["usdc", "bonk"].entries()) {
  if (!(await rpc.getAccountInfo(mints[i])))
    console.log(
      String(
        await createMint(rpc, k, k.publicKey, null, 6, local(name), {
          commitment: "confirmed",
        }),
      ),
    );
}
