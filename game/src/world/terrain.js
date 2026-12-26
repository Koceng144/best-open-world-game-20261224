// terrain.js — the hexagonal salt pan, turquoise brine pools with crystal
// rims, layered red mesas and the outer sand apron. The hex crust is a
// procedural canvas texture so the ground sparkles with polygon plates.

import { MESAS, POOLS, WORLD } from '../gameplay/worldState.js';

const T = window.THREE;

function saltTexture() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#f7f1de';
  g.fillRect(0, 0, S, S);
  let seed = 12345;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // Hexagonal crust plates with slightly varied cream tones.
  const R = 34, w = R * Math.sqrt(3), h = R * 1.5;
  for (let row = -1; row < S / h + 1; row++) {
    for (let col = -1; col < S / w + 1; col++) {
      const cx = col * w + (row % 2 ? w / 2 : 0), cy = row * h;
      const tone = 238 + Math.floor(rnd() * 17);
      g.fillStyle = `rgb(${tone},${tone - 9},${tone - 42})`;
      g.strokeStyle = 'rgba(196,178,140,0.85)';
      g.lineWidth = 3;
      g.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 3 * k + Math.PI / 6;
        const x = cx + Math.cos(a) * (R - 2), y = cy + Math.sin(a) * (R - 2);
        if (k === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath(); g.fill(); g.stroke();
      // Raised salt ridge highlight on the sun side of each plate.
      g.strokeStyle = 'rgba(255,255,250,0.9)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(cx - R * 0.72, cy + R * 0.42);
      g.lineTo(cx, cy + R * 0.84);
      g.lineTo(cx + R * 0.72, cy + R * 0.42);
      g.stroke();
    }
  }
  // Mineral speckle.
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.75)' : 'rgba(205,186,148,0.55)';
    g.fillRect(rnd() * S, rnd() * S, 2, 2);
  }
  const tex = new T.CanvasTexture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(46, 46);
  tex.anisotropy = 8;
  return tex;
}

export function buildTerrain() {
  const group = new T.Group();

  const pan = new T.Mesh(
    new T.CircleGeometry(WORLD.radius + 90, 72),
    new T.MeshStandardMaterial({ map: saltTexture(), roughness: 0.62, metalness: 0.04 }),
  );
  pan.rotation.x = -Math.PI / 2;
  pan.receiveShadow = true;
  group.add(pan);

  // Warm sand apron beyond the crust, running to the mesa feet.
  const apron = new T.Mesh(
    new T.RingGeometry(WORLD.radius + 70, 1500, 72),
    new T.MeshStandardMaterial({ color: 0xe6c493, roughness: 1 }),
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.25;
  apron.receiveShadow = true;
  group.add(apron);

  // Brine pools: glossy teal ellipse, white crystal rim, darker deep centre.
  const brineMat = new T.MeshStandardMaterial({
    color: 0x12b5a5, roughness: 0.12, metalness: 0.25,
    emissive: 0x065f5c, emissiveIntensity: 0.35,
  });
  const deepMat = new T.MeshStandardMaterial({ color: 0x0b7d8c, roughness: 0.1, metalness: 0.3 });
  const rimMat = new T.MeshStandardMaterial({ color: 0xfffdf2, roughness: 0.85, flatShading: true });
  for (const p of POOLS) {
    const pool = new T.Group();
    const rim = new T.Mesh(new T.CircleGeometry(1.09, 44), rimMat);
    rim.rotation.x = -Math.PI / 2; rim.position.y = 0.1; rim.receiveShadow = true;
    const water = new T.Mesh(new T.CircleGeometry(1, 44), brineMat);
    water.rotation.x = -Math.PI / 2; water.position.y = 0.22; water.receiveShadow = true;
    const deep = new T.Mesh(new T.CircleGeometry(0.58, 36), deepMat);
    deep.rotation.x = -Math.PI / 2; deep.position.y = 0.3;
    pool.add(rim, water, deep);
    // Crystal shards glittering around the shoreline.
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + p.x;
      const shard = new T.Mesh(new T.ConeGeometry(0.55, 1.6 + (i % 3) * 0.5, 5), rimMat);
      shard.position.set(Math.cos(a) * 1.04, 0.5, Math.sin(a) * 1.04);
      shard.rotation.z = Math.cos(a) * 0.35;
      shard.castShadow = true;
      pool.add(shard);
    }
    pool.scale.set(p.rx, 1, p.rz);
    pool.position.set(p.x, 0, p.z);
    pool.rotation.y = p.rot;
    group.add(pool);
  }

  // Layered mesas: stacked strata cylinders with a pale caprock.
  const strata = [0xbc5a30, 0xc4653a, 0xb2542c, 0xcb7345, 0xba5c33];
  for (const m of MESAS) {
    const mesa = new T.Group();
    const layers = 5;
    for (let i = 0; i < layers; i++) {
      const t0 = i / layers, t1 = (i + 1) / layers;
      const geo = new T.CylinderGeometry(
        m.r * (1 - t1 * 0.34), m.r * (1 - t0 * 0.34), m.h / layers, 26, 1);
      const mat = new T.MeshStandardMaterial({ color: strata[i % strata.length], roughness: 0.96, flatShading: true });
      const seg = new T.Mesh(geo, mat);
      seg.position.set(Math.sin(m.x + i * 2.7) * 3.2, (t0 + t1) / 2 * m.h, Math.cos(m.z + i * 1.9) * 3.2);
      seg.rotation.y = m.x * 0.01 + i * 0.14;
      seg.castShadow = true; seg.receiveShadow = true;
      mesa.add(seg);
    }
    const cap = new T.Mesh(
      new T.CylinderGeometry(m.r * 0.68, m.r * 0.7, 3.2, 26),
      new T.MeshStandardMaterial({ color: 0xe8d9b8, roughness: 1, flatShading: true }));
    cap.position.y = m.h + 1.4;
    cap.castShadow = true;
    mesa.add(cap);
    mesa.scale.set(1, 1, m.s);
    mesa.position.set(m.x, 0, m.z);
    group.add(mesa);
  }
  return group;
}

export function surfaceAt(x, z) {
  // 'salt' is fast and boosts well; brine shallows drag the skiff down.
  for (const p of POOLS) {
    const dx = x - p.x, dz = z - p.z;
    const c = Math.cos(-p.rot), s = Math.sin(-p.rot);
    const lx = (dx * c - dz * s) / p.rx, lz = (dx * s + dz * c) / p.rz;
    if (lx * lx + lz * lz < 1) return 'brine';
  }
  return 'salt';
}
