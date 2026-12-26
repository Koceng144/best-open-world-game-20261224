// character.js — the solar explorer: white-orange robe, wide sun helmet
// with a dark teal visor, segmented flowing cloak, solar backpack with a
// panel grid, boots and gloves. Built from primitives, animated by code:
// walk swing, cloak cloth wave, idle sway, seated pose on the salt-skiff.

const T = window.THREE;

export function buildCharacter() {
  const g = new T.Group();
  const robe = new T.MeshStandardMaterial({ color: 0xf97316, roughness: 0.75, flatShading: true });
  const cloth = new T.MeshStandardMaterial({ color: 0xfff7e6, roughness: 0.85, flatShading: true });
  const teal = new T.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.8, flatShading: true });
  const tealDark = new T.MeshStandardMaterial({ color: 0x0b4f4a, roughness: 0.85, flatShading: true });
  const skin = new T.MeshStandardMaterial({ color: 0xc98a5e, roughness: 0.8 });
  const dark = new T.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
  const gold = new T.MeshStandardMaterial({ color: 0xf5b81e, roughness: 0.32, metalness: 0.65 });

  const add = (mesh, parent = g) => { mesh.castShadow = true; parent.add(mesh); return mesh; };

  // Robe: flared cone body, white chest panel, gold belt with pouches,
  // teal hem trim and shoulder pads for a livelier silhouette.
  const body = add(new T.Mesh(new T.CylinderGeometry(0.42, 0.78, 1.55, 12), robe));
  body.position.y = 1.18;
  const hem = add(new T.Mesh(new T.TorusGeometry(0.76, 0.07, 8, 20), teal));
  hem.rotation.x = Math.PI / 2; hem.position.y = 0.46;
  const chest = add(new T.Mesh(new T.CylinderGeometry(0.46, 0.5, 0.62, 12), cloth));
  chest.position.y = 1.78;
  const emblem = add(new T.Mesh(new T.OctahedronGeometry(0.14, 0), gold));
  emblem.position.set(0, 1.88, 0.48);
  emblem.scale.set(1, 1.5, 0.45);
  const belt = add(new T.Mesh(new T.TorusGeometry(0.5, 0.09, 8, 18), gold));
  belt.rotation.x = Math.PI / 2; belt.position.y = 1.42;
  for (const side of [-1, 1]) {
    const pouch = add(new T.Mesh(new T.BoxGeometry(0.24, 0.3, 0.16), tealDark));
    pouch.position.set(side * 0.46, 1.32, 0.22);
    pouch.rotation.y = side * 0.5;
    const pad = add(new T.Mesh(new T.SphereGeometry(0.24, 12, 9), robe));
    pad.position.set(side * 0.54, 2.06, 0);
    pad.scale.set(1, 0.72, 1);
  }

  // Head and sun helmet with a contrasting dark-teal glossy visor band
  // wrapped around the face, gold trim strips above and below it.
  const head = add(new T.Mesh(new T.SphereGeometry(0.34, 18, 14), skin));
  head.position.y = 2.42;
  const helmet = add(new T.Mesh(new T.SphereGeometry(0.44, 18, 10, 0, Math.PI * 2, 0, 1.25), cloth));
  helmet.position.y = 2.52;
  const brim = add(new T.Mesh(new T.CylinderGeometry(0.72, 0.78, 0.09, 20), robe));
  brim.position.y = 2.56;
  const visorMat = new T.MeshStandardMaterial({
    color: 0x06333d, roughness: 0.07, metalness: 0.8,
    emissive: 0x0e7490, emissiveIntensity: 0.55, side: T.DoubleSide,
  });
  // Cylinder theta: x = r*sin(theta), z = r*cos(theta) — theta 0 faces +z.
  const visor = add(new T.Mesh(
    new T.CylinderGeometry(0.365, 0.365, 0.24, 20, 1, true, -1.05, 2.1), visorMat));
  visor.position.y = 2.44;
  for (const dy of [0.15, -0.15]) {
    const trim = add(new T.Mesh(
      new T.CylinderGeometry(0.372, 0.372, 0.045, 20, 1, true, -1.05, 2.1),
      new T.MeshStandardMaterial({ color: 0xf5b81e, roughness: 0.3, metalness: 0.7, side: T.DoubleSide })));
    trim.position.y = 2.44 + dy;
  }
  for (const side of [-1, 1]) { // visor side pods where the band wraps back
    const pod = add(new T.Mesh(new T.SphereGeometry(0.1, 10, 8), gold));
    pod.position.set(side * 0.34, 2.44, 0.12);
  }
  // Teal neck wrap the cloak hangs from.
  const wrap = add(new T.Mesh(new T.TorusGeometry(0.34, 0.13, 9, 18), teal));
  wrap.rotation.x = Math.PI / 2 - 0.18;
  wrap.position.set(0, 2.18, -0.04);

  // Flowing cloak: three segmented cloth panels (teal centre, robe-orange
  // sides) hanging behind the backpack, each panel three chained segments
  // so animateCharacter can ripple a wave down them. `scarf` stays the
  // centre panel root for export compatibility.
  const capeBar = add(new T.Mesh(new T.BoxGeometry(1.15, 0.15, 0.55), tealDark));
  capeBar.position.set(0, 2.16, -0.52); // shoulder cape the panels hang from
  const cloak = [];
  const panelDefs = [
    { x: -0.44, mat: robe, phase: 0.9, splay: 0.16 },
    { x: 0, mat: teal, phase: 0, splay: 0 },
    { x: 0.44, mat: robe, phase: 1.8, splay: -0.16 },
  ];
  let scarf = null;
  for (const def of panelDefs) {
    const root = new T.Group();
    root.position.set(def.x, 2.14, -0.7);
    root.rotation.z = def.splay;
    g.add(root);
    const segs = [];
    let parent = root;
    const lengths = [0.62, 0.55, 0.48];
    lengths.forEach((len, i) => {
      const pivot = i === 0 ? root : new T.Group();
      if (i > 0) { pivot.position.y = -lengths[i - 1]; parent.add(pivot); }
      const panel = new T.Mesh(
        new T.BoxGeometry(0.34 - i * 0.03, len, 0.055), i === 2 ? tealDark : def.mat);
      panel.position.y = -len / 2;
      panel.castShadow = true;
      pivot.add(panel);
      if (i === 2) { // gold tip trim on the last segment
        const tip = new T.Mesh(new T.BoxGeometry(0.28, 0.09, 0.07), gold);
        tip.position.y = -len + 0.04;
        pivot.add(tip);
      }
      segs.push(pivot);
      parent = pivot;
    });
    cloak.push({ segs, phase: def.phase, splay: def.splay });
    if (def.x === 0) scarf = root;
  }

  // Solar backpack: neat panel with a gold grid of cell lines, frame,
  // rolled chart on top and the glowing relay key at the hip.
  const pack = add(new T.Mesh(new T.BoxGeometry(0.68, 0.92, 0.4), teal));
  pack.position.set(0, 1.72, -0.54);
  const packPanel = add(new T.Mesh(new T.BoxGeometry(0.56, 0.72, 0.08),
    new T.MeshStandardMaterial({ color: 0x1d4e89, roughness: 0.16, metalness: 0.65,
      emissive: 0x0b2a4a, emissiveIntensity: 0.7 })));
  packPanel.position.set(0, 1.74, -0.78);
  for (let i = -1; i <= 1; i++) { // vertical cell lines
    const line = add(new T.Mesh(new T.BoxGeometry(0.028, 0.72, 0.02), gold));
    line.position.set(i * 0.185, 1.74, -0.83);
  }
  for (let i = -2; i <= 2; i++) { // horizontal cell lines
    const line = add(new T.Mesh(new T.BoxGeometry(0.56, 0.028, 0.02), gold));
    line.position.set(0, 1.74 + i * 0.18, -0.83);
  }
  const roll = add(new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.95, 10), cloth));
  roll.rotation.z = Math.PI / 2; roll.position.set(0, 2.22, -0.52);
  const key = add(new T.Mesh(new T.OctahedronGeometry(0.17, 0),
    new T.MeshBasicMaterial({ color: 0xffd34d })));
  key.position.set(0.42, 1.5, -0.42);

  // Arms and legs on pivots for the walk cycle, with gloves and boots.
  const limb = (mat, r, len) => {
    const pivot = new T.Group();
    const mesh = new T.Mesh(new T.CylinderGeometry(r, r * 0.8, len, 9), mat);
    mesh.position.y = -len / 2;
    mesh.castShadow = true;
    pivot.add(mesh);
    return pivot;
  };
  const armL = limb(robe, 0.15, 0.95); armL.position.set(-0.56, 2.02, 0);
  const armR = limb(robe, 0.15, 0.95); armR.position.set(0.56, 2.02, 0);
  const legL = limb(dark, 0.17, 0.85); legL.position.set(-0.26, 0.88, 0);
  const legR = limb(dark, 0.17, 0.85); legR.position.set(0.26, 0.88, 0);
  g.add(armL, armR, legL, legR);
  for (const [arm, side] of [[armL, -1], [armR, 1]]) {
    const cuff = new T.Mesh(new T.CylinderGeometry(0.17, 0.19, 0.2, 10), teal);
    cuff.position.set(0, -0.84, 0);
    cuff.castShadow = true;
    arm.add(cuff);
    const glove = new T.Mesh(new T.SphereGeometry(0.16, 11, 9), dark);
    glove.position.set(0, -1.02, 0.02);
    glove.scale.set(0.9, 1.15, 0.9);
    glove.castShadow = true;
    arm.add(glove);
    arm.rotation.z = side * 0.16;
  }
  for (const leg of [legL, legR]) {
    const boot = new T.Mesh(new T.BoxGeometry(0.26, 0.2, 0.46), dark);
    boot.position.set(0, -0.86, 0.1);
    boot.castShadow = true;
    leg.add(boot);
    const toe = new T.Mesh(new T.BoxGeometry(0.27, 0.1, 0.14), gold);
    toe.position.set(0, -0.92, 0.3);
    leg.add(toe);
    const shin = new T.Mesh(new T.CylinderGeometry(0.19, 0.17, 0.3, 10), robe);
    shin.position.set(0, -0.66, 0);
    leg.add(shin);
  }

  g.scale.setScalar(1.74); // readable at third-person distance
  return { group: g, armL, armR, legL, legR, scarf, key, body, cloak };
}

