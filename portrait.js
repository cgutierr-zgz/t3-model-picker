import { sculpt } from "./beauty.js";
import * as T from "three";
import { finish } from "./finish.js";

// Section-based sculpt. Each row describes the contour from one temple
// to the other, including the bridge of the nose and the lip projection.
function surface(parent, material, rows) {
  const g = new T.BufferGeometry(),
    indices = [],
    n = rows[0].length;
  g.setAttribute("position", new T.Float32BufferAttribute(rows.flat(2), 3));
  for (let i = 1; i < rows.length; i++)
    for (let j = 1; j < n; j++) {
      const k = i * n + j;
      indices.push(k - n - 1, k - n, k, k - n - 1, k, k - 1);
    }
  g.setIndex(indices);
  g.computeVertexNormals();
  const o = new T.Mesh(g, material);
  parent.add(o);
  return o;
}
function pane(parent, material, points, depth) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  const o = new T.Mesh(geo, material);
  parent.add(o);
  return o;
}
export function portrait(head, { skin, hair, gold, black, id }) {
  const expression = sculpt(head, skin, id);
  const glass = new T.MeshStandardMaterial({
    color: 0x07040d,
    roughness: 0.45,
    metalness: 0.93,
  });

  const glasses = new T.Group();
  if ([1, 4, 5].includes(id)) head.add(glasses);
  for (const s of [-1, 1]) {
    const ear = new T.Mesh(new T.IcosahedronGeometry(1, 1), skin);
    ear.position.set(s * 0.115, -0.022, 0.003);
    ear.scale.set(0.02, 0.04, 0.021);
    head.add(ear);
    const earring = new T.Mesh(
      id === 1
        ? new T.BoxGeometry(0.032, 0.054, 0.021)
        : new T.TorusGeometry(0.031, 0.006, 6, 14),
      gold,
    );
    earring.position.set(s * 0.133, -0.082, 0.031);
    earring.rotation.z = s * 0.15;
    head.add(earring);
    const shapes = [
      [
        [0.01, 0.012],
        [0.038, 0.033],
        [0.109, 0.032],
        [0.126, 0.013],
        [0.111, -0.024],
        [0.054, -0.032],
        [0.022, -0.018],
      ],
      [
        [0.008, 0.016],
        [0.136, 0.032],
        [0.122, -0.009],
        [0.092, -0.021],
        [0.033, -0.022],
        [0.014, -0.011],
      ],
      [
        [0.005, 0.014],
        [0.147, 0.044],
        [0.108, -0.023],
        [0.042, -0.021],
      ],
      [
        [0.013, 0.019],
        [0.133, 0.02],
        [0.121, -0.011],
        [0.022, -0.012],
      ],
      [
        [0.008, 0.016],
        [0.108, 0.039],
        [0.137, 0.029],
        [0.113, -0.026],
        [0.036, -0.024],
      ],
      [
        [0, 0.019],
        [0.135, 0.015],
        [0.119, -0.034],
        [0.057, -0.026],
        [0, -0.013],
      ],
    ];
    const lens = pane(glasses, glass, shapes[id], 0.014);
    lens.position.z = 0.143;
    lens.rotation.y = s * 0.27;
    lens.scale.x = s;
    const [[x1, y1], [x2, y2]] = shapes[id];
    const glint = pane(
      lens,
      gold,
      [
        [x1, y1],
        [x2, y2],
        [x2, y2 + 0.003],
        [x1, y1 + 0.003],
      ],
      0.003,
    );
    glint.position.z = 0.014;
    const temple = new T.Mesh(new T.BoxGeometry(0.009, 0.009, 0.137), gold);
    temple.position.set(s * 0.127, 0.021, 0.054);
    glasses.add(temple);
  }
  const bridge = new T.Mesh(new T.BoxGeometry(0.032, 0.008, 0.01), black);
  bridge.position.set(0, 0.01, 0.154);
  glasses.add(bridge);
  const cap = hair.clone();
  cap.side = T.DoubleSide;
  finish(cap, "hair");
  const locks = [];
  if (id === 4) {
    for (const s of [-1, 1])
      for (let i = 0; i < 17; i++) {
        const a = i * 2.39996;
        const tuft = new T.Mesh(
          new T.IcosahedronGeometry(0.046 + 0.016 * Math.sin(i * 12), 1),
          hair,
        );
        tuft.position.set(
          s * (0.154 + 0.086 * Math.cos(a)),
          0.068 + 0.08 * Math.sin(a),
          -0.069 + 0.05 * Math.sin(i * 0.72),
        );
        head.add(tuft);
      }
  }
  // Panels share a hairline and diverge into weighted tips.
  const count = 32;
  const styles = [
    [0.42, 0.196, 0.32],
    [0.104, 0.263, 0.2],
    [0.078, 0.139, 0.128],
    [0.33, 0.16, 0.215],
    [0.11, 0.152, 0.156],
    [0.069, 0.145, 0.16],
  ];
  const [length, spread, back] = styles[id];
  for (let j = 0; j < count; j++) {
    const strip = [];
    for (let k = 0; k < 7; k++) {
      const row = [];
      for (let q = 0; q < 3; q++) {
        const a = ((j + q * 0.5) / count - 0.5) * Math.PI * 2;
        const c = Math.cos(a),
          s = Math.sin(a);
        const front = T.MathUtils.smoothstep(c, 0.48, 0.66);
        const wave = Math.cos(a * 6 + 0.5 * id);
        const end = -length + 0.016 * wave + (id === 1 ? 0.021 * s : 0);
        const fringe =
          [
            0.106 - 0.063 * Math.abs(s),
            0.078 + 0.029 * s,
            0.102 + 0.009 * c,
            0.052,
            0.082 + 0.021 * Math.cos(a * 4),
            0.09 + 0.061 * s,
          ][id] +
          0.002 * wave;
        const y = [0.193, 0.17, 0.121, 0.078, 0.016, end * 0.6, end][k];
        const h = T.MathUtils.lerp(
          y,
          [0.193, 0.171, 0.132, 0.108, 0.099, 0.094, fringe][k],
          front,
        );
        const radius = [
          0.002,
          0.077,
          0.124,
          0.141,
          0.15,
          spread * 0.88,
          spread,
        ][k];
        const w = T.MathUtils.lerp(
          radius,
          [0.002, 0.077, 0.127, 0.139, 0.14, 0.139, 0.141][k],
          front,
        );
        const d = T.MathUtils.lerp(
          [0.003, 0.104, 0.152, 0.169, 0.177, back, back][k],
          [0.003, 0.104, 0.151, 0.16, 0.166, 0.167, 0.17][k],
          front,
        );
        const ridge = q === 1 ? 0.0019 : 0;
        const droop = ((1 - front) * Math.max(0, k - 3)) / 3;
        const curl =
          id === 0
            ? 0.049 * Math.sin(k * 2 + a * 3) * droop
            : id === 1
              ? 0.012 * s * droop
              : 0;
        const quiff = id === 5 ? 0.092 * (1 - k / 6) ** 2 : 0;
        row.push([
          s * (w + ridge) +
            0.027 * (1 - k / 6) * (id === 1 ? -1 : 1) +
            curl -
            quiff,
          h + quiff * 0.58,
          c * (d + ridge) - 0.028 - (1 - front) * Math.max(0, k - 4) * 0.024,
        ]);
      }
      strip.push(row);
    }
    const lock = surface(head, cap, strip.reverse());
    locks.push({ lock, j });
  }
  let tail;
  if (id === 2) {
    tail = new T.Group();
    head.add(tail);
    tail.position.set(0, 0.147, -0.093);
    const band = new T.Mesh(
      new T.CylinderGeometry(0.049, 0.043, 0.039, 9),
      gold,
    );
    tail.add(band);
    const sections = [
      [-0.63, 0.011, 0.135],
      [-0.53, 0.061, 0.092],
      [-0.36, 0.083, 0.012],
      [-0.18, 0.065, -0.034],
      [-0.058, 0.076, -0.023],
      [0, 0.044, 0],
    ];
    surface(
      tail,
      cap,
      sections.map(([y, r, x]) =>
        Array.from({ length: 15 }, (_, i) => [
          x + r * Math.sin((i * Math.PI) / 7),
          y,
          r * Math.cos((i * Math.PI) / 7),
        ]),
      ),
    );
  }
  return (t, walk, angle, gesture, distant) => {
    const swing = 0.11 * walk * Math.sin(angle - 0.7) + 0.035 * Math.sin(t * 3);
    for (const { lock, j } of locks) {
      lock.rotation.z =
        swing * (0.85 + 0.15 * Math.sin(j)) * (id === 0 ? 1.35 : 0.8);
      lock.rotation.x = 0.037 * walk * Math.cos(angle + j * 0.12);
    }
    if (tail)
      tail.rotation.set(
        0.25,
        0.33,
        0.54 + 0.29 * walk * Math.sin(angle - 0.82) + 0.12 * Math.sin(t * 3),
      );
    glasses.position.y = id === 1 ? -0.039 * gesture : 0;
    glasses.position.z = id === 1 ? 0.018 * gesture : 0;
    expression(t, gesture, head.rotation.y, distant);
  };
}
