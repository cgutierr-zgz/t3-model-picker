import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setup } from "./direct.js";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
  p.on("pageerror", console.error);
  await p.goto(pathToFileURL("dist/index.html").href + "?capture");
  await p.waitForFunction(() => window.frame);
  await p.addStyleTag({ path: "edit/spot.css" });
  await p.evaluate(setup);
  if (process.argv.includes("--proof")) {
    for (const [i, t] of [
      0, 0.85, 1.55, 2.15, 2.45, 2.68, 3.28, 4.93, 7.6, 11.73, 12.95, 13.35,
      13.8,
    ].entries()) {
      await p.evaluate((t) => window.cut(t), t);
      await p.screenshot({ path: "/tmp/spot" + i + ".png" });
    }
  } else {
    const ff = spawn(
      "ffmpeg",
      [
        "-loglevel",
        "error",
        "-y",
        "-f",
        "image2pipe",
        "-framerate",
        "30",
        "-i",
        "-",
        "-i",
        "edit/audio/mix.wav",
        "-c:a",
        "aac",
        "-b:a",
        "224k",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        "16",
        "-movflags",
        "+faststart",
        "model-picker-x.mp4",
      ],
      { stdio: ["pipe", "inherit", "inherit"] },
    );
    const result = once(ff, "exit");
    for (let n = 0; n < 420; n++) {
      await p.evaluate((t) => window.cut(t), n / 30);
      const buffer = await p.screenshot({ type: "jpeg", quality: 96 });
      if (!ff.stdin.write(buffer)) await once(ff.stdin, "drain");
    }
    ff.stdin.end();
    if ((await result)[0]) throw Error("Encoding failed");
  }
} finally {
  await browser.close();
}
