// vehicle.js — the Solar Salt-Skiff: industrial yellow-orange hover hull,
// folding solar wings, gold-blue thrusters and a salt-dust wake. It hovers
// above the crust, banks into turns and boosts hardest on flat salt.

import { radialTexture } from '../world/sky.js';

const T = window.THREE;

// Connected rod between two exact endpoints (see landmarks.js rodBetween).
function rodBetween(a, b, r, mat) {
  const va = new T.Vector3(...a), vb = new T.Vector3(...b);
  const dir = vb.clone().sub(va);
  const m = new T.Mesh(new T.CylinderGeometry(r, r, dir.length(), 8), mat);
  m.position.copy(va).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

export function buildSkiff() {
  const g = new T.Group();
  const hullMat = new T.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.35, flatShading: true });
  const darkMat = new T.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.5 });
  const whiteMat = new T.MeshStandardMaterial({ color: 0xfff7e6, roughness: 0.6, flatShading: true });
  const add = (mesh) => { mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh; };

  // Aerodynamic tapered hull: a lathed profile (full stern, swelling
  // midships, pointed nose) flattened vertically, plus a deck spine.
  // Lathe axis is +Y; rotation.x=PI/2 maps it to +Z (the nose).
  const profile = [
    [0.02, -4.0], [0.85, -3.9], [1.3, -3.2], [1.52, -1.6], [1.55, -0.2],
    [1.42, 1.1], [1.12, 2.4], [0.68, 3.6], [0.3, 4.35], [0.03, 4.85],
  ].map(([r, y]) => new T.Vector2(r, y));
  const hull = add(new T.Mesh(new T.LatheGeometry(profile, 14), hullMat));
  hull.rotation.x = Math.PI / 2;
  hull.scale.set(1.18, 1, 0.56); // local z is world height after the flip
  hull.position.y = 1.0;
  // Teal keel stripe fused along the hull belly.
  const keel = add(new T.Mesh(new T.BoxGeometry(0.5, 0.34, 5.6),
    new T.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5, flatShading: true })));
  keel.position.set(0, 0.32, -0.2);
  const deck = add(new T.Mesh(new T.BoxGeometry(1.9, 0.5, 5.6), whiteMat));
  deck.position.set(0, 1.45, -0.4);
  const noseStripe = add(new T.Mesh(new T.BoxGeometry(1.2, 0.34, 1.6),
    new T.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5, flatShading: true })));
  noseStripe.position.set(0, 1.42, 3.1);
  noseStripe.rotation.x = -0.3;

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

  // Transparent teal-glass cockpit canopy bubble over the seat front and
  // handlebar, seated in a gold rim ring fused to the deck rails.
  const canopy = new T.Mesh(
    new T.SphereGeometry(1.28, 22, 13, 0, Math.PI * 2, 0, 1.18),
    new T.MeshStandardMaterial({
      color: 0x2dd4bf, roughness: 0.06, metalness: 0.15, transparent: true,
      opacity: 0.35, emissive: 0x0e7c86, emissiveIntensity: 0.35,
      side: T.DoubleSide, depthWrite: false,
    }));
  canopy.scale.set(0.92, 0.88, 1.5);
  canopy.position.set(0, 1.66, 0.42);
  g.add(canopy);
  const canopyRim = add(new T.Mesh(new T.TorusGeometry(1.16, 0.075, 9, 30),
    new T.MeshStandardMaterial({ color: 0xf5b81e, roughness: 0.32, metalness: 0.7 })));
  canopyRim.rotation.x = Math.PI / 2;
  canopyRim.scale.set(0.92, 1.5, 1);
  canopyRim.position.set(0, 2.08, 0.42);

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
  // Wing hinges + frame: a clear hinge barrel along each wing root, gold
  // hinge knuckles, and frame rods running hull flank -> wing underside
  // with exact endpoints on both parts.
  for (const side of [-1, 1]) {
    const hinge = add(new T.Mesh(new T.CylinderGeometry(0.23, 0.23, 2.9, 12), darkMat));
    hinge.rotation.x = Math.PI / 2;
    hinge.position.set(side * 1.62, 1.72, -1.5);
    for (const zz of [-2.7, -1.5, -0.3]) {
      const knuckle = add(new T.Mesh(new T.CylinderGeometry(0.31, 0.31, 0.42, 12), frameMat));
      knuckle.rotation.x = Math.PI / 2;
      knuckle.position.set(side * 1.62, 1.72, zz);
    }
    for (const zz of [-2.55, -0.45]) {
      // Spar from the hinge barrel out under the panel to near the tip.
      g.add(rodBetween([side * 1.62, 1.66, zz], [side * 5.05, 2.02, zz], 0.11, frameMat));
      // Diagonal brace from the lower hull flank up to mid-wing.
      g.add(rodBetween([side * 1.15, 0.72, zz], [side * 3.6, 1.86, zz], 0.09, darkMat));
    }
    // Thruster pod fairing tying each nozzle into the hull flank.
    const pod = add(new T.Mesh(new T.BoxGeometry(1.5, 1.15, 3.2), hullMat));
    pod.position.set(side * 1.05, 1.05, -2.35);
  }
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
  // Sail hinge barrel at the mast foot + frame rods mast -> sail corners.
  const sailHinge = add(new T.Mesh(new T.CylinderGeometry(0.26, 0.26, 0.9, 12), darkMat));
  sailHinge.rotation.z = Math.PI / 2;
  sailHinge.position.set(0, 1.62, -2.42);
  g.add(rodBetween([0, 4.55, -2.78], [0, 4.95, -3.62], 0.07, frameMat));
  g.add(rodBetween([0, 4.55, -2.78], [0, 4.95, -1.82], 0.07, frameMat));
  g.add(rodBetween([0, 2.1, -2.52], [0, 2.35, -3.55], 0.07, frameMat));
  g.add(rodBetween([0, 2.1, -2.52], [0, 2.35, -1.9], 0.07, frameMat));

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
  const COUNT = 260;
  const pos = new Float32Array(COUNT * 3).fill(-999);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  const points = new T.Points(geo, new T.PointsMaterial({
    map: radialTexture('rgba(255,246,224,0.9)', 'rgba(255,246,224,0)'),
    size: 4.6, transparent: true, opacity: 0.42, depthWrite: false,
  }));
  let head = 0;
  return {
    points,
    emit(x, y, z, spread) {
      for (let k = 0; k < 5; k++) {
        pos[head * 3] = x + (Math.random() - 0.5) * spread;
        pos[head * 3 + 1] = y + Math.random() * 0.8;
        pos[head * 3 + 2] = z + (Math.random() - 0.5) * spread;
        head = (head + 1) % COUNT;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
