import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { spawn } from "node:child_process";
import { once } from "node:events";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 900 },
  });
  await page.goto(pathToFileURL("dist/index.html").href + "?capture");
  await page.waitForFunction(() => window.frame !== undefined);
  const ff = spawn(
    "ffmpeg",
    [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "image2pipe",
      "-framerate",
      "24",
      "-i",
      "-",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-crf",
      "19",
      "-movflags",
      "+faststart",
      "runway.mp4",
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const result = once(ff, "exit");
  for (const i of [1, 2, 3, 4, 5, 0, 6]) {
    for (let n = 0; n < 138; n++) {
      await page.evaluate(
        ([i, t]) => window.frame(i, t, t >= 3.375 && t < 4.375),
        [i, n / 24],
      );
      const buffer = await page.screenshot({ type: "jpeg", quality: 94 });
      if (!ff.stdin.write(buffer)) await once(ff.stdin, "drain");
    }
  }
  ff.stdin.end();
  if ((await result)[0]) throw Error("Encoding failed");
} finally {
  await browser.close();
}
