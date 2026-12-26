// routes.js — the old survey railway: a rusted ring linking all six relay
// landmarks, spokes to the spire plaza, distance cairns and guide beacons.
// The same polylines are drawn on the minimap and world map.

import { LANDMARKS, WORLD } from './worldState.js';

const T = window.THREE;

export function railLoopPoints() {
  return LANDMARKS.map((lm) => ({ x: lm.x, z: lm.z }));
}

export function railSpokes() {
  return LANDMARKS.map((lm) => [
    { x: WORLD.spire.x, z: WORLD.spire.z },
    { x: lm.x, z: lm.z },
  ]);
}

function trackSegment(group, a, b, sleeperGeo, sleeperMat, railMat) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const len = Math.hypot(dx, dz);
  const ang = Math.atan2(dx, dz);
  const px = Math.cos(ang), pz = -Math.sin(ang);
  // Twin steel rails as long thin boxes.
  for (const off of [-0.85, 0.85]) {
    const rail = new T.Mesh(new T.BoxGeometry(0.22, 0.3, len), railMat);
    rail.position.set((a.x + b.x) / 2 + px * off, 0.32, (a.z + b.z) / 2 + pz * off);
    rail.rotation.y = ang;
    rail.receiveShadow = true;
    group.add(rail);
  }
  // Timber sleepers every 4 m, one instanced mesh per segment.
  const count = Math.floor(len / 4);
  const inst = new T.InstancedMesh(sleeperGeo, sleeperMat, count);
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, ang, 0);
  q.setFromEuler(e);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    m.compose(
      new T.Vector3(a.x + dx * t, 0.12, a.z + dz * t),
      q,
      new T.Vector3(1, 1, 1),
    );
    inst.setMatrixAt(i, m);
  }
  inst.receiveShadow = true;
  group.add(inst);
}

export function buildRoutes() {
  const group = new T.Group();
  const sleeperGeo = new T.BoxGeometry(2.6, 0.24, 0.9);
  const sleeperMat = new T.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.95 });
  const railMat = new T.MeshStandardMaterial({ color: 0x8a5a38, roughness: 0.55, metalness: 0.65 });

  const loop = railLoopPoints();
  for (let i = 0; i < loop.length; i++) {
    trackSegment(group, loop[i], loop[(i + 1) % loop.length], sleeperGeo, sleeperMat, railMat);
  }
  for (const [a, b] of railSpokes()) {
    // Spokes stop short of the plaza so the spire base stays clear.
    const t = 0.12;
    trackSegment(group,
      { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, b,
      sleeperGeo, sleeperMat, railMat);
  }

  // Cairns: stacked salt stones with an orange survey flag every ~70 m.
  const stoneMat = new T.MeshStandardMaterial({ color: 0xe8e0cc, roughness: 1, flatShading: true });
  const flagMat = new T.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7, side: T.DoubleSide });
  const poleMat = new T.MeshStandardMaterial({ color: 0x44403c, roughness: 0.8 });
  const cairnAt = (x, z) => {
    const c = new T.Group();
    let y = 0;
    for (const r of [1.15, 0.88, 0.62, 0.4]) {
      const stone = new T.Mesh(new T.DodecahedronGeometry(r, 0), stoneMat);
      stone.position.set((Math.sin(x * 12.9 + y) * 0.18), y + r * 0.55, Math.cos(z * 7.7 + y) * 0.18);
      stone.rotation.set(y, x + z, y * 2);
      stone.castShadow = true; stone.receiveShadow = true;
      c.add(stone);
      y += r * 0.95;
    }
    const pole = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.4, 6), poleMat);
    pole.position.y = y + 1.0;
    c.add(pole);
    const flag = new T.Mesh(new T.PlaneGeometry(1.15, 0.62), flagMat);
    flag.position.set(0.6, y + 1.85, 0);
    c.add(flag);
    c.position.set(x, 0, z);
    group.add(c);
  };
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i], b = loop[(i + 1) % loop.length];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    for (let d = 56; d < len - 30; d += 72) {
      const t = d / len;
      cairnAt(a.x + (b.x - a.x) * t + 5, a.z + (b.z - a.z) * t + 5);
    }
  }
  return group;
}
