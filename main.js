import { accessories } from "./accessories.js";
import { styleLook } from "./collection.js";
import { print } from "./marks.js";
const contactSheet = new URLSearchParams(location.search).has("portraits");
import { costume, receiveCatalog } from "./runway.js";
const embedded = window.parent !== window && location.hash === "#runway";
const preview = window.parent !== window && location.hash === "#stage";
const catalog = embedded ? receiveCatalog() : null;
const connection = preview
  ? new Promise((resolve) => {
      function connect(event) {
        if (
          event.source !== parent ||
          event.data?.type !== "runway:connect" ||
          !event.ports[0]
        )
          return;
        removeEventListener("message", connect);
        resolve({ port: event.ports[0], entry: event.data.entry });
      }
      addEventListener("message", connect);
    })
  : null;
import { studio } from "./materials.js";
import { marks } from "./marks.js";
import { stride, travel } from "./motion.js";
import * as T from "three";
import { stage } from "./stage.js";
import { mannequin } from "./model.js";
const $ = (s) => document.querySelector(s);
document.querySelector('link[rel="icon"]').href = $("header img").src;
const looks = [
  ["OpenAI", "GPT-6.3 Astra", "One small step for prompts.", "#62efbe"],
  ["Anthropic", "Claude Opus 5.6", "High reasoning. Low poly.", "#ff8157"],
  ["Google", "Gemini Carbon", "Carbon. Under pressure.", "#999cff"],
  ["DeepSeek", "DeepSeek-V4.1-Flash", "Making waves on a budget.", "#679fff"],
  ["Mistral AI", "Mistral Large 4", "Le token, c’est chic.", "#ffac37"],
  ["xAI", "Grok 4.7", "Dressed for the timeline.", "#e7e8ef"],
  ["Meta", "Muse Spark 1.1", "My previous job was Llama.", "#e7c7a6"],
];
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(30, 1, 0.05, 60),
  renderer = new T.WebGLRenderer({ canvas: $("canvas"), antialias: true });
scene.background = new T.Color(0x010102);
scene.fog = new T.FogExp2(0x08070b, 0.031);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
function resize() {
  renderer.setPixelRatio(Math.min(preview ? 1.5 : 2, devicePixelRatio));
  renderer.setSize(innerWidth || 480, innerHeight || 620);
  camera.aspect = (innerWidth || 480) / (innerHeight || 620);
  camera.updateProjectionMatrix();
}
resize();
addEventListener("resize", resize);
const { power, time, tint, flashes, dark } = stage(scene);
const key = new T.SpotLight(0xffeee0, 0, 9, 0.49, 0.59, 1.3);
key.position.set(-1.35, 3.55, 2.1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.normalBias = 0.007;
key.shadow.bias = -0.0002;
key.shadow.radius = 3;
key.target.position.y = 1.05;
scene.add(key.target);
scene.add(key);
const rim = new T.DirectionalLight(0xfff1de, 3.4);
rim.position.set(1, 1, -4);
scene.add(rim);
const kicker = new T.DirectionalLight(0xffdbc1, 1.35);
kicker.position.set(-3, 0.7, -2);
scene.add(kicker);
const fill = new T.HemisphereLight(0xfff0f5, 0xffccb9, 0.05);
scene.add(fill);
const reflection = await studio(renderer);
const reel = new URLSearchParams(location.search).has("reel");
const wardrobe = preview || contactSheet || reel;
const fit = wardrobe ? accessories() : null;
let size = 1,
  active = null,
  effects = {};
const stamps = wardrobe ? marks.map((_, i) => print(i, true)) : [];
const models = looks.map((_, i) => mannequin(scene, i, wardrobe));
models.forEach((m) =>
  m.root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    for (const material of [o.material].flat())
      if (material.isMeshStandardMaterial) {
        material.envMap = reflection;
        material.envMapIntensity = 0.0;
      }
  }),
);
const surfaces = models.map((m) => {
  const list = new Set();
  m.root.traverse((o) => {
    if (o.isMesh)
      for (const material of [o.material].flat())
        if (material.envMap) list.add(material);
  });
  return [...list];
});
const background = [-1, 1, -1, 1].map((s, i) => {
  const m = mannequin(scene, i % 3);
  m.root.traverse((o) => {
    if (o.isMesh) o.material = dark;
  });
  m.root.position.set((i < 2 ? 1.18 : 0.81) * s, 0, -5 - i * 2.3);
  return m;
});
const host = await catalog;
const count = host ? host.entries.length : looks.length;
let position = 1,
  index = 1,
  start = performance.now(),
  selected = false,
  sound,
  step = -1;
