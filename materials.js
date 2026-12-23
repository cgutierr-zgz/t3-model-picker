import * as T from "three";
const probe = import.meta.glob("./assets/studio/*.png", {
  query: "?url",
  import: "default",
  eager: true,
});
export async function studio(renderer) {
  const urls = ["px", "nx", "py", "ny", "pz", "nz"].map(
    (k) => probe["./assets/studio/" + k + ".png"],
  );
  const cube = await new T.CubeTextureLoader().loadAsync(urls);
  cube.colorSpace = T.SRGBColorSpace;
  const pmrem = new T.PMREMGenerator(renderer);
  const filtered = pmrem.fromCubemap(cube);
  cube.dispose();
  pmrem.dispose();
  return filtered.texture;
}
// Tileable twill. Derive a tangent-space normal map from the height
// field, and keep the fine cross grain for the leather bump map.
function texture(fn, repeat) {
  const size = 128,
    bytes = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const rgb = fn(x / size, y / size);
      bytes.set(
        [...rgb.map((v) => Math.round(T.MathUtils.clamp(v, 0, 1) * 255)), 255],
        (y * size + x) * 4,
      );
    }
  const map = new T.DataTexture(bytes, size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(...repeat);
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return map;
}
const tau = 2 * Math.PI;
const weave = (u, v) =>
  0.44 * Math.sin(16 * tau * u) * Math.cos(16 * tau * v) +
  0.19 * Math.sin(8 * tau * (u + v)) +
  0.15 * Math.sin(3 * tau * (u - v));
const e = 1 / 128;
const normal = texture(
  (u, v) => {
    const n = new T.Vector3(
      weave(u - e, v) - weave(u + e, v),
      weave(u, v - e) - weave(u, v + e),
      1,
    ).normalize();
    return [n.x * 0.5 + 0.5, n.y * 0.5 + 0.5, n.z * 0.5 + 0.5];
  },
  [7, 4],
);
const leather = texture((u, v) => [0.5 + 0.38 * weave(u, v), 0, 0], [4, 6]);
const rough = texture(
  (u, v) => [1, 0.74 + 0.21 * Math.cos(tau * (u + v) * 5), 1],
  [4, 3],
);
export function dressMaterial(m) {
  m.normalMap = normal;
  m.normalScale.set(0.27, 0.27);
  m.roughnessMap = rough;
  m.roughness = 0.61;
}
export function bootMaterial(m) {
  m.bumpMap = leather;
  m.bumpScale = 0.00065;
  m.roughness = 0.27;
}

// A single prismatic color field across the extruded star's local UVs.
export function prism() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(36, 490, 450, 0);
  for (const [p, color] of [
    [0, "#18217b"],
    [0.21, "#5064ff"],
    [0.35, "#79efff"],
    [0.41, "#e0fbff"],
    [0.45, "#7daaff"],
    [0.61, "#4855ea"],
    [0.78, "#9956fe"],
    [0.89, "#ffbafa"],
    [1, "#3426a7"],
  ])
    gradient.addColorStop(p, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 512);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.repeat.set(0.94, 1.15);
  map.offset.set(0.5, 0.328);
  return map;
}
