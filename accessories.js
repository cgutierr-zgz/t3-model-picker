import * as T from "three";

// One set of props follows the active rig. No geometry allocations on slider input.
export function accessories() {
  const halo = new T.Group(),
    visor = new T.Group(),
    key = new T.Group();
  const gold = new T.MeshStandardMaterial({
    color: 0xffbd36,
    roughness: 0.19,
    metalness: 0.65,
    emissive: 0x9a4604,
  });
  const light = new T.MeshBasicMaterial({ color: 0xffe799 });
  const neon = new T.MeshBasicMaterial();
  function add(parent, geo, mat, x = 0, y = 0, z = 0) {
    const piece = new T.Mesh(geo, mat);
    piece.position.set(x, y, z);
    parent.add(piece);
    return piece;
  }
  add(halo, new T.TorusGeometry(0.177, 0.009, 6, 40), light).rotation.x =
    Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    add(
      halo,
      new T.OctahedronGeometry(0.021),
      gold,
      0.177 * Math.cos(a),
      0.02,
      0.177 * Math.sin(a),
    ).scale.y = i % 2 ? 1.4 : 2.5;
  }
  add(
    visor,
    new T.CylinderGeometry(0.194, 0.186, 0.057, 16, 1, true, -1.13, 2.26),
    new T.MeshStandardMaterial({
      color: 0x101324,
      metalness: 0.8,
      roughness: 0.14,
      side: T.DoubleSide,
    }),
  );
  for (const y of [-0.024, 0.024])
    add(
      visor,
      new T.CylinderGeometry(0.196, 0.196, 0.009, 16, 1, true, -1.14, 2.28),
      neon,
      0,
      y,
    );
  add(key, new T.TorusGeometry(0.052, 0.014, 7, 18), gold);
  add(key, new T.BoxGeometry(0.029, 0.15, 0.025), gold, 0, -0.12);
  for (const y of [-0.135, -0.18])
    add(key, new T.BoxGeometry(0.06, 0.024, 0.026), gold, 0.024, y);
  const wings = [-1, 1].map((side) => {
    const wing = new T.Group();
    for (let i = 0; i < 3; i++) {
      const blade = add(
        wing,
        new T.OctahedronGeometry(1),
        i === 1 ? gold : light,
        side * (0.08 + i * 0.018),
        0.05 + i * 0.039,
        -0.04,
      );
      blade.scale.set(0.035, 0.12 - i * 0.014, 0.031);
      blade.rotation.z = -side * (0.98 - 0.26 * i);
    }
    return wing;
  });
  return (look, effects = {}) => {
    const { head, limbs, fabric, root } = look;
    head.add(halo, visor);
    halo.position.y = limbs?.length ? 0.36 : 0.41;
    halo.visible = !!effects.ultra;
    visor.position.y = limbs?.length ? 0.018 : 0.016;
    visor.scale.setScalar(limbs ? 1 : 1.16);
    visor.visible = !!effects.cyber;
    neon.color.set(effects.cyber === "red" ? 0xff2244 : 0x19efff);
    (look.body ?? root).add(key);
    key.position.set(
      limbs ? 0.13 : 0,
      limbs ? 0.11 : 0.04,
      limbs ? 0.23 : 0.38,
    );
    key.rotation.z = 0.38;
    key.scale.setScalar(1.17);
    key.visible = !!effects.full;
    wings.forEach((wing, i) => {
      (limbs?.[i].foot ?? root).add(wing);
      wing.position.set(limbs ? 0 : (i ? 1 : -1) * 0.23, limbs ? 0 : -0.14, 0);
      wing.visible = !!effects.fast;
    });
    if (fabric) {
      const effort = effects.effort ?? 0.35;
      fabric.roughness = effects.ultra ? 0.09 : 0.62 - 0.46 * effort;
      fabric.metalness = effects.ultra ? 0.72 : 0.12 + 0.39 * effort;
      fabric.emissive.set(look.trim.color);
      fabric.emissiveIntensity = effects.ultra ? 0.19 : 0.06 * effort;
    }
  };
}
