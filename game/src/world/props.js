// props.js — dressing that keeps the pan from ever reading empty: brutalist
// ruins, salt crystal clusters, survey stakes, wind-bent shrubs, drifting
// salt dust and glittering crust sparkles.

import { RUINS } from '../gameplay/worldState.js';
import { radialTexture } from './sky.js';

const T = window.THREE;

let seed = 4242;
function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

function ruin(x, z, rot) {
  const g = new T.Group();
  const concrete = new T.MeshStandardMaterial({ color: 0xcac2ae, roughness: 0.95, flatShading: true });
  const dark = new T.MeshStandardMaterial({ color: 0x8d8471, roughness: 0.97, flatShading: true });
  const slab = (w, h, d, px, py, pz, rz = 0) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), concrete);
    m.position.set(px, py, pz); m.rotation.z = rz;
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
  };
  slab(16, 1.4, 12, 0, 0.7, 0);
  slab(1.4, 15, 12, -7.3, 8.4, 0);
  slab(1.4, 10, 12, 7.3, 5.9, 0);
  slab(16, 1.4, 12, -1.5, 16.4, 0, 0.05);
  slab(1.2, 8, 1.2, 2, 5.4, -4.5, 0.1);
  slab(1.2, 8, 1.2, 2, 5.4, 4.5, -0.06);
  const rubble = new T.Mesh(new T.DodecahedronGeometry(2.6, 0), dark);
  rubble.position.set(5, 1.2, 7); rubble.castShadow = true;
  g.add(rubble);
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  return g;
}

export function buildProps() {
  const group = new T.Group();
  for (const r of RUINS) group.add(ruin(r.x, r.z, r.rot));

  // Salt crystal clusters.
  const crystalMat = new T.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.25, metalness: 0.1, flatShading: true,
    emissive: 0xbfd9d4, emissiveIntensity: 0.25,
  });
  const crystalGeo = new T.ConeGeometry(0.8, 3.2, 5);
  const crystals = new T.InstancedMesh(crystalGeo, crystalMat, 240);
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
  for (let i = 0; i < 240; i++) {
    const a = rnd() * Math.PI * 2, r = 46 + rnd() * 370;
    const s = 0.5 + rnd() * 1.7;
    e.set((rnd() - 0.5) * 0.5, rnd() * Math.PI, (rnd() - 0.5) * 0.5);
    q.setFromEuler(e);
    m.compose(new T.Vector3(Math.cos(a) * r, s * 1.1, Math.sin(a) * r - 30), q, new T.Vector3(s, s, s));
    crystals.setMatrixAt(i, m);
  }
  crystals.castShadow = true;
  group.add(crystals);

  // Dry shrubs: dark teal cones that give the white pan scale.
  const shrubMat = new T.MeshStandardMaterial({ color: 0x5b8a72, roughness: 1, flatShading: true });
  const shrubGeo = new T.ConeGeometry(1.5, 2.6, 7);
  const shrubs = new T.InstancedMesh(shrubGeo, shrubMat, 170);
  for (let i = 0; i < 170; i++) {
    const a = rnd() * Math.PI * 2, r = 60 + rnd() * 360;
    const s = 0.7 + rnd() * 1.5;
    e.set((rnd() - 0.5) * 0.24, rnd() * Math.PI, (rnd() - 0.5) * 0.24);
    q.setFromEuler(e);
    m.compose(new T.Vector3(Math.cos(a) * r, s * 0.62, Math.sin(a) * r - 30), q, new T.Vector3(s * 1.25, s * 0.55, s * 1.25));
    shrubs.setMatrixAt(i, m);
  }
  shrubs.castShadow = true;
  group.add(shrubs);

  // Survey stakes with orange flags marking a spiral to the spire.
  const stakeMat = new T.MeshStandardMaterial({ color: 0x57534e, roughness: 0.8 });
  const flagMat = new T.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7, side: T.DoubleSide });
  for (let i = 0; i < 40; i++) {
    const a = i * 0.62, r = 52 + i * 8.6;
    const x = Math.cos(a) * r, z = Math.sin(a) * r - 30;
    const stake = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 2.6, 6), stakeMat);
    stake.position.set(x, 1.3, z);
    const flag = new T.Mesh(new T.PlaneGeometry(1.25, 0.66), flagMat);
    flag.position.set(x + 0.65, 2.25, z);
    flag.rotation.y = a;
    group.add(stake, flag);
  }

  // Drifting salt dust in the wind.
  const dustCount = 900;
  const pos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    pos[i * 3] = (rnd() - 0.5) * 760;
    pos[i * 3 + 1] = 0.6 + rnd() * 15;
    pos[i * 3 + 2] = (rnd() - 0.5) * 760 - 30;
  }
  const dustGeo = new T.BufferGeometry();
  dustGeo.setAttribute('position', new T.BufferAttribute(pos, 3));
  const dust = new T.Points(dustGeo, new T.PointsMaterial({
    map: radialTexture('rgba(255,250,235,0.8)', 'rgba(255,250,235,0)'),
    size: 2.4, transparent: true, opacity: 0.5, depthWrite: false,
  }));
  group.add(dust);

  return { group, dust };
}
