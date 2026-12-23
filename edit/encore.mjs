import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const cast = [
  ["xAI", "Grok 4.7", 5, { fast: true }],
  ["Mistral AI", "Mistral Large 4", 4, { full: true }],
  ["Local", "Mystery Model", 17, { cyber: "blue" }],
  ["Anthropic", "Claude Opus 5.6", 1, { effort: 1, ultra: true }],
  ["Meta", "Llama", 24, {}],
  ["OpenAI", "GPT-5.4 Mini", 10, { fast: true }],
  ["OpenAI", "GPT-4.1 Nano", 21, { ultra: true }],
].map(([provider, name, slot, effects]) => ({
  provider,
  name,
  slug: name.toLowerCase().replaceAll(" ", "-"),
  slot,
  effects,
}));
const proof = process.argv.includes("--proof");
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 720, height: 800 } });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  await page.goto(pathToFileURL("dist/index.html").href + "?reel");
  await page.waitForFunction(() => window.reel);
  await page.addStyleTag({
    content:
      "header{justify-content:flex-start}aside,section p{display:none!important}.stage-only main{padding-bottom:32px}",
  });
  const ff = proof
    ? null
    : spawn(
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
          "-i",
          "edit/audio/mix.wav",
          "-af",
          "afade=t=out:st=9.9:d=0.6",
          "-shortest",
          "-c:a",
          "aac",
          "-c:v",
          "libx264",
          "-crf",
          "16",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          "dist/encore.mp4",
        ],
        { stdio: ["pipe", "ignore", "inherit"] },
      );
  for (const [i, entry] of cast.entries()) {
    for (let j = proof ? 25 : 0; j < (proof ? 26 : 36); j++) {
      await page.evaluate(
        ([e, t]) => window.reel(e, t),
        [entry, 1.58 + (j / 24) * 1.52],
      );
      const frame = await page.screenshot({
        type: "jpeg",
        quality: 95,
        ...(proof ? { path: "/tmp/encore" + i + ".jpg" } : {}),
      });
      if (ff && !ff.stdin.write(frame)) await once(ff.stdin, "drain");
    }
  }
  if (ff) {
    ff.stdin.end();
    assert.equal((await once(ff, "exit"))[0], 0);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
