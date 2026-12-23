import * as T from "three";

// Each row is a cut. Each column has its own face, hair rig and choreography.
const dyes = [
  ["063d34", "68ffce", "f6be56"],
  ["cf3209", "ff814a", "281418"],
  ["30239e", "989fff", "eeeafa"],
  ["102974", "4baaff", "162142"],
  ["93171a", "ff8522", "231819"],
  ["121119", "edefff", "e5e9ff"],
  ["500a2f", "ff83cb", "351417"],
  ["03253b", "00edff", "fff2d6"],
  ["042714", "77fd95", "e76637"],
  ["812408", "ffc352", "f3cd81"],
  ["310c52", "b987ff", "fffbea"],
  ["830016", "ff4256", "190d18"],
  ["101742", "768bff", "ef4759"],
  ["392200", "ffd580", "6e2614"],
  ["670a18", "ff7379", "231923"],
  ["12492d", "6effcd", "fff3d4"],
  ["24262a", "c7e9ff", "6986e4"],
  ["5e2352", "ffbaff", "e996c8"],
  ["40040a", "fa4026", "201524"],
  ["071827", "8baeff", "70bafb"],
  ["131119", "ffe0ad", "e9b46b"],
  ["481370", "dd8bff", "e282e5"],
  ["06443e", "4de5d9", "d74929"],
  ["422307", "ffd148", "7d3517"],
];
export function styleLook(look, slot, brand, seed = 0) {
  const { hair, trim, boot, fabric, signature, alternates } = look;
  if (!fabric) return;
  let [ink, foil, wig] = dyes[slot];
  if (seed) {
    const hue = seed % 360;
    ink = new T.Color().setHSL(hue / 360, 0.8, 0.046).getHexString();
    foil = new T.Color()
      .setHSL(((hue + 30 + (seed % 80)) % 360) / 360, 0.93, 0.56)
      .getHexString();
    wig = dyes[(seed >>> 8) % dyes.length][2];
  }
  const cut = Math.floor(slot / 6);
  hair.color.set("#" + wig);
  trim.color.set("#" + foil);
  boot.color.set("#" + (cut === 1 ? ink : foil));
  signature.forEach((o) => (o.visible = cut === 0));
  alternates.forEach((o, i) => (o.visible = i === cut - 1));
  // Repaint the same GPU texture, including the cloned UVs on the fan.
  const canvas = fabric.map.image,
    ctx = canvas.getContext("2d");
  ctx.resetTransform();
  ctx.fillStyle = "#" + ink;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "#" + foil;
  ctx.save();
  if (cut === 1) {
    for (let i = 0; i < 128; i += 32) ctx.fillRect(i, 0, 3, 128);
  } else if (cut === 2) {
    for (let i = 0; i < 128; i += 32)
      for (let j = 0; j < 128; j += 32)
        if ((i + j) % 64 === 0) ctx.fillRect(i, j, 32, 32);
  } else if (cut === 3) {
    ctx.translate(64, 64);
    ctx.rotate(Math.PI / 4);
    for (let i = -2; i <= 2; i++) ctx.fillRect(i * 45.255, -100, 12, 200);
  }
  ctx.restore();
  if (seed) {
    ctx.fillStyle = "#fff6dc";
    const step = seed % 2 ? 32 : 64;
    for (let x = step / 2; x < 128; x += step)
      for (let y = step / 2; y < 128; y += step) {
        ctx.beginPath();
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4,
            radius = j % 2 ? 2 : 5 + (seed % 7);
          ctx.lineTo(x + Math.sin(a) * radius, y + Math.cos(a) * radius);
        }
        ctx.fill();
      }
  }
  if (brand) {
    ctx.drawImage(brand, 0, 0);
  }
  fabric.map.repeat.set(cut === 0 ? 7 : 4, cut === 0 ? 3 : 2);
  fabric.roughness = [0.48, 0.23, 0.39, 0.31][cut];
  look.root.traverse((o) => {
    if (o.isMesh)
      for (const m of [o.material].flat())
        if (m.map?.image === canvas) m.map.needsUpdate = true;
  });
  return "#" + foil;
}

export function fittings(body, trim, fabric) {
  const options = [new T.Group(), new T.Group(), new T.Group()];
  for (const g of options) {
    body.add(g);
    g.visible = false;
  }
  function piece(group, geometry, material, x, y, z) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  // Sunburst collar, asymmetric crystal wings, bell skirt and opera sleeves.
  for (let i = 0; i < 23; i++) {
    const a = (i - 11) * 0.143;
    const ray = piece(
      options[0],
      new T.ConeGeometry(0.035, 0.38 + (i % 2) * 0.12, 4),
      trim,
      0.38 * Math.sin(a),
      0.34 + 0.38 * Math.cos(a),
      -0.19,
    );
    ray.rotation.z = -a;
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const blade = piece(
        options[1],
        new T.OctahedronGeometry(1),
        i % 2 ? fabric : trim,
        side * (0.21 + 0.047 * i),
        0.31 + 0.041 * i,
        -0.165,
      );
      blade.scale.set(0.088, (side === 1 ? 0.26 : 0.15) + i * 0.02, 0.074);
      blade.rotation.z = -side * (0.89 - 0.107 * i);
    }
    const puff = piece(
      options[2],
      new T.IcosahedronGeometry(1, 1),
      fabric,
      side * 0.226,
      0.394,
      -0.023,
    );
    puff.scale.set(0.139, 0.15, 0.149);
    if (side === -1)
      for (let j = 0; j < 3; j++) {
        const hoop = piece(
          options[0],
          new T.TorusGeometry(0.24 + j * 0.032, 0.009, 5, 32),
          trim,
          0,
          0.01 - j * 0.06,
          0,
        );
        hoop.rotation.x = Math.PI / 2;
      }
  }
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9;
    const pleat = piece(
      options[2],
      new T.OctahedronGeometry(1),
      i % 3 ? fabric : trim,
      0.246 * Math.sin(a),
      -0.045,
      0.195 * Math.cos(a),
    );
    pleat.scale.set(0.096, 0.26, 0.075);
    pleat.rotation.order = "YXZ";
    pleat.rotation.y = a;
    pleat.rotation.x = -0.59;
  }
  return options;
}
