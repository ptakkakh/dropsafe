import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const results = [];
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      reducedMotion: "no-preference",
    });
    page.setDefaultTimeout(5000);
    for (const back of ["history", "logo"]) {
      await page.goto("http://127.0.0.1:3180");
      await page.getByRole("button", { name: "Try demo" }).first().click();
      await page.waitForURL("**/demo/start");
      await page.locator(".passage").waitFor({ state: "detached" });
      await page.evaluate(() => {
        window.overflowFrames = [];
        function measure() {
          const root = document.documentElement;
          window.overflowFrames.push([
            root.scrollWidth - root.clientWidth,
            root.scrollHeight - root.clientHeight,
          ]);
          window.measureFrame = requestAnimationFrame(measure);
        }
        measure();
      });
      if (back === "history") await page.goBack();
      else await page.locator("header .plain").click();
      await page.locator(".hero").waitFor();
      await page.waitForTimeout(350);
      const peak = await page.evaluate(() => {
        cancelAnimationFrame(window.measureFrame);
        return [0, 1].map((axis) =>
          Math.max(...window.overflowFrames.map((frame) => frame[axis])),
        );
      });
      console.log(width, back, "peak overflow in px", peak);
      results.push(...peak);
    }
    await page.close();
  }
  assert.equal(Math.max(...results), 0);
} finally {
  await browser.close();
}
