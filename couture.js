import * as T from "three";
import { finish } from "./finish.js";
const ease = T.MathUtils.smoothstep;

// The skirt follows the pelvis, the bodice follows the rib cage. The bias
// between them is distributed through the waist instead of a rigid seam.
export function tailor(dress, id) {
  const pos = dress.geometry.attributes.position,
    rest = pos.array.slice();
  const pleats = [10, 8, 12, 8, 12, 10][id];
  return (t, walk, twist, roll) => {
    for (let i = 0; i < pos.count; i++) {
      const j = i * 3,
        x = rest[j],
        y = rest[j + 1],
        z = rest[j + 2],
        a = Math.atan2(x, z);
      const hip = 1 - ease(y, 0.01, 0.32),
        hem = 1 - ease(y, -0.16, 0.045);
      const fold = Math.cos(pleats * a + 0.3 * Math.sin(t * 5)) * hem;
      const scale =
        1 + fold * 0.046 + hem * (id === 4 ? 0.14 : id === 0 ? 0.12 : 0);
      const turn = twist * hip + 0.033 * hem * Math.sin(t * 7 + a) * walk;
      const X = (x * Math.cos(turn) + z * Math.sin(turn)) * scale;
      // Leave room for the raised thigh under the front hem.
      const Z =
        (z * Math.cos(turn) - x * Math.sin(turn)) * scale +
        (0.049 + 0.035 * walk) * hem * ease(z, 0.005, 0.14);
      pos.setXYZ(
        i,
        X,
        y +
          X * roll * hip +
          hem * (0.009 * fold + 0.018 * walk * Math.sin(7 * t + 2 * a)),
        Z,
      );
    }
    pos.needsUpdate = true;
  };
}

// Cut each shoulder petal from a single piece, including the printed front,
// angled folds and backing. Each petal flexes slightly after a step.
export function fan(parent, pattern, trim) {
  const map = pattern.clone();
  map.repeat.set(1, 1);
  map.needsUpdate = true;
  const silk = finish(
    new T.MeshStandardMaterial({
      map,
      flatShading: true,
      side: T.DoubleSide,
      roughness: 0.43,
    }),
    "satin",
  );
  const panels = [];
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const h = [0.385, 0.455, 0.472, 0.413, 0.321][i],
        w = [0.068, 0.086, 0.092, 0.082, 0.061][i];
      const geo = new T.BufferGeometry();
      const v = [
        [-0.034, 0.105, 0],
        [-w, h - 0.084, 0.056],
        [-w * 0.69, h, 0.022],
        [w * 0.73, h + 0.018, 0.027],
        [w, h - 0.075, 0.047],
        [0.035, 0.105, 0],
        [0, h - 0.107, 0.101],
        [0, 0.24, -0.05],
      ];
      geo.setAttribute("position", new T.Float32BufferAttribute(v.flat(), 3));
      geo.setAttribute(
        "uv",
        new T.Float32BufferAttribute(
          v.flatMap(([x, y]) => [0.5 + x / (2 * w), (y - h + 0.161) / 0.168]),
          2,
        ),
      );
      const idx = [];
      for (let k = 0; k < 6; k++) idx.push(k, (k + 1) % 6, 6);
      for (let k = 0; k < 6; k++) idx.push((k + 1) % 6, k, 7);
      geo.setIndex(idx);
      geo.addGroup(0, 18, 0);
      geo.addGroup(18, 18, 1);
      geo.computeVertexNormals();
      const panel = new T.Mesh(geo, [silk, trim]);
      panel.position.set(s * 0.025, 0.318, -0.121 + i * 0.008);
      parent.add(panel);
      panels.push({ panel, s, i });
    }
  return (t, walk) =>
    panels.forEach(({ panel, s, i }) => {
      panel.rotation.set(
        0.055 + 0.044 * Math.sin(t * 4 + i),
        s * 0.17,
        -s * (0.65 + i * 0.341 + 0.035 * walk * Math.sin(t * 8 - i * 0.8)),
        "ZXY",
      );
    });
}

const down = new T.Vector3(0, -1, 0);
// Two-link arm solve in chest space. The elbow pole points outwards.
// Blend from the walking pose to a deliberate touch at the hair or glasses.
export function reach({ arm, elbow, hand, s }, goal, weight, direction) {
  if (weight <= 0) return;
  const d = goal.clone().sub(arm.position),
    distance = d.length();
  d.normalize();
  const along = (0.315 ** 2 - 0.274 ** 2 + distance ** 2) / (2 * distance);
  const pole = new T.Vector3(s, -0.4, 0.32);
  pole.addScaledVector(d, -pole.dot(d)).normalize();
  const elbowDir = d
    .clone()
    .multiplyScalar(along)
    .addScaledVector(pole, Math.sqrt(Math.max(0, 0.315 ** 2 - along ** 2)));
  const lower = d.multiplyScalar(distance).sub(elbowDir).normalize();
  const upperQ = new T.Quaternion().setFromUnitVectors(
    down,
    elbowDir.normalize(),
  );
  const lowerQ = new T.Quaternion().setFromUnitVectors(down, lower);
  arm.quaternion.slerp(upperQ, weight);
  elbow.quaternion.slerp(upperQ.clone().invert().multiply(lowerQ), weight);
  const fingers = (
    direction ?? new T.Vector3(-s * 0.41, 0.83, -0.27)
  ).normalize();
  hand.quaternion.slerp(
    lowerQ
      .invert()
      .multiply(new T.Quaternion().setFromUnitVectors(down, fingers)),
    weight,
  );
}