let spotlight;
function show(i, current) {
  position = (i + count) % count;
  const entry = current ?? host?.entries[position];
  const family = entry ? costume(entry) : position;
  const slot = current?.slot;
  active = current;
  effects = current?.effects ?? {};
  const identity = entry ? entry.slug + " " + entry.name : "";
  size = /(?:^|[^a-z0-9])nano(?:$|[^a-z0-9])/i.test(identity)
    ? 0.31
    : /(?:^|[^a-z0-9])mini(?:$|[^a-z0-9])/i.test(identity)
      ? 0.44
      : 1;
  let seed = 0;
  if (entry && (family < 0 || current?.remix)) {
    for (const c of entry.slug)
      seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
  }
  index =
    wardrobe && Number.isInteger(slot) && slot >= 0 && slot <= 24
      ? slot === 24
        ? 6
        : slot % 6
      : family < 0
        ? 5
        : family;
  spotlight =
    wardrobe && Number.isInteger(slot) && slot >= 0 && slot < 24
      ? styleLook(models[index], slot, stamps[family], seed)
      : undefined;
  if (current) fit?.(models[index], effects);
  start = performance.now();
  selected = false;
  step = -1;
  const [brand, title, line, color] = looks[index];
  const provider = entry?.provider ?? brand;
  const name = entry?.name || title;
  $("small").innerHTML = family < 0 ? "" : marks[family];
  $("small").append(provider.toUpperCase());
  $("h1").textContent = name;
  $("h1").style.setProperty("--size", Math.min(7.5, 88 / name.length) + "vw");
  $("p").textContent = entry?.slug ?? line;
  $("#count").textContent = [position + 1, count]
    .map((n) => String(n).padStart(2, "0"))
    .join(" / ");
  $("#pick").textContent = "Select model ↵";
  document.body.style.setProperty("--accent", color);
  models.forEach((m, j) => (m.root.visible = index === j));
}
function select() {
  if (host) return host.send(position);
  if (selected) {
    show(position);
    return;
  }
  selected = true;
  $("#pick").textContent = "Selected ✓";
  $("p").textContent = "Ready for the next prompt.";
}
$("#next").onclick = () => show(position + 1);
$("#prev").onclick = () => show(position - 1);
$("#pick").onclick = select;
$("#sound").onclick = () => {
  if (sound) {
    sound.close();
    sound = null;
  } else {
    sound = new AudioContext();
    sound.resume();
  }
  $("#sound").textContent = sound ? "SFX ON" : "SFX OFF";
  $("#sound").setAttribute("aria-pressed", !!sound);
};
function heel() {
  const o = sound.createOscillator(),
    g = sound.createGain(),
    t = sound.currentTime;
  o.type = "triangle";
  o.frequency.setValueAtTime(1150, t);
  o.frequency.exponentialRampToValueAtTime(125, t + 0.045);
  g.gain.setValueAtTime(0.32, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.082);
  o.connect(g).connect(sound.destination);
  o.start();
  o.stop(t + 0.09);
}
addEventListener("keydown", (e) => {
  if (preview) return;
  if (e.key === "ArrowRight") show(position + 1);
  if (e.key === "ArrowLeft") show(position - 1);
  if (e.key === "Escape") host ? host.send(null) : show(position);
  if (e.key === "Enter" && e.target === document.body) select();
});
let detail = false;
$("#camera").onclick = () => {
  detail = !detail;
  $("#camera").textContent = detail ? "2×" : "1×";
  $("#camera").setAttribute("aria-pressed", detail);
};
addEventListener("keydown", (e) => {
  if (
    e.key.toLowerCase() === "z" &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.repeat
  )
    $("#camera").click();
});
const smooth = T.MathUtils.smoothstep;
function draw(t, close = detail) {
  if (reduced) t = 3.1;
  const walk = 1 - smooth(t, 2.58, 2.99),
    light = smooth(t, 1.04, 1.48);
  const orbit = 0.29 * Math.sin(t * 1.7) * smooth(t, 1.3, 2.9);
  const m = models[index],
    scale = size * (index === 6 ? 0.92 : 1);
  m.root.scale.setScalar(scale);
  m.root.position.z = stride * (travel(t) - 6) * scale;
  m.pose(t, walk, false, !close && m.root.position.z < -1.65);
  for (const material of surfaces[index])
    material.envMapIntensity =
      light * (material.metalness > 0.25 ? 1.32 : 0.58);

  m.root.position.y *= scale;
  m.root.position.x *= scale;
  background.forEach((b, i) => {
    b.pose(
      Math.min(t, 3) * 0.755 + i * 0.31,
      0.75 * (1 - smooth(t, 2.7, 3)),
      true,
    );
    b.root.position.z = -9.8 - i * 2.3 + Math.min(t, 3) * 0.87;
  });
  const portrait = preview || reel || camera.aspect < 1.2;
  camera.position.set(
    orbit,
    (portrait ? 1.35 : 0.59) + 0.09 * Math.cos(t * 1.5) * Math.exp(-t * 0.5),
    (preview || reel ? 5.68 : portrait ? 6.05 : 4.31) +
      0.38 * (1 - smooth(t, 0.6, 2.85)),
  );
  camera.lookAt(0, portrait ? 0.81 - (1 - size) * 0.34 : 0.974, 0);
  if (close) {
    const focus = m.root.position.z;
    const y = size * (index === 6 ? 1.31 : 1.57);
    camera.position.set(
      0.13 * Math.sin(t * 2),
      y + 0.035,
      focus + size * ((portrait ? 2.54 : 1.81) + (index === 6 ? 1.34 : 0)),
    );
    camera.lookAt(0, y - (portrait ? 0.09 : 0), focus);
  }
  kicker.intensity = 0.93 * light;
  key.intensity = 16 * light;
  fill.intensity = 0.012 + 0.49 * light;
  power.value = light;
  time.value = t;
  tint.value.set(spotlight ?? looks[index][3]);
  $("section").style.opacity = light;
  flashes.forEach((f, i) => {
    const pulse = Math.max(0, 1 - ((t + i * 1.723) % 1.91) * 2.55);
    f.visible = !reduced && light > 0 && pulse > 0;
    f.scale.setScalar((index === 2 ? 1.24 : 0.84) * pulse);
    f.material.opacity = light * Math.min(1, 1.8 * Math.sqrt(pulse));
  });
  if (sound && walk && Math.floor(travel(t)) !== step) {
    step = Math.floor(travel(t));
    heel();
  }
  renderer.render(scene, camera);
}
if (host) {
  document.body.classList.add("embedded");
  document.body.tabIndex = -1;
  document.body.focus();
}
show(host?.initial ?? 1);
host?.send("ready");
if (reel) {
  document.body.classList.add("embedded", "stage-only");
  window.reel = (entry, t) => {
    if (active?.slug !== entry.slug) show(0, entry);
    fit(models[index], entry.effects);
    draw(t);
  };
} else if (contactSheet) {
  $("main").hidden = true;
  $("main").style.display = "none";
  window.portrait = (slot) => {
    show(0, { slot, provider: "", slug: "", name: " " });
    draw(3.55 + (slot % 3) * 0.25, true);
  };
} else if (preview) {
  document.body.classList.add("embedded", "stage-only");
  const { port, entry } = await connection;
  show(0, entry);
  // Compile the lighting and first costume during idle time. No animation while closed.
  draw(3.1);
  active = null;
  port.postMessage("ready");
  port.onmessage = ({ data }) => {
    if (
      data &&
      active?.slug === data.slug &&
      active.provider === data.provider &&
      active.slot === data.slot &&
      active.name === data.name &&
      active.remix === data.remix
    ) {
      effects = data.effects ?? {};
      fit(models[index], effects);
      return;
    }
    renderer.setAnimationLoop(null);
    if (!data) {
      active = null;
      return;
    }
    resize();
    show(0, data);
    start -= 1280;
    renderer.setAnimationLoop((now) => draw((now - start) / 1000));
  };
  addEventListener("keydown", (event) => {
    if (
      ["ArrowRight", "ArrowLeft", "Escape"].includes(event.key) ||
      (event.key === "Enter" && event.target === document.body)
    ) {
      event.preventDefault();
      port.postMessage(event.key);
    }
  });
} else if (new URLSearchParams(location.search).has("capture"))
  window.frame = (i, t, close = detail) => {
    resize();
    if (index !== i) show(i);
    $("#camera").textContent = close ? "2×" : "1×";
    draw(t, close);
  };
else renderer.setAnimationLoop((now) => draw((now - start) / 1000));
