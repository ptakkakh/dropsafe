import { chromium } from "playwright";
import assert from "node:assert/strict";
import {
  Keypair,
  Transaction,
  SystemProgram,
  PublicKey,
} from "@solana/web3.js";
const browser = await chromium.launch({ channel: "chrome" });
const url = "http://127.0.0.1:3180/";
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
p.setDefaultTimeout(12500);
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
p.on("pageerror", (err) => console.error(err.message));
async function checkWalletAccount() {
  assert.equal(
    await p.getByText("Local Devnet wallet", { exact: true }).count(),
    0,
  );
  await click("Wallet account");
  const account = p.getByRole("dialog", { name: "Local Devnet wallet" });
  await account.getByRole("button", { name: "Copy address" }).waitFor();
  await account.getByRole("link", { name: "Get test SOL" }).waitFor();
  await account.getByRole("button", { name: "Close", exact: true }).click();
  await account.waitFor({ state: "hidden" });
}
try {
  for (const reducedMotion of ["reduce", "no-preference"]) {
    const demo = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion,
    });
    await demo.goto(url);
    await demo.getByRole("button", { name: "Connect wallet" }).first().click();
    await demo
      .locator("dialog")
      .getByRole("button", { name: "Try demo" })
      .click();
    if (reducedMotion === "no-preference") {
      await demo.locator(".passage").waitFor();
      await demo.keyboard.press("Escape");
    }
    await demo.waitForURL("**/demo/start");
    assert.equal(await demo.locator(".passage").count(), 0);
    await demo.close();
  }
  console.log("PASS mobile wallet demo, reduced motion and Escape");
  await p.goto(url);
  await click("Connect wallet");
  await p.evaluate(() => {
    const feature = "solana:signTransaction";
    for (const name of ["Example wallet", "Test wallet"]) {
      window.dispatchEvent(
        new CustomEvent("wallet-standard:register-wallet", {
          detail: ({ register }) => {
            const off = register({
              name,
              chains: ["solana:devnet"],
              features: {
                "standard:connect": { connect() {} },
                [feature]: { signTransaction() {} },
              },
            });
            if (name === "Test wallet") window.unregister = off;
          },
        }),
      );
    }
  });
  await p.getByText("Example wallet").waitFor();
  assert.equal(await p.locator(".detected button").count(), 2);
  await p.evaluate(() => window.unregister());
  await p
    .getByText("Test wallet", { exact: true })
    .waitFor({ state: "detached" });
  await click("Local wallet");
  await p.getByText("Display currency").waitFor();
  await click("Skip");
  await checkWalletAccount();
  const readAddress = () =>
    p.evaluate(async () => {
      const db = await new Promise((ok) => {
        const r = indexedDB.open("dropsafe-devnet");
        r.onsuccess = () => ok(r.result);
      });
      const pair = await new Promise((ok) => {
        const r = db.transaction("signers").objectStore("signers").get("owner");
        r.onsuccess = () => ok(r.result);
      });
      if (pair.privateKey.extractable) throw Error("Extractable key");
      const bytes = await crypto.subtle.exportKey("raw", pair.publicKey);
      db.close();
      return [...new Uint8Array(bytes)];
    });
  const original = await readAddress();
  await p.reload();
  await click("Local wallet");
  await checkWalletAccount();
  assert.deepEqual(await readAddress(), original);
  const owner = new PublicKey(Uint8Array.from(original));
  let signed = false;
  await p.route("**/api/devnet", async (route) => {
    const params = route.request().postDataJSON();
    if (params.action === "fund") {
      const tx = new Transaction({
        feePayer: owner,
        recentBlockhash: String(Keypair.generate().publicKey),
      });
      tx.add(
        SystemProgram.transfer({
          fromPubkey: owner,
          toPubkey: owner,
          lamports: 0,
        }),
      );
      return route.fulfill({
        json: {
          tx: tx.serialize({ requireAllSignatures: false }).toString("base64"),
        },
      });
    }
    if (params.action === "submit") {
      signed = Transaction.from(
        Buffer.from(params.raw, "base64"),
      ).verifySignatures();
      return route.fulfill({ json: { error: "Test complete" } });
    }
    return route.continue();
  });
  await click("Get test tokens");
  await p.getByText("Test complete").waitFor();
  assert.ok(signed);
  console.log(
    "PASS registration, local wallet persistence, non-exportable key and offline signature",
  );
} catch (error) {
  console.log((await p.locator("body").innerText()).slice(-400));
  throw error;
} finally {
  await browser.close();
}
