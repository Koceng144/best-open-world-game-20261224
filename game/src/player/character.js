// character.js — the solar explorer: white-orange robe, wide sun helmet,
// teal scarf and backpack. Built from primitives, animated by code: walk
// swing, idle sway, and a seated pose when riding the salt-skiff.

const T = window.THREE;

export function buildCharacter() {
  const g = new T.Group();
  const robe = new T.MeshStandardMaterial({ color: 0xf97316, roughness: 0.75, flatShading: true });
  const cloth = new T.MeshStandardMaterial({ color: 0xfff7e6, roughness: 0.85, flatShading: true });
  const teal = new T.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.8, flatShading: true });
  const skin = new T.MeshStandardMaterial({ color: 0xc98a5e, roughness: 0.8 });
  const dark = new T.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });

  const add = (mesh, parent = g) => { mesh.castShadow = true; parent.add(mesh); return mesh; };

  // Robe: flared cone body with a white chest panel and gold belt.
  const body = add(new T.Mesh(new T.CylinderGeometry(0.42, 0.78, 1.55, 12), robe));
  body.position.y = 1.18;
  const chest = add(new T.Mesh(new T.CylinderGeometry(0.46, 0.5, 0.62, 12), cloth));
  chest.position.y = 1.78;
  const belt = add(new T.Mesh(new T.TorusGeometry(0.5, 0.09, 8, 18),
    new T.MeshStandardMaterial({ color: 0xf5b81e, roughness: 0.35, metalness: 0.6 })));
  belt.rotation.x = Math.PI / 2; belt.position.y = 1.42;

  // Head, sun helmet with brim, goggles and flowing scarf.
  const head = add(new T.Mesh(new T.SphereGeometry(0.34, 18, 14), skin));
  head.position.y = 2.42;
  const helmet = add(new T.Mesh(new T.SphereGeometry(0.44, 18, 10, 0, Math.PI * 2, 0, 1.25), cloth));
  helmet.position.y = 2.52;
  const brim = add(new T.Mesh(new T.CylinderGeometry(0.72, 0.78, 0.09, 20), robe));
  brim.position.y = 2.56;
  const goggles = add(new T.Mesh(new T.BoxGeometry(0.62, 0.27, 0.2),
    new T.MeshStandardMaterial({ color: 0x083344, roughness: 0.1, metalness: 0.65,
      emissive: 0x0e7490, emissiveIntensity: 0.5 })));
  goggles.position.set(0, 2.46, 0.3);
  const visorBand = add(new T.Mesh(new T.TorusGeometry(0.37, 0.07, 8, 20), robe));
  visorBand.rotation.x = Math.PI / 2; visorBand.position.y = 2.5;
  const scarf = add(new T.Mesh(new T.ConeGeometry(0.34, 1.7, 8), teal));
  scarf.position.set(0, 1.9, -0.5);
  scarf.rotation.x = 0.62;
  const scarfTail = add(new T.Mesh(new T.ConeGeometry(0.22, 1.25, 8),
    new T.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.8, flatShading: true })));
  scarfTail.position.set(0.24, 1.82, -0.52);
  scarfTail.rotation.x = 0.85; scarfTail.rotation.z = -0.25;

  // Backpack with a rolled chart and a glowing relay key.
  const pack = add(new T.Mesh(new T.BoxGeometry(0.68, 0.92, 0.4), teal));
  pack.position.set(0, 1.72, -0.54);
  const packPanel = add(new T.Mesh(new T.BoxGeometry(0.56, 0.72, 0.08),
    new T.MeshStandardMaterial({ color: 0x1d4e89, roughness: 0.18, metalness: 0.65,
      emissive: 0x0b2a4a, emissiveIntensity: 0.7 })));
  packPanel.position.set(0, 1.74, -0.78);
  const roll = add(new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.95, 10), cloth));
  roll.rotation.z = Math.PI / 2; roll.position.set(0, 2.22, -0.52);
  const key = add(new T.Mesh(new T.OctahedronGeometry(0.17, 0),
    new T.MeshBasicMaterial({ color: 0xffd34d })));
  key.position.set(0.38, 1.55, -0.55);

  // Arms and legs on pivots for the walk cycle.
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
    const hand = new T.Mesh(new T.SphereGeometry(0.15, 10, 8), skin);
    hand.position.set(0, -0.98, 0);
    arm.add(hand);
    arm.rotation.z = side * 0.16;
  }

  g.scale.setScalar(1.74); // readable at third-person distance
  return { group: g, armL, armR, legL, legR, scarf, key, body };
}

export function animateCharacter(c, t, speed, seated) {
  const swing = seated ? 0 : Math.min(1, speed / 7) * 0.85;
  const phase = t * (4 + speed * 0.85);
  c.armL.rotation.x = Math.sin(phase) * swing + (seated ? -0.85 : 0);
  c.armR.rotation.x = -Math.sin(phase) * swing + (seated ? -0.85 : 0);
  c.legL.rotation.x = seated ? -1.35 : -Math.sin(phase) * swing;
  c.legR.rotation.x = seated ? -1.35 : Math.sin(phase) * swing;
  c.group.position.y += 0; // bob applied by caller through base height
  c.scarf.rotation.x = 0.5 + Math.sin(t * 3.1) * 0.12 + Math.min(0.7, speed * 0.03);
  c.key.rotation.y = t * 2.4;
}
