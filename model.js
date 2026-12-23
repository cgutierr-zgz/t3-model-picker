import { fittings } from "./collection.js";
import { dressMaterial, bootMaterial, prism } from "./materials.js";
import { portrait } from "./portrait.js";
import { print } from "./marks.js";
import { tailor, fan, reach } from "./couture.js";
import { gait, travel, beat, stride } from "./motion.js";
import { finish } from "./finish.js";
import * as T from "three";
export function group(p, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  p.add(g);
  g.position.set(x, y, z);
  return g;
}
export const mat = (color, opt = {}) =>
  new T.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: 0.65,
    ...opt,
  });
export function mesh(p, geo, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, m);
  p.add(o);
  o.position.set(x, y, z);
  return o;
}
const sphere = new T.IcosahedronGeometry(1, 1);
export function oval(p, m, x, y, z, w, h, d) {
  const o = mesh(p, sphere, m, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
const tau = 2 * Math.PI;
function rings(p, m, rows, n = 12) {
  const v = [],
    uv = [],
    idx = [];
  rows.forEach(([y, w, d, z = 0], j) => {
    for (let i = 0; i <= n; i++) {
      const a = tau * (i / n - 0.5),
        k = v.length / 3;
      v.push(w * Math.sin(a), y, z + d * Math.cos(a));
      uv.push(i / n, (y - rows[0][0]) / (rows.at(-1)[0] - rows[0][0]));
      if (j && i) idx.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1);
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return mesh(p, geo, m);
}
export function mannequin(parent, id, wardrobe = false) {
  if (id === 6) return llama(parent);
  const root = group(parent),
    body = group(root),
    head = group(body, 0, 0.71),
    skin = mat(
      [0xda906d, 0xf2ab81, 0x964e38, 0xe29d78, 0x864532, 0xf2c09f][id],
    ),
    black = mat(0x100d17, { roughness: 0.28 }),
    hair = mat(
      [0xf5c15b, 0x23151a, 0xdedffb, 0x192449, 0x1b1113, 0xe1e5fb][id],
    ),
    gold = mat(0xffc054, { metalness: 0.45 }),
    fabric = mat(0xffffff, { map: print(id), side: T.DoubleSide }),
    trim = mat(
      [0x38f8b8, 0xff5818, 0x868aff, 0x2471ff, 0xfb3f12, 0xcacadc][id],
      {
        metalness: 0.35,
        roughness: 0.22,
      },
    ),
    boot = (id === 1 ? black : trim).clone();
  finish(boot, "patent");
  bootMaterial(boot);
  dressMaterial(fabric);
  skin.flatShading = false;
  finish(skin, "skin");
  finish(black, "patent");
  finish(hair, "hair");
  finish(trim, "metal");
  finish(gold, "metal");
  finish(fabric, "satin");
  head.scale.setScalar([0.87, 0.89, 0.86, 0.89, 0.86, 0.87][id]);
  head.position.y = 0.681;
  // Coordinates relative to the hip.
  const dress = rings(
    body,
    fabric,
    [
      [-0.171, 0.227, 0.173],
      [-0.127, 0.254, 0.19],
      [-0.044, 0.256, 0.187],
      [0.032, 0.218, 0.153],
      [0.087, 0.177, 0.13],
      [0.161, 0.13, 0.105],
      [0.235, 0.161, 0.12],
      [0.315, 0.193, 0.147, 0.019],
      [0.37, 0.193, 0.14, 0.012],
      [0.416, 0.222, 0.103],
      [0.445, 0.171, 0.09],
      [0.47, 0.058, 0.063],
    ],
    24,
  );
  const drape = tailor(dress, id);
  let flex;
  rings(body, skin, [
    [0.45, 0.063, 0.066],
    [0.535, 0.052, 0.055],
    [0.61, 0.076, 0.074],
  ]);
  const animateHead = portrait(head, { skin, hair, gold, black, id });
  const before = body.children.length;
  if (id === 1) {
    flex = fan(body, fabric.map, trim);
  }
  if (id === 0) {
    for (let i = 0; i < 6; i++) {
      const loop = mesh(
        body,
        new T.TorusGeometry(0.221, 0.034, 6, 36),
        trim,
        0.196 * Math.cos((i * tau) / 6),
        0.364 + 0.196 * Math.sin((i * tau) / 6),
        -0.179,
      );
      loop.rotation.y = 0.72 * Math.cos((i * tau) / 6);
    }
  }
  if (id === 3) {
    for (const s of [-1, 1]) {
      const fin = group(body, s * 0.08, 0.24, -0.15);
      fin.rotation.z = -s * 0.82;
      rings(
        fin,
        trim,
        [
          [0, 0.047, 0.05],
          [0.21, 0.17, 0.068],
          [0.41, 0.121, 0.046],
          [0.61, 0.002, 0.003],
        ],
        7,
      );
      oval(body, trim, s * 0.19, -0.02, -0.082, 0.139, 0.17, 0.164);
    }
  }
  if (id === 4) {
    const colors = [0xffdc47, 0xffa208, 0xff6305, 0xe5310c, 0x9a110a].map((c) =>
      mat(c),
    );
    for (const s of [-1, 1]) {
      oval(head, hair, s * 0.142, 0.068, -0.084, 0.109, 0.126, 0.112);
      for (let row = 0; row < 5; row++) {
        for (let x = 0; x <= Math.floor(row * 0.65); x++) {
          mesh(
            body,
            new T.BoxGeometry(0.106, 0.092, 0.183),
            colors[row],
            s * (0.274 + x * 0.104),
            0.568 - row * 0.09,
            -0.061,
          );
        }
      }
    }
  }
  const orbits = [];
  if (id === 5) {
    const silver = mat(0xe5eaff, { roughness: 0.17, metalness: 0.28 });
    for (let i = 0; i < 3; i++) {
      const orbit = mesh(
        body,
        new T.TorusGeometry(0.45 + i * 0.042, 0.014, 5, 64),
        silver,
        0,
        0.21,
      );
      orbit.position.y = 0.124;
      orbits.push(orbit);
    }
    mesh(body, new T.TorusGeometry(0.34, 0.023, 6, 56), silver, 0, 0.54, -0.22);
  }
  if (id === 2) {
    const shape = new T.Shape();
    shape.moveTo(0, 0.55);
    shape.quadraticCurveTo(0.12, 0.25, 0.49, 0.21);
    shape.quadraticCurveTo(0.14, 0.16, 0, -0.25);
    shape.quadraticCurveTo(-0.14, 0.16, -0.49, 0.21);
    shape.quadraticCurveTo(-0.12, 0.25, 0, 0.55);
    const star = mesh(
      body,
      new T.ExtrudeGeometry(shape, {
        depth: 0.045,
        bevelThickness: 0.018,
        bevelSize: 0.02,
        bevelSegments: 1,
        curveSegments: 5,
      }),
      fabric.clone(),
      0,
      0,
      0.18,
    );
    finish(star.material, "satin");
    star.material.map = prism();
    star.material.emissiveMap = star.material.map;
    star.material.emissive.setScalar(0.28);
    star.material.emissiveIntensity = 0;
    star.onBeforeRender = () => {
      star.material.emissiveIntensity = Math.min(
        1,
        star.material.envMapIntensity / 0.58,
      );
    };
    star.material.normalScale.set(0.075, 0.075);
  }
  const signature = body.children.slice(before);
  const alternates = wardrobe ? fittings(body, trim, fabric) : [];
  const limbs = [-1, 1].map((s) => {
    const arm = group(body, s * 0.203, 0.398),
      elbow = group(arm, 0, -0.315);
    rings(
      arm,
      skin,
      [
        [-0.33, 0.034, 0.036],
        [-0.263, 0.038, 0.039],
        [-0.179, 0.045, 0.051],
        [-0.089, 0.051, 0.056],
        [-0.04, 0.061, 0.061],
        [0, 0.06, 0.062],
        [0.04, 0.018, 0.02],
      ],
      8,
    );
    rings(
      elbow,
      skin,
      [
        [-0.274, 0.025, 0.021],
        [-0.219, 0.027, 0.028],
        [-0.151, 0.035, 0.037],
        [-0.078, 0.041, 0.046],
        [0.017, 0.035, 0.037],
      ],
      8,
    );
    oval(elbow, skin, 0, 0, 0, 0.037, 0.04, 0.039);
    const hand = group(elbow, 0, -0.265, 0);
    oval(hand, skin, 0, -0.038, 0, 0.035, 0.052, 0.019);
    for (let j = 0; j < 4; j++) {
      const len = [0.028, 0.036, 0.034, 0.026][j];
      oval(
        hand,
        skin,
        (j - 1.5) * 0.014,
        -0.066 - len * 0.6,
        0.007,
        0.008,
        len,
        0.01,
      ).rotation.x = -0.19;
    }
    oval(
      hand,
      skin,
      -s * 0.032,
      -0.041,
      0.014,
      0.012,
      0.032,
      0.011,
    ).rotation.z = -s * 0.51;
    mesh(elbow, new T.CylinderGeometry(0.03, 0.03, 0.014, 9), gold, 0, -0.246);

    const thigh = group(root, s * 0.096, 0),
      knee = group(thigh, 0, -0.51),
      foot = group(knee, 0, -0.493);
    rings(
      thigh,
      skin,
      [
        [-0.53, 0.048, 0.052],
        [-0.49, 0.056, 0.059, 0.006],
        [-0.449, 0.055, 0.059],
        [-0.374, 0.065, 0.074],
        [-0.287, 0.081, 0.088],
        [-0.202, 0.096, 0.103],
        [-0.135, 0.103, 0.112],
        [0, 0.095, 0.1],
      ],
      9,
    );
    rings(
      knee,
      boot,
      [
        [-0.53, 0.045, 0.062, 0.009],
        [-0.476, 0.046, 0.049],
        [-0.448, 0.04, 0.043],
        [-0.387, 0.037, 0.044],
        [-0.297, 0.055, 0.059, -0.012],
        [-0.184, 0.073, 0.077, -0.012],
        [-0.11, 0.072, 0.076, -0.008],
        [-0.068, 0.064, 0.066],
        [0.023, 0.065, 0.073],
        [0.039, 0.071, 0.078],
        [0.044, 0.065, 0.072],
      ],
      9,
    );
    rings(
      foot,
      boot,
      [
        [-0.135, 0.053, 0.077, 0.124],
        [-0.115, 0.057, 0.091, 0.116],
        [-0.088, 0.055, 0.102, 0.091],
        [-0.059, 0.049, 0.079, 0.031],
        [-0.009, 0.042, 0.053, 0.002],
      ],
      9,
    );
    oval(foot, boot, 0, -0.043, 0, 0.049, 0.053, 0.058);
    mesh(
      foot,
      new T.CylinderGeometry(0.017, 0.009, 0.12, 6),
      boot,
      0,
      -0.074,
      -0.031,
    );
    return { s, arm, elbow, hand, thigh, knee, foot };
  });
  return {
    root,
    head,
    body,
    limbs,
    hair,
    trim,
    boot,
    fabric,
    signature,
    alternates,
    pose(t, walk, background = false, distant = background) {
      const {
        hipX,
        hipY,
        hipRoll,
        hipYaw,
        pivot,
        leg,
        angle,
        rest,
        sway,
        idle,
        turn,
      } = gait(t, walk, id, background);
      root.position.y = hipY;
      const ease = T.MathUtils.smoothstep;
      const clock = Math.max(0, t - 2.59) % 5.6;
      const accent = (start, peak, end) =>
        ease(clock, start, peak) * (1 - ease(clock, peak, end));
      const sign = [1, 1, -1, -1, -1, 1][id];
      // Pivot on the ball of the planted shoe. The head follows the chest.

      const yaw = -sign * pivot * [0.84, 1.14, 0.91, 0.75, 1.02, 1.18][id];
      root.rotation.y = yaw;
      root.position.x =
        -0.012 * (1 - Math.cos(yaw)) - (stride / 2 + 0.102) * Math.sin(yaw);
      if (!background)
        root.position.z +=
          (stride / 2 + 0.102) * (1 - Math.cos(yaw)) - 0.012 * Math.sin(yaw);
      const shift = accent(0.34, 1.16, 2.32) - 0.75 * accent(2.42, 3.58, 4.96);
      const glance = accent(0.02, 0.5, 1.23) - accent(1.63, 2.26, 3.36);
      const gesture =
        rest * ease(clock, 0.45, 1.11) * (1 - ease(clock, 1.52, 2.32));
      const release = ease(clock, 1.2, 1.8);
      orbits.forEach((orbit, j) =>
        orbit.rotation.set(
          1.34 + 0.14 * Math.sin(t * 2 + j),
          0.18,
          -0.34 + j * 0.32 + 0.31 * Math.sin(t * 2 + j),
          "ZXY",
        ),
      );
      const breath = Math.sin(t * 2.7 + id);
      body.position.x = hipX;
      body.scale.y = 1 + 0.009 * breath;
      body.rotation.y =
        0.18 * Math.cos(angle - 0.48) * walk +
        sign *
          rest *
          (-0.265 -
            [0.18, 0.34, 0.29, 0.74, 0.12, 0.48][id] * shift +
            0.075 * idle);
      body.rotation.z =
        -0.085 * Math.sin(angle - 0.53) * walk +
        sign * rest * (0.064 + 0.071 * shift + 0.016 * idle);
      body.rotation.x =
        0.032 * Math.sin(angle * 2) * walk -
        0.043 * rest +
        0.032 * rest * glance -
        0.065 * pivot;
      drape(
        t,
        walk,
        hipYaw - 0.84 * body.rotation.y,
        hipRoll - body.rotation.z * 1.1,
      );
      flex?.(t, walk);

      head.rotation.y =
        -body.rotation.y * 0.81 +
        sign * rest * (0.06 + 0.28 * glance + 0.05 * idle) -
        yaw * 0.93 -
        sign * 0.23 * accent(2.17, 2.85, 3.8);
      head.rotation.x =
        -0.063 -
        0.045 * turn * rest +
        0.128 * gesture +
        0.019 * Math.sin(angle * 2 + 0.6) * walk;
      head.rotation.z =
        -body.rotation.z * 0.61 - sign * rest * (0.043 + 0.072 * glance);
      animateHead(t, walk, angle, gesture, distant);
      for (const { s, arm, elbow, hand, thigh, knee, foot } of limbs) {
        const target = leg(s);
        thigh.position.set(
          hipX + target.hipOffset,
          target.hipHeight,
          target.hipDepth,
        );
        thigh.rotation.set(target.pitch, 0, target.roll, "ZXY");
        knee.rotation.x = target.knee;
        foot.rotation.set(
          target.toe - target.pitch - target.knee,
          0,
          -target.roll,
          "XZY",
        );
        const poseArm = s === sign || id === 4;
        const lead = background
          ? rest
          : ease(t, 1.43 + id * 0.055, 2.41 + id * 0.065);
        const pose = poseArm ? (id === 4 && s === 1 ? rest : lead) : 0;
        // Reset all axes before blending the reach. No state from prior frames.
        arm.rotation.set(0, 0, 0);
        hand.rotation.set(0, 0, 0);
        elbow.rotation.set(0, 0, 0);
        arm.position.y =
          0.398 +
          0.018 * walk * s * Math.sin(angle - 0.52) +
          0.014 * rest * s * glance;
        arm.rotation.x =
          s * 0.345 * Math.cos(angle - 0.48) * walk * (1 - pose) - 0.11 * pose;
        arm.rotation.z =
          s *
          (0.195 +
            0.065 * sway * walk +
            (0.695 + 0.085 * shift) * pose +
            0.04 * rest +
            0.075 * pivot);
        elbow.rotation.z = -s * ((1.61 + 0.115 * shift) * pose + 0.06);
        elbow.rotation.x = -0.19 - 0.24 * pose - 0.12 * walk * Math.sin(angle);
        hand.rotation.z = -s * 0.48 * pose;
        hand.rotation.y =
          -s * 0.63 * (1 - pose) +
          0.26 * Math.sin(angle - 1.12) * walk +
          0.18 * pivot * s;
        if (!poseArm && gesture > 0) {
          let goal, fingers;
          if (id === 0) {
            goal = new T.Vector3(
              -0.055 - 0.187 * release,
              0.539 - 0.06 * release,
              0.201 + 0.278 * release,
            );
            fingers = new T.Vector3(
              0.55 - 0.8 * release,
              0.79 - 0.65 * release,
              -0.16 + 1.1 * release,
            );
          } else if (id === 1) {
            goal = new T.Vector3(-0.103 - 0.043 * release, 0.61, 0.151);
          } else if (id === 2) {
            goal = new T.Vector3(0.104, 0.715, 0.197);
            fingers = new T.Vector3(-1, 0.08, -0.06);
          } else if (id === 3) {
            goal = new T.Vector3(0.226, 0.259, 0.173);
            fingers = new T.Vector3(-0.8, -0.52, 0.012);
          } else {
            goal = new T.Vector3(
              -0.542,
              0.316 + 0.095 * Math.sin(4 * t),
              0.226,
            );
            fingers = new T.Vector3(-0.7, 0.32, 0.13);
          }
          // Arc the wrist forward instead of sweeping the arm out sideways.
          const arc = Math.sin(gesture * Math.PI);
          const target = new T.Vector3(s * 0.31, -0.158, 0.085).lerp(
            goal,
            gesture,
          );
          target.z += 0.155 * arc;
          target.x += s * 0.036 * arc;
          const direction = new T.Vector3(-s * 0.2, -1, 0.12).lerp(
            fingers ?? new T.Vector3(-s * 0.41, 0.83, -0.27),
            gesture,
          );
          direction.z += 0.9 * arc;
          reach(
            { arm, elbow, hand, s },
            target,
            ease(gesture, 0, 0.26),
            direction,
          );
        }
      }
    },
  };
}

function llama(parent) {
  const root = group(parent),
    torso = group(root, 0, -0.17),
    neck = group(torso, 0, 0.115, 0.39),
    face = group(neck, 0, 0.616, 0.012);
  const wool = mat(0xe4c49d, { flatShading: false }),
    cream = mat(0xffedd1, { flatShading: false }),
    nose = mat(0x39212a),
    pink = mat(0xbe7870),
    blue = finish(mat(0x1440c8), "satin"),
    gold = finish(mat(0xffc859), "metal");
  oval(torso, wool, 0, 0.01, 0, 0.355, 0.37, 0.605);
  rings(
    neck,
    cream,
    [
      [-0.26, 0.158, 0.095],
      [0.01, 0.268, 0.205],
      [0.28, 0.197, 0.167],
      [0.5, 0.15, 0.14],
      [0.66, 0.127, 0.126],
    ],
    24,
  );
  oval(face, cream, 0, 0, 0, 0.223, 0.207, 0.19);
  oval(face, wool, 0, -0.098, 0.124, 0.144, 0.1, 0.132);
  const ears = [],
    legs = [];
  // A single instanced mesh per region keeps the curls attached to the rig.
  function fleece(parent, n, place) {
    const curls = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), wool, n);
    const dummy = new T.Object3D();
    for (let i = 0; i < n; i++) {
      const a = i * 2.399963,
        f = (i + 0.5) / n;
      const [x, y, z, r] = place(a, f);
      dummy.position.set(x, y, z);
      dummy.rotation.set(i * 0.3, a, 0);
      dummy.scale.setScalar(r * (0.89 + 0.145 * Math.sin(13 * i)));
      dummy.updateMatrix();
      curls.setMatrixAt(i, dummy.matrix);
      curls.setColorAt(
        i,
        new T.Color().setScalar(0.83 + 0.16 * Math.cos(i * 19)),
      );
    }
    parent.add(curls);
  }
  fleece(torso, 266, (a, f) => {
    const k = Math.sqrt(4 * f * (1 - f));
    return [
      0.333 * k * Math.cos(a),
      0.33 * (2 * f - 1),
      0.59 * k * Math.sin(a),
      0.079,
    ];
  });
  fleece(neck, 145, (a, f) => [
    Math.cos(a) * (0.255 - 0.115 * f),
    f * 0.657 - 0.093,
    Math.sin(a) * (0.208 - 0.083 * f),
    0.059,
  ]);
  fleece(face, 84, (a, f) => {
    const k = Math.sqrt(1 - f * f);
    return [
      0.201 * k * Math.cos(a),
      0.078 + 0.146 * f,
      0.157 * k * Math.sin(a),
      0.055,
    ];
  });
  // Oversized enamel badge. Keep its white mark unlit under the chin.
  const bib = group(neck, 0, 0.127, 0.267);
  bib.scale.setScalar(0.52);
  mesh(bib, new T.CylinderGeometry(0.294, 0.294, 0.065, 40), gold).rotation.x =
    Math.PI / 2;
  mesh(
    bib,
    new T.CylinderGeometry(0.275, 0.275, 0.068, 40),
    blue,
    0,
    0,
    0.006,
  ).rotation.x = Math.PI / 2;
  const pin = print(6);
  pin.repeat.set(1, 1);
  pin.magFilter = T.LinearFilter;
  const badge = mesh(
    bib,
    new T.CircleGeometry(0.264, 64),
    new T.MeshBasicMaterial({ map: pin }),
    0,
    0,
    0.044,
  );
  badge.renderOrder = 2;
  const snout = group(face, 0, -0.068, 0.214);
  for (const s of [-1, 1]) {
    const ear = group(face, s * 0.147, 0.133, -0.025);
    ears.push({ ear, s });
    rings(
      ear,
      cream,
      [
        [0, 0.041, 0.039],
        [0.097, 0.058, 0.045],
        [0.185, 0.033, 0.026],
        [0.24, 0.006, 0.004],
      ],
      10,
    );
    oval(ear, pink, 0, 0.114, 0.031, 0.034, 0.095, 0.013);
    oval(snout, cream, s * 0.045, -0.032, 0.021, 0.078, 0.062, 0.054);
    oval(snout, nose, s * 0.018, 0.007, 0.071, 0.028, 0.017, 0.013).rotation.z =
      s * 0.37;
    oval(
      snout,
      nose,
      s * 0.019,
      -0.057,
      0.069,
      0.023,
      0.004,
      0.005,
    ).rotation.z = s * 0.23;
    const lens = group(face, s * 0.107, 0.009, 0.161);
    lens.rotation.y = 0.37 * s;
    oval(lens, gold, 0, 0, 0, 0.107, 0.079, 0.03);
    oval(
      lens,
      mat(0x100c19, { roughness: 0.27, metalness: 0.62 }),
      0,
      0,
      0.007,
      0.099,
      0.072,
      0.032,
    );
    oval(
      lens,
      mat(0x655b78),
      -0.031,
      0.031,
      0.033,
      0.028,
      0.006,
      0.003,
    ).rotation.z = 0.37;
    const cape = group(torso, s * 0.236, 0.02, -0.052);
    rings(
      cape,
      blue,
      [
        [-0.323, 0.204, 0.504],
        [-0.272, 0.199, 0.515],
        [-0.135, 0.19, 0.527],
        [0.132, 0.173, 0.51],
        [0.283, 0.124, 0.434],
        [0.362, 0.037, 0.265],
        [0.364, 0.002, 0.003],
      ],
      20,
    );
    rings(
      cape,
      gold,
      [
        [-0.32, 0.206, 0.508],
        [-0.301, 0.204, 0.514],
      ],
      20,
    );
    for (const d of [-1, 1]) {
      const upper = group(torso, s * 0.166, -0.096, d * 0.342),
        shin = group(upper, 0, -0.4);
      rings(upper, wool, [
        [-0.43, 0.061, 0.071],
        [-0.256, 0.079, 0.088],
        [-0.08, 0.136, 0.14],
        [0.1, 0.135, 0.153],
      ]);
      rings(shin, cream, [
        [-0.369, 0.044, 0.048],
        [-0.29, 0.041, 0.041],
        [-0.103, 0.055, 0.062],
        [0, 0.068, 0.074],
      ]);
      const hoof = group(shin, 0, -0.357);
      for (const k of [-1, 1])
        oval(hoof, nose, k * 0.024, -0.033, 0.021, 0.036, 0.049, 0.078);
      legs.push({ upper, shin, hoof, s, d });
    }
  }
  mesh(face, new T.BoxGeometry(0.091, 0.014, 0.017), gold, 0, 0.018, 0.194);
  return {
    root,
    head: face,
    pose(t, walk) {
      const phase = travel(t) * Math.PI,
        rest = 1 - walk;
      root.position.y = 1.078 - 0.034 * Math.cos(2 * phase) * walk;
      torso.rotation.y = 0.13 * rest * Math.sin(t * 2.6);
      torso.rotation.z = 0.028 * walk * Math.sin(phase);
      neck.rotation.y = -torso.rotation.y;
      neck.rotation.x = 0.047 * walk * Math.sin(phase * 2);
      face.rotation.y = rest * 0.33 * Math.sin(2.4 * t);
      face.rotation.z = rest * 0.17 * Math.sin(3 * t);
      face.rotation.x =
        0.042 * Math.cos(phase * 2) + rest * 0.1 * Math.sin(t * 3);
      snout.position.y = -0.068 + 0.006 * Math.cos(t * 9);
      for (const { ear, s } of ears)
        ear.rotation.z =
          -s * (0.214 + 0.19 * Math.max(0, Math.sin(t * 5 + s)) ** 6);
      for (const { upper, shin, hoof, s, d } of legs) {
        const a = phase + (s * d < 0 ? Math.PI : 0);
        const bend = d * (0.115 + 0.76 * Math.max(0, -Math.sin(a)) * walk);
        upper.rotation.x = -0.398 * walk * Math.cos(a) - bend * 0.48;
        shin.rotation.x = bend;
        hoof.rotation.x = -upper.rotation.x - bend;
      }
    },
  };
}
