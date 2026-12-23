import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { beat, gait, stride, travel } from "./motion.js";
// Recover ankle locations from the two bone rotations, independently of IK.
for (let step = 0; step < 6; step++) {
  const side = step % 2 === 0 ? 1 : -1;
  for (let frame = 0; frame < 60; frame++) {
    const t = beat * (step + (frame / 60) * (step === 5 ? 1.44 : 1));
    const cycle = travel(t);
    const { hipX, hipY, leg } = gait(t, 1, 1);
    const { pitch, knee, roll, hipOffset, hipHeight, hipDepth } = leg(side);
    const reach = 0.51 * Math.cos(pitch) + 0.493 * Math.cos(pitch + knee);
    const x = hipX + hipOffset + reach * Math.sin(roll);
    const y = hipY + hipHeight - reach * Math.cos(roll);
    const z =
      stride * cycle +
      hipDepth -
      0.51 * Math.sin(pitch) -
      0.493 * Math.sin(pitch + knee);
    assert.ok(Math.abs(y - 0.137) < 0.001, "Foot lifts off the runway");
    assert.ok(Math.abs(x + side * 0.012) < 0.001, "Lateral foot drift");
    assert.ok(
      Math.abs(z - stride * (step + 0.5)) < 0.001,
      "Heel slides during stance",
    );
  }
}

const ao = JSON.parse(readFileSync("assets/face-ao.json", "utf8"));
assert.equal(ao.length, 468);
assert.ok(ao.every((x) => x >= 0 && x <= 1) && Math.min(...ao) < 0.9);
for (let i = 0; i < 6; i++) {
  for (let frame = 0; frame < 145; frame++) {
    const { leg, hipX, hipY } = gait(3 + frame / 30, 0, i);
    const f = leg(1),
      reach = 0.51 * Math.cos(f.pitch) + 0.493 * Math.cos(f.pitch + f.knee);
    assert.ok(
      Math.abs(hipY - reach * Math.cos(f.roll) - 0.137) < 0.001,
      "Pivot foot lifts",
    );
    assert.ok(
      Math.abs(hipX + f.hipOffset + reach * Math.sin(f.roll) + 0.012) < 0.001,
      "Pivot foot drifts",
    );
  }
}
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(pathToFileURL("dist/index.html").href + "?capture");
  await page.waitForFunction(() => window.frame !== undefined, null, {
    timeout: 5000,
  });
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForFunction(() => window.frame !== undefined);
  await page.evaluate(() => window.frame(1, 0.2));
  await page.evaluate(() => window.frame(1, 5.27));
  await page.screenshot({ path: "/tmp/runway-turn.png" });
  const names = new Set();
  for (const i of [0, 2, 3, 4, 5, 6, 1]) {
    await page.evaluate((i) => window.frame(i, 2.95), i);
    assert.ok((await page.locator("small svg path").count()) > 0);
    names.add(await page.locator("h1").innerText());
    assert.equal(
      await page.locator("#count").innerText(),
      "0" + (i + 1) + " / 07",
    );
    await page.screenshot({ path: "/tmp/runway" + i + ".png" });
  }
  assert.equal(names.size, 7);
  await page.keyboard.press("z");
  assert.equal(
    await page.locator("#camera").getAttribute("aria-pressed"),
    "true",
  );
  await page.evaluate(() => window.frame(1, 3.62));
  await page.screenshot({ path: "/tmp/runway-detail.png" });
  await page.locator("#camera").click();
  assert.equal(
    await page.locator("#camera").getAttribute("aria-pressed"),
    "false",
  );
  await page.locator("#camera").blur();
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.locator("h1").innerText(), "Gemini Carbon");
  await page.keyboard.press("Enter");
  assert.match(await page.locator("#pick").innerText(), /Selected/);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.frame(2, 3));
  await page.screenshot({ path: "/tmp/runway-phone.png" });
  await page.evaluate(() => window.frame(6, 3));
  assert.equal(await page.locator("small svg path").count(), 15);
  await page.evaluate(() => window.frame(6, 3.55, true));
  await page.screenshot({ path: "/tmp/runway-meta.png" });
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.locator("h1").innerText(), "GPT-6.3 Astra");
  await page.keyboard.press("ArrowLeft");
  assert.equal(await page.locator("h1").innerText(), "Muse Spark 1.1");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
