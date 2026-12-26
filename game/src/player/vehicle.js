// vehicle.js — the Solar Salt-Skiff: industrial yellow-orange hover hull,
// folding solar wings, gold-blue thrusters and a salt-dust wake. It hovers
// above the crust, banks into turns and boosts hardest on flat salt.

import { radialTexture } from '../world/sky.js';

const T = window.THREE;

export function buildSkiff() {
  const g = new T.Group();
  const hullMat = new T.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.35, flatShading: true });
  const darkMat = new T.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.5 });
  const whiteMat = new T.MeshStandardMaterial({ color: 0xfff7e6, roughness: 0.6, flatShading: true });
  const add = (mesh) => { mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh; };

  // Tapered hull from a stretched, flattened cone plus a deck spine.
  const hull = add(new T.Mesh(new T.CylinderGeometry(0.35, 1.55, 7.6, 8), hullMat));
  hull.rotation.x = Math.PI / 2;
  hull.scale.set(1.25, 1, 0.52);
  hull.position.y = 0.95;
  const deck = add(new T.Mesh(new T.BoxGeometry(1.9, 0.5, 5.6), whiteMat));
  deck.position.set(0, 1.45, -0.4);
  const noseStripe = add(new T.Mesh(new T.BoxGeometry(1.2, 0.34, 1.6),
    new T.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5, flatShading: true })));
  noseStripe.position.set(0, 1.28, 2.9);
  noseStripe.rotation.x = -0.18;

  // Cockpit seat, backrest and handlebar the explorer grips.
  const seat = add(new T.Mesh(new T.BoxGeometry(1.25, 0.4, 1.7), darkMat));
  seat.position.set(0, 1.85, -0.7);
  const back = add(new T.Mesh(new T.BoxGeometry(1.25, 1.5, 0.32), darkMat));
  back.position.set(0, 2.5, -1.62);
  back.rotation.x = 0.16;
  const column = add(new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 1.5, 8), darkMat));
  column.position.set(0, 2.2, 0.85);
  column.rotation.x = 0.5;
  const bar = add(new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 1.7, 8), darkMat));
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 2.78, 0.55);

  // Solar wings: dark photovoltaic panels in gold frames, slight dihedral.
  const panelMat = new T.MeshStandardMaterial({
    color: 0x1d4e89, roughness: 0.18, metalness: 0.65,
    emissive: 0x0b2a4a, emissiveIntensity: 0.6,
  });
  const frameMat = new T.MeshStandardMaterial({ color: 0xf5b81e, roughness: 0.35, metalness: 0.7 });
  const wings = [];
  for (const side of [-1, 1]) {
    const wing = new T.Group();
    const panel = new T.Mesh(new T.BoxGeometry(4.6, 0.14, 2.5), panelMat);
    panel.castShadow = true;
    wing.add(panel);
    for (let i = -1; i <= 1; i++) {
      const rib = new T.Mesh(new T.BoxGeometry(0.14, 0.2, 2.5), frameMat);
      rib.position.x = i * 1.55;
      wing.add(rib);
    }
    const tip = new T.Mesh(new T.BoxGeometry(0.5, 0.7, 2.5), hullMat);
    tip.position.x = side * 2.45;
    tip.castShadow = true;
    wing.add(tip);
    wing.position.set(side * 3.1, 1.75, -1.5);
    wing.rotation.z = side * 0.13;
    g.add(wing);
    wings.push(wing);
  }
  // Wing-root struts: solid spars from hull/deck out to each solar wing.
  for (const side of [-1, 1]) {
    for (const zz of [-2.45, -0.55]) {
      const strut = add(new T.Mesh(new T.BoxGeometry(3.4, 0.34, 0.42), frameMat));
      strut.position.set(side * 2.15, 1.62, zz);
      strut.rotation.z = side * 0.1;
    }
    const brace = add(new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 2.3, 8), darkMat));
    brace.position.set(side * 2.05, 1.28, -1.5);
    brace.rotation.z = side * 0.92;
    // Thruster pod fairing tying each nozzle into the hull flank.
    const pod = add(new T.Mesh(new T.BoxGeometry(1.5, 1.15, 3.2), hullMat));
    pod.position.set(side * 1.05, 1.05, -2.35);
  }
  // Tapered nose cone fused to the hull front.
  const nose = add(new T.Mesh(new T.ConeGeometry(0.95, 2.6, 8), hullMat));
  nose.rotation.x = Math.PI / 2;
  nose.scale.set(1.25, 1, 0.55);
  nose.position.set(0, 1.02, 4.35);
  // Cockpit rim rails around the seat.
  for (const side of [-1, 1]) {
    const rail = add(new T.Mesh(new T.BoxGeometry(0.22, 0.5, 3.1), whiteMat));
    rail.position.set(side * 0.98, 1.95, -0.55);
  }

  // Upright solar sail behind the seat, on a mast post fused to the deck.
  const mast = add(new T.Mesh(new T.CylinderGeometry(0.17, 0.22, 3.6, 10), darkMat));
  mast.position.set(0, 3.1, -2.62);
  mast.rotation.x = 0.14;
  const sail = add(new T.Mesh(new T.BoxGeometry(0.14, 3.1, 2.3), panelMat));
  sail.position.set(0, 3.6, -2.5);
  sail.rotation.x = 0.14;
  const sailFrame = add(new T.Mesh(new T.BoxGeometry(0.2, 0.24, 2.5), frameMat));
  sailFrame.position.set(0, 5.15, -2.72);

  // Twin thrusters with additive gold-blue flames.
  const flames = [];
  for (const side of [-1, 1]) {
    const nozzle = add(new T.Mesh(new T.CylinderGeometry(0.52, 0.72, 1.3, 12), darkMat));
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(side * 1.05, 1.05, -3.55);
    const flame = new T.Mesh(
      new T.ConeGeometry(0.55, 3.4, 14, 1, true),
      new T.MeshBasicMaterial({
        color: 0x38bdf8, transparent: true, opacity: 0.75,
        blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide,
      }));
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(side * 1.05, 1.05, -5.6);
    g.add(flame);
    const core = new T.Mesh(
      new T.ConeGeometry(0.3, 2.2, 12, 1, true),
      new T.MeshBasicMaterial({
        color: 0xffd34d, transparent: true, opacity: 0.9,
        blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide,
      }));
    core.rotation.x = -Math.PI / 2;
    core.position.set(side * 1.05, 1.05, -5.0);
    g.add(core);
    flames.push(flame, core);
  }

  // Hover glow disc under the hull.
  const glow = new T.Mesh(
    new T.CircleGeometry(3.6, 28),
    new T.MeshBasicMaterial({
      map: radialTexture('rgba(125,211,252,0.55)', 'rgba(125,211,252,0)'),
      transparent: true, depthWrite: false,
    }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.16;
  glow.scale.set(1, 1.7, 1);
  g.add(glow);

  g.scale.setScalar(1.5);
  return { group: g, flames, wings, glow };
}

// Salt-dust wake: a ring buffer of soft sprites shed behind the skiff.
export function buildWake() {
  const COUNT = 130;
  const pos = new Float32Array(COUNT * 3).fill(-999);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  const points = new T.Points(geo, new T.PointsMaterial({
    map: radialTexture('rgba(255,246,224,0.9)', 'rgba(255,246,224,0)'),
    size: 4.6, transparent: true, opacity: 0.55, depthWrite: false,
  }));
  let head = 0;
  return {
    points,
    emit(x, y, z, spread) {
      for (let k = 0; k < 3; k++) {
        pos[head * 3] = x + (Math.random() - 0.5) * spread;
        pos[head * 3 + 1] = y + Math.random() * 0.8;
        pos[head * 3 + 2] = z + (Math.random() - 0.5) * spread;
        head = (head + 1) % COUNT;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
