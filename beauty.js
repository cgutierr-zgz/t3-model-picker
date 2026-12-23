import ao from "./assets/face-ao.json";
import * as T from "three";
import source from "./assets/canonical_face_model.obj?raw";
import license from "./assets/LICENSE-mediapipe.txt?raw";
import threeLicense from "./assets/LICENSE-three.txt?raw";
import { finish } from "./finish.js";

// Adapted from Google MediaPipe's canonical face. The source OBJ is unchanged.
// Preserve its landmark indices for the expression rig and the cosmetic layers.
const notice = document.createElement("template");
notice.id = "mediapipe-license";

notice.content.append(
  document.createTextNode(
    "MediaPipe canonical face model, adapted for Model Picker.\n" +
      license +
      "\nThree.js\n" +
      threeLicense,
  ),
);
document.head.append(notice);
const vertices = [],
  triangles = [];
for (const line of source.split("\n")) {
  const [kind, ...parts] = line.trim().split(/\s+/);
  if (kind === "v") vertices.push(parts.map(Number));
  if (kind === "f") triangles.push(parts.map((x) => parseInt(x) - 1));
}
const lerpMouth = T.MathUtils.lerp;
const bell = (v, c, w) => Math.exp(-((v - c) ** 2) / (w * w));
const upper = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291];
const lower = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291];
const seam = [
  78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87,
  178, 88, 95,
];
const lips = new Set([
  ...upper,
  ...lower,
  ...seam,
  76,
  77,
  90,
  96,
  184,
  183,
  74,
  73,
  72,
  11,
  12,
  15,
  16,
  85,
  86,
  179,
  180,
  89,
  268,
  302,
  303,
  304,
  408,
  407,
  306,
  307,
  325,
  319,
  320,
  403,
  404,
  316,
  315,
  272,
  271,
  42,
  41,
  38,
  267,
]);
const rims = [
  [
    [33, 246, 161, 160, 159, 158, 157, 173, 133],
    [33, 7, 163, 144, 145, 153, 154, 155, 133],
    [70, 63, 105, 66, 107],
  ],
  [
    [263, 466, 388, 387, 386, 385, 384, 398, 362],
    [263, 249, 390, 373, 374, 380, 381, 382, 362],
    [300, 293, 334, 296, 336],
  ],
];
const eyes = new Set(rims.flatMap(([a, b]) => a.concat(b)));
// Collapse short edges on the cheeks and forehead only. Eye, brow,
// mouth and nose indices remain stable for the animation tracks.
const protectedIds = new Set([...rims.flat(2), ...lips]);
// Two indexed LODs share animated landmarks, so changing detail never
// resets a blink or moves the silhouette of the lips or eyes.
function topology(cell) {
  const bins = new Map();
  const redirect = vertices.map(([x, y, z], i) => {
    if (
      protectedIds.has(i) ||
      Math.abs(x) < 0.87 ||
      Math.abs(x) > 7.1 ||
      Math.abs(y - 2.65) < 1.36
    )
      return i;
    const k = [
      Math.sign(x),
      Math.round(Math.abs(x) / cell),
      Math.round(y / cell),
      Math.round(z / cell),
    ].join(",");
    if (!bins.has(k)) bins.set(k, i);
    return bins.get(k);
  });
  const sections = [[], [], [], []];
  for (const tri of triangles) {
    const f = tri.map((i) => redirect[i]);
    if (new Set(f).size < 3) continue;
    const part = f.every((i) => eyes.has(i))
      ? 2
      : f.every((i) => seam.includes(i))
        ? 3
        : f.every((i) => lips.has(i))
          ? 1
          : 0;
    sections[part].push(...f);
  }
  return sections;
}
const levels = [topology(1.34), topology(2.3)];
function band(head, material, n) {
  const geo = new T.BufferGeometry();
  geo.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(6 * n), 3),
  );
  const indices = [];
  for (let j = 2; j < n * 2; j += 2)
    indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
  geo.setIndex(indices);
  const obj = new T.Mesh(geo, material);
  obj.frustumCulled = false;
  head.add(obj);
  return geo.attributes.position;
}
export function sculpt(head, skin, id) {
  const geo = new T.BufferGeometry(),
    colors = [],
    original = [];
  const width = [0.95, 0.99, 1.03, 0.96, 1.04, 0.94][id];
  const jaw = [0.76, 0.81, 0.88, 0.79, 0.84, 0.83][id];
  for (const [x, y, z] of vertices) {
    const X = Math.abs(x);
    const lowerFace = 1 - T.MathUtils.smoothstep(y, -8, -2);
    const cheek = bell(X, 4.6, 1.8) * bell(y, 0.15, 1.8);
    const eye = bell(X, 3.2, 1.75) * bell(y, 2.65, 1.1);
    const height =
      (y > 2.6 ? 0.01 + (y - 2.6) * 0.021 : 0.01 + (y - 2.6) * 0.013) +
      0.005 * bell(y, 2.7, 0.98) * bell(X, 4.6, 1.08);
    original.push(
      x * 0.016 * width * (1 - (1 - jaw) * lowerFace),
      height,
      0.042 + z * 0.014 + 0.006 * cheek + 0.006 * eye,
    );
    colors.push(
      1,
      1 - 0.28 * cheek - 0.28 * eye,
      1 - 0.18 * cheek - 0.14 * eye,
    );
  }
  const pos = new T.Float32BufferAttribute(original, 3);
  geo.setAttribute("position", pos);
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("accessibility", new T.Float32BufferAttribute(ao, 1));
  let level = -1;
  function setDetail(next) {
    if (level === next) return;
    level = next;
    const sections = levels[next];
    geo.setIndex(sections.flat());
    geo.clearGroups();
    let start = 0;
    sections.forEach((s, i) => {
      geo.addGroup(start, s.length, i);
      start += s.length;
    });
  }
  setDetail(0);
  const face = finish(skin.clone(), "skin");
  face.flatShading = true;
  face.vertexColors = true;
  face.side = T.DoubleSide;
  const shade = face.onBeforeCompile;
  face.customProgramCacheKey = () => "facetedPortrait";
  face.onBeforeCompile = (shader) => {
    shade(shader);
    shader.vertexShader =
      "attribute float accessibility; varying float vAO;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n vAO=accessibility;",
      );
    shader.fragmentShader =
      "varying float vAO;\n" +
      shader.fragmentShader.replace(
        "#include <aomap_fragment>",
        `#include <aomap_fragment>
   reflectedLight.indirectDiffuse*=vAO;
   reflectedLight.indirectSpecular*=vAO;
   reflectedLight.directDiffuse*=mix(.68,1.,vAO);`,
      );
  };
  const lip = new T.MeshStandardMaterial({
    color: [0xb62832, 0xc21021, 0x961136, 0x9c1031, 0x760e22, 0x751737][id],
    side: T.DoubleSide,
    roughness: 0.36,
  });
  const ink = new T.MeshBasicMaterial({ color: 0x1e0e17, side: T.DoubleSide });
  const white = new T.MeshStandardMaterial({
    color: 0xfff4ef,
    side: T.DoubleSide,
  });
  const mask = new T.Mesh(geo, [face, lip, white, ink]);
  head.add(mask);
  const rig = rims.map(([top, bottom, brows], j) => {
    const s = j * 2 - 1;
    const iris = new T.Group();
    head.add(iris);
    for (const [color, r, dz] of [
      [
        [0x23695d, 0x66371f, 0x382216, 0x572e23, 0x512916, 0x487e95][id],
        0.009,
        0,
      ],
      [0x170c14, 0.0054, 0.001],
      [0xffffff, 0.0017, 0.002],
    ]) {
      const o = new T.Mesh(
        new T.CircleGeometry(r, 16),
        new T.MeshBasicMaterial({ color }),
      );
      o.position.set(dz === 0.002 ? -0.002 : 0, dz === 0.002 ? 0.002 : 0, dz);
      iris.add(o);
    }
    iris.rotation.y = s * 0.3;
    return {
      s,
      top,
      bottom,
      brows,
      iris,
      lash: band(head, ink, top.length),
      arch: band(head, ink, brows.length),
    };
  });
  return (t, gesture, turn, distant) => {
    setDetail(distant ? 1 : 0);
    const phase = (t + id * 0.43) % 3.73;
    const blink = bell(phase, 1.86, 0.062);
    pos.array.set(original);
    for (let i = 0; i < vertices.length; i++) {
      const [x, y] = vertices[i],
        smile = bell(Math.abs(x), 2.45, 1.32) * bell(y, -4.3, 1.07);
      pos.setY(i, pos.getY(i) + smile * (0.001 + 0.0035 * gesture));
      if (seam.includes(i)) pos.setY(i, lerpMouth(pos.getY(i), -0.078, 0.75));
      if (id === 0 && lips.has(i)) {
        pos.setX(i, pos.getX(i) * (1 - 0.23 * gesture));
        pos.setZ(i, pos.getZ(i) + 0.006 * gesture);
      }
    }
    for (const { s, top, bottom, iris, brows, arch, lash } of rig) {
      for (let k = 0; k < top.length; k++) {
        const a = top[k],
          b = bottom[k];
        const center = (pos.getY(a) + pos.getY(b)) * 0.5;
        const span = (pos.getY(a) - pos.getY(b)) * 0.61 * (1 - 0.98 * blink);
        pos.setY(a, center + span);
        pos.setY(b, center - span);
        const x = pos.getX(a),
          y = pos.getY(a),
          z = pos.getZ(a) + 0.002;
        lash.setXYZ(k * 2, x, y, z);
        lash.setXYZ(
          k * 2 + 1,
          x + (k === 0 ? s * 0.012 : 0),
          y + (k === 0 ? 0.008 : 0.004),
          z,
        );
      }
      for (let k = 0; k < brows.length; k++) {
        const i = brows[k],
          x = pos.getX(i),
          y = pos.getY(i) - 0.024 + 0.003 * gesture * s,
          z = pos.getZ(i) + 0.006;
        arch.setXYZ(k * 2, x, y, z);
        arch.setXYZ(k * 2 + 1, x, y + 0.002 + 0.00155 * k, z);
      }
      iris.position.set(
        pos.getX(top[4]) - s * 0.0006 - 0.006 * Math.sin(turn),
        pos.getY(top[4]) * 0.5 + pos.getY(bottom[4]) * 0.5,
        pos.getZ(top[4]) + 0.003,
      );
      iris.scale.y = 0.78 * (1 - 0.98 * blink);
      arch.needsUpdate = lash.needsUpdate = true;
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
}
