import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { mkdir } from "node:fs/promises";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 240, height: 240 } });
  page.on("pageerror", console.error);
  await page.goto(pathToFileURL("dist/index.html").href + "?portraits");
  await page.waitForFunction(() => window.portrait);
  await mkdir("dist/looks", { recursive: true });
  for (let slot = 0; slot <= 24; slot++) {
    await page.evaluate((slot) => window.portrait(slot), slot);
    await page.screenshot({ path: "dist/looks/" + slot + ".jpg", quality: 90 });
  }
} finally {
  await browser.close();
}
