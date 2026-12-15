import { sweep } from "@dropsafe/shared/sweep";
const dry = process.argv.includes("--dry");
do {
  try {
    const r = await sweep({ dry });
    if (dry) console.log(JSON.stringify(r));
  } catch (e) {
    console.error(e instanceof Error ? e.message : "Keeper failed");
  }
  if (dry || process.argv.includes("--once")) break;
  await new Promise((r) => setTimeout(r, 60000));
} while (true);
