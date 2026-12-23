import * as T from "three";
const files = import.meta.glob("./marks/*.svg", {
  query: "?raw",
  import: "default",
  eager: true,
});
export const marks = [
  "openai",
  "claude",
  "gemini",
  "deepseek",
  "mistral",
  "grok",
  "meta",
].map((name) => files["./marks/" + name + ".svg"]);
export function print(id, stamp = false) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  const svg = new DOMParser().parseFromString(
    marks[id],
    "image/svg+xml",
  ).documentElement;
  const [x, y, w, h] = svg.getAttribute("viewBox").split(" ").map(Number);
  const scale = 104 / Math.max(w, h);
  ctx.fillStyle = [
    "#117563",
    "#ee581e",
    "#534bea",
    "#1652dc",
    "#ff7b08",
    "#101018",
    "#1552df",
  ][id];
  if (!stamp) ctx.fillRect(0, 0, 128, 128);
  ctx.translate(64, 64);
  ctx.scale(scale, scale);
  ctx.translate(-x - w / 2, -y - h / 2);
  ctx.fillStyle = "#fff0d9";
  for (const path of svg.querySelectorAll("path"))
    ctx.fill(new Path2D(path.getAttribute("d")), "evenodd");
  if (stamp) return c;
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(8, 3.35);
  t.magFilter = T.NearestFilter;
  return t;
}
