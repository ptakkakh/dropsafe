import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1440, 390]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
      reducedMotion: "no-preference",
    });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    if (width === 1440)
      await p.addInitScript(() => {
        window.phantom = {
          solana: {
            connect: () => Promise.reject({ code: 4001 }),
            signTransaction() {},
          },
        };
      });
    await p.goto("http://127.0.0.1:3180/");
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    const sheet = p.locator("dialog.sheet");
    await p.evaluate(() => {
      window.motionFrames = { true: new Set(), false: new Set() };
      function record() {
        const el = document.querySelector("dialog.sheet");
        if (el)
          window.motionFrames[el.dataset.open].add(
            getComputedStyle(el).transform,
          );
        requestAnimationFrame(record);
      }
      record();
    });
    await click("Connect wallet");
    await sheet.waitFor();
    await p.waitForTimeout(460);
    await p.screenshot({ path: "wallet" + width + ".png" });
    const b = await sheet.boundingBox();
    if (width === 390) assert.equal(Math.round(b.y + b.height), 844);
    await sheet.getByText("More wallets").click();
    await p.waitForTimeout(340);
    assert.equal(
      await sheet
        .locator("img")
        .evaluateAll((imgs) => imgs.filter((i) => i.naturalWidth).length),
      2,
    );
    await sheet.getByText("More wallets").click();
    if (width === 1440) {
      await click("Phantom");
      await p.getByText("Signature declined.").waitFor();
    }
    await p.keyboard.press("Escape");
    await sheet.waitFor({ state: "detached" });
    await click("Open Dropsafe");
    await p.waitForTimeout(380);
    await p.mouse.click(10, 20);
    await sheet.waitFor({ state: "detached" });
    const frames = await p.evaluate(() =>
      Object.values(window.motionFrames).map((s) => s.size),
    );
    console.log("Distinct entrance and exit frames", width, frames);
    assert.ok(frames.every((n) => n > 1));
    await click("Try demo");
    await p.getByText("Display currency").waitFor();
    await click("Next");
    await p.getByText("The rest goes into your vault.").waitFor();
    await click("Back");
    await p.getByText("Display currency").waitFor();
    await click("Skip");
    await click("Set limit");
    await click("Save in demo");
    await click("Vault");
    await click("Withdraw");
    await click("Withdraw all");
    await click("Cancel as Alex");
    await p
      .getByText("Unlocks in", { exact: false })
      .waitFor({ state: "hidden" });
    await click("History");
    await p.getByText("Recent activity").waitFor();
    await click("Take a tour");
    await p.getByText("How much is within reach?").waitFor();
    await p.waitForTimeout(550);
    await p.screenshot({ path: "guide" + width + ".png" });
    await p.keyboard.press("Escape");
    await p.locator("dialog").waitFor({ state: "detached" });
    assert.deepEqual(errors, []);
    console.log("PASS", width);
    await p.close();
  }
} finally {
  await browser.close();
}
