import { spawn } from "node:child_process";
for (const args of [
  [
    "--env-file-if-exists=.env.local",
    "apps/web/node_modules/next/dist/bin/next",
    "start",
    "apps/web",
    "-H",
    "127.0.0.1",
    "-p",
    "3180",
  ],
  ["--env-file-if-exists=.env.local", "apps/worker/src/keeper.ts"],
]) {
  const child = spawn(process.execPath, args, {
    stdio: "inherit",
    windowsHide: true,
  });
  child.on("exit", (code) => process.exit(code || 0));
  process.on("exit", () => child.kill());
}
