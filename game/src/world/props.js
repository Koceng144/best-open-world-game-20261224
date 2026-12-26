// props.js — dressing that keeps the pan from ever reading empty: brutalist
// ruins, salt crystal clusters, survey stakes, wind-bent shrubs, drifting
// salt dust and glittering crust sparkles.

import { LANDMARKS, MESAS, RUINS, WORLD } from '../gameplay/worldState.js';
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

  // Low edge stones ONLY along the rail lines and at mesa feet — the open
  // pan itself stays clean white hex crust (no green pyramids, no spikes).
  const stoneMat = new T.MeshStandardMaterial({
    color: 0xe9dfc8, roughness: 0.95, flatShading: true,
  });
  const stoneGeo = new T.DodecahedronGeometry(1, 0);
  const spots = [];
  const railPts = [...LANDMARKS.map((lm) => [lm.x, lm.z])];
  for (let i = 0; i < railPts.length; i++) {
    const [ax, az] = railPts[i];
    const [bx, bz] = railPts[(i + 1) % railPts.length];
    const len = Math.hypot(bx - ax, bz - az);
    for (let d = 14; d < len - 8; d += 17) {
      const t = d / len, side = (spots.length % 2 ? 1 : -1) * (3.4 + rnd() * 2.2);
      const px = -(bz - az) / len, pz = (bx - ax) / len;
      spots.push([ax + (bx - ax) * t + px * side, az + (bz - az) * t + pz * side]);
    }
    // Spoke stones from plaza toward each landmark.
    for (let d = 52; d < len * 0.9; d += 26) {
      const t = d / Math.hypot(ax - WORLD.spire.x, az - WORLD.spire.z);
      if (t > 0.92) break;
      const side = (spots.length % 2 ? 1 : -1) * 3.6;
      const dx = ax - WORLD.spire.x, dz = az - WORLD.spire.z;
      const dl = Math.hypot(dx, dz);
      spots.push([WORLD.spire.x + dx * t - dz / dl * side,
        WORLD.spire.z + dz * t + dx / dl * side]);
    }
  }
  for (const ms of MESAS) {
    for (let i = 0; i < 10; i++) {
      const a = rnd() * Math.PI * 2;
      const rr = ms.r * (1.16 + rnd() * 0.2);
      spots.push([ms.x + Math.cos(a) * rr, ms.z + Math.sin(a) * rr * ms.s]);
    }
  }
  const stones = new T.InstancedMesh(stoneGeo, stoneMat, spots.length);
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
  spots.forEach(([x, z], i) => {
    const s = 0.55 + rnd() * 1.15;
    e.set(rnd() * 0.6, rnd() * Math.PI, rnd() * 0.6);
    q.setFromEuler(e);
    m.compose(new T.Vector3(x, s * 0.3, z), q, new T.Vector3(s * 1.3, s * 0.5, s));
    stones.setMatrixAt(i, m);
  });
  stones.castShadow = true; stones.receiveShadow = true;
  group.add(stones);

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
