import {
  local,
  rpc,
  program,
  decode,
  inspect,
  runKeeper,
  pk,
} from "@dropsafe/shared/network";
import { market } from "@dropsafe/shared/market";
async function tick() {
  const accounts = await rpc.getProgramAccounts(program, {
    filters: [{ dataSize: 199 }],
  });
  if (!accounts.length) return;
  const quotes = await market();
  for (const { account } of accounts) {
    try {
      const owner = pk(decode(account.data).owner);
      const sig = await runKeeper(
        owner,
        await inspect(owner, quotes, false),
        local("keeper"),
      );
      if (sig) console.log(new Date(), String(owner), sig);
    } catch (e) {
      console.error(e instanceof Error ? e.message : "Keeper failed");
    }
  }
}
do {
  try {
    await tick();
  } catch (e) {
    console.error(e instanceof Error ? e.message : "Keeper failed");
  }
  if (process.argv.includes("--once")) break;
  await new Promise((r) => setTimeout(r, 60000));
} while (true);