export function animateCharacter(c, t, speed, seated) {
  const swing = seated ? 0 : Math.min(1, speed / 7) * 0.85;
  const phase = t * (4 + speed * 0.85);
  c.armL.rotation.x = Math.sin(phase) * swing + (seated ? -0.85 : 0);
  c.armR.rotation.x = -Math.sin(phase) * swing + (seated ? -0.85 : 0);
  c.legL.rotation.x = seated ? -1.35 : -Math.sin(phase) * swing;
  c.legR.rotation.x = seated ? -1.35 : Math.sin(phase) * swing;
  // Cloak cloth wave: panels stream back harder with speed (and in the
  // skiff slipstream when seated), each segment lagging the one above.
  const stream = seated ? 0.72 : 0.2 + Math.min(0.62, speed * 0.045);
  if (c.cloak) {
    for (const panel of c.cloak) {
      panel.segs.forEach((seg, i) => {
        seg.rotation.x = stream * (0.55 + i * 0.34)
          + Math.sin(t * 3.4 - i * 0.85 + panel.phase) * (0.07 + i * 0.06)
          + Math.sin(t * 7.1 - i * 1.3 + panel.phase) * 0.025;
        seg.rotation.z = (i === 0 ? panel.splay : 0)
          + Math.sin(t * 2.3 - i * 0.6 + panel.phase) * 0.045;
      });
    }
  } else if (c.scarf) {
    c.scarf.rotation.x = 0.5 + Math.sin(t * 3.1) * 0.12 + Math.min(0.7, speed * 0.03);
  }
  c.key.rotation.y = t * 2.4;
}
