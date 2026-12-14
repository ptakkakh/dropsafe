import { chromium } from "playwright";
import { local, program } from "../packages/shared/src/network.ts";
import { Transaction } from "@solana/web3.js";
const record = process.argv.includes("--record");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    recordVideo: record
      ? { dir: ".videos", size: { width: 1440, height: 1000 } }
      : undefined,
  });
  page.setDefaultTimeout(35000);
  const caption = async (line, ms = 3800) => {
    if (!record) return;
    await page.evaluate((text) => {
      let c = document.querySelector("#caption");
      if (!c) {
        c = document.createElement("div");
        c.id = "caption";
        document.body.appendChild(c);
      }
      Object.assign(c.style, {
        position: "fixed",
        bottom: 0,
        left: 0,
        width: "100%",
        background: "#181915",
        color: "white",
        padding: "23px 10px",
        textAlign: "center",
        fontSize: "23px",
        fontWeight: 650,
        zIndex: 9999,
        pointerEvents: "none",
        borderTop: "4px solid #ffd126",
      });
      c.textContent = text;
    }, line);
    await page.waitForTimeout(ms);
  };
  const url = "http://127.0.0.1:3180";
  page.on("pageerror", (e) => console.log(e.message));
  const owner = local("tester"),
    guardian = local("guardian");
  let signer = owner;
  await page.exposeFunction("testSign", (arr) => {
    const tx = Transaction.from(Buffer.from(arr));
    if (
      !tx.instructions.every((i) => i.programId.equals(program)) &&
      !(
        tx.signatures.some(
          (s) => s.publicKey.equals(local("keeper").publicKey) && s.signature,
        ) && tx.verifySignatures(false)
      )
    )
      throw Error("Unexpected transaction");
    tx.partialSign(signer);
    return [...tx.serialize()];
  });
  await page.addInitScript(
    ({ address }) => {
      window.solana = {
        isPhantom: true,
        publicKey: address,
        connect: async () => {},
        disconnect: () => {},
        async signTransaction(tx) {
          return {
            serialize: () =>
              window.testSign(
                Array.from(tx.serialize({ requireAllSignatures: false })),
              ),
          };
        },
      };
    },
    { address: String(owner.publicKey) },
  );
  await page.addInitScript(() => {
    window.addEventListener("load", () => {
      window.solana.signTransaction = async (tx) => {
        const bytes = await window.testSign(
          Array.from(tx.serialize({ requireAllSignatures: false })),
        );
        return tx.constructor.from(new Uint8Array(bytes));
      };
    });
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const snap = async (file) => {
    await page.waitForTimeout(1250);
    await page.screenshot({ path: file + ".png", fullPage: true });
  };
  await page.goto(url);
  await snap("desktop");
  await caption(
    "If someone forces you to unlock your phone, how much crypto could they take in ten minutes?",
    5000,
  );
  if (!record) await page.setViewportSize({ width: 390, height: 844 });
  await snap("mobile");
  await click("Try demo");
  await page.locator(".passage").waitFor({ state: "detached" });
  await caption(
    "Set a spending limit for the tokens you carry on your phone.",
    3100,
  );
  await click("Next");
  await caption("Dropsafe moves excess tokens to your own vault.", 3200);
  await click("Next");
  await caption(
    "A trusted contact can cancel a withdrawal during the 72-hour waiting period.",
    3900,
  );
  await click("Open pocket");
  await page.waitForTimeout(record ? 1600 : 0);
  await click("Skip");
  await caption(
    "Simulation   /   $3,500 on paper. About $2,300 could be cashed out quickly.",
    4800,
  );
  await page.locator("details").last().locator("summary").click();
  await page.locator("details").last().scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 480);
  await caption(
    "Pool depth, slippage and token risk change the estimate. A direct transfer can still move more.",
    5200,
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await click("Set limit");
  await page.waitForTimeout(record ? 3200 : 0);
  await click("Save in demo");
  await caption(
    "The owner chooses a limit of $125. The excess moves into a time-locked vault.",
    4000,
  );
  if (!record) {
    await click("Vault");
    await caption("What if someone demands an immediate withdrawal?", 3500);
    await click("Withdraw");
    await click("Withdraw all");
    await click("Cancel as Alex");
    await click("History");
    await snap("demo");
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(url);
  await caption(
    "Live Solana Devnet   /   Two local test signers stand in for wallet extensions.",
    4200,
  );
  await click("Connect wallet");
  if (record) await page.waitForTimeout(1700);
  await click("Phantom");
  await click("Skip");
  await page.getByText("Pocket assets").waitFor();
  await snap("pocket");
  await caption(
    "CoinGecko supplies live prices, BONK liquidity, risk flags and hourly candles.",
    4700,
  );
  if (record) {
    await caption(
      "Watch the vault balance. We will add 250 test USDC and 500 million test BONK.",
      4000,
    );
    await click("Get test tokens");
    await page
      .getByText("Confirmed on Devnet", { exact: false })
      .first()
      .waitFor();
    await page.locator(".toast").waitFor({ state: "hidden" });
    await caption(
      "The keeper moved the excess using SPL delegation. The owner kept the spending limit.",
      4800,
    );
    await click("History");
    await page
      .getByText(/Moved to vault/)
      .first()
      .waitFor();
    await caption(
      "Each transfer is verifiable in Solana Explorer. The vault program restricts the destination.",
      4500,
    );
  }

  await click("Vault");
  await caption("What if someone demands an immediate withdrawal?", 3500);
  await click("Withdraw");
  await page.locator("dialog .yellow").first().click();
  await page.getByText("Copy guardian link").waitFor();
  await snap("vault");
  await caption(
    "The on-chain clock starts at 72 hours. Only the original owner can receive the funds.",
    5200,
  );
  signer = guardian;
  await page.goto(url + "/?guardian=" + owner.publicKey);
  await page.evaluate((a) => {
    window.solana.publicKey = a;
  }, String(guardian.publicKey));
  await click("Phantom");
  await page.getByText("Cancel withdrawal").waitFor();
  await caption(
    "The trusted contact opens the request with a separate key. They can veto but cannot withdraw.",
    5300,
  );
  await click("Cancel withdrawal");
  await page.getByText("Cancel withdrawal").waitFor({ state: "hidden" });
  await caption("Withdrawal cancelled. The funds remain in the vault.", 3800);
  await click("History");
  await page.getByText("Withdrawal cancelled").first().waitFor();
  await caption(
    "Dropsafe   /   A spending limit for your phone. A time lock for the rest.",
    5000,
  );
  if (record) {
    const video = page.video();
    await page.close();
    await video.saveAs(".videos/dropsafe.webm");
  }
  console.log("PASS");
} catch (e) {
  console.error(e.message);
  console.log(
    (await browser.contexts()[0].pages()[0].locator("body").innerText()).slice(
      -550,
    ),
  );
  process.exitCode = 1;
} finally {
  await browser.close();
}
