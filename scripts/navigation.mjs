import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1440, 390]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(4500);
    p.on("pageerror", (e) => console.log(e.message));
    const url = "http://127.0.0.1:3180";
    const click = (label) =>
      p.getByRole("button", { name: label, exact: true }).first().click();
    const snap = async (file) => {
      await p.waitForTimeout(500);
      await p.screenshot({ path: file + width + ".png" });
    };
    await p.goto(url);
    await click("Try demo");
    await p.waitForURL("**/demo/start");
    await snap("currency");
    await click("EUR");
    await p.getByText("€115", { exact: true }).waitFor();
    await click("Next");
    await snap("intro");
    await click("Next");
    await click("Open pocket");
    await snap("tour");
    await click("Next");
    await click("Next");
    await snap("focus");
    await click("Next");
    await click("Done");
    await click("Set limit");
    await p.waitForURL("**/demo/limits");
    assert.equal(await p.getByRole("spinbutton").inputValue(), "115");
    await click("GBP");
    assert.equal(await p.getByRole("spinbutton").inputValue(), "97.5");
    await click("USD");
    assert.equal(await p.getByRole("spinbutton").inputValue(), "125");
    await snap("limits");
    await click("Save in demo");
    await click("Vault");
    await p.waitForURL("**/demo/vault");
    await p.reload();
    await p.getByText("Vault assets").waitFor();
    assert.equal(
      await p.evaluate(() => localStorage.getItem("dropsafe-currency")),
      "USD",
    );
    await snap("safe");
    await click("History");
    await p.goBack();
    await p.getByText("Vault assets").waitFor();
    await p.goForward();
    await p.getByText("Recent activity").waitFor();
    await click("Take a tour");
    await click("Skip");
    await click("Demo mode");
    await click("Exit demo");
    await click("Try demo");
    await p.waitForURL("**/demo/pocket");
    await p.goto(url + "/demo/limits");
    await click("Close");
    await p.waitForURL("**/demo/pocket");
    assert.equal(await p.locator("body").evaluate((b) => b.scrollWidth), width);
    await p.goto(url + "/app/vault");
    await p.getByRole("dialog").waitFor();
    console.log("PASS", width);
    await p.close();
  }
} finally {
  await browser.close();
}
