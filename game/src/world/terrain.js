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

// Deterministic hash noise so every mesa keeps its own cliff silhouette.
function hashNoise(a, b, c) {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

function buildMesa(m, mesaMat, footMat) {
  const mesa = new T.Group();
  const SEG = 24;
  // Ring profile: talus skirt, cliff wall, uneven ledges, caprock rim.
  const rings = [
    { t: 0.0, r: 1.24 }, { t: 0.07, r: 1.1 }, { t: 0.2, r: 1.0 },
    { t: 0.38, r: 0.93 }, { t: 0.52, r: 0.88 }, { t: 0.68, r: 0.79 },
    { t: 0.82, r: 0.73 }, { t: 0.93, r: 0.66 }, { t: 1.0, r: 0.62 },
  ];
  const lean = (hashNoise(m.x, m.z, 1) - 0.5) * 0.16; // summit drift
  const pt = (ring, i) => {
    const a = (i / SEG) * Math.PI * 2;
    const n = hashNoise(m.x + i * 3.1, ring.t * 40, m.z);
    const n2 = hashNoise(i * 7.3, m.z, ring.t * 90);
    // Stronger horizontal noise low on the cliff, calmer at the rim.
    const wobble = 1 + (n - 0.5) * 0.3 * (1 - ring.t * 0.55)
      + Math.sin(a * 3 + m.x) * 0.05;
    const r = m.r * ring.r * wobble;
    const y = ring.t === 0 ? -1.5
      : m.h * ring.t + (n2 - 0.5) * m.h * 0.055 * (ring.t < 1 ? 1 : 0.25);
    return new T.Vector3(
      Math.cos(a) * r + lean * m.r * ring.t, y, Math.sin(a) * r * m.s);
  };
  const low = new T.Color(0x8a3d1e), mid = new T.Color(0xc25e33),
    high = new T.Color(0xe6b07a), cap = new T.Color(0xefdcb4);
  const faceCol = (t, i, ringIdx) => {
    const c = t < 0.55
      ? low.clone().lerp(mid, t / 0.55)
      : mid.clone().lerp(high, (t - 0.55) / 0.45);
    if (ringIdx >= rings.length - 2) c.lerp(cap, 0.55);
    const v = 0.9 + hashNoise(i * 13.7, ringIdx * 5.1, m.x) * 0.2;
    return [c.r * v, c.g * v, c.b * v];
  };
  const pos = [], col = [];
  const tri = (a, b, c, rgb) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    for (let k = 0; k < 3; k++) col.push(...rgb);
  };
  for (let rI = 0; rI < rings.length - 1; rI++) {
    for (let i = 0; i < SEG; i++) {
      const j = (i + 1) % SEG;
      const a = pt(rings[rI], i), b = pt(rings[rI], j);
      const c = pt(rings[rI + 1], j), d = pt(rings[rI + 1], i);
      const rgb = faceCol((rings[rI].t + rings[rI + 1].t) / 2, i, rI);
      tri(a, b, c, rgb); tri(a, c, d, rgb);
    }
  }
  // Irregular flat summit.
  const topRing = rings[rings.length - 1];
  const centre = new T.Vector3(lean * m.r, m.h + 1.2, 0);
  for (let i = 0; i < SEG; i++) {
    tri(pt(topRing, i), pt(topRing, (i + 1) % SEG), centre,
      faceCol(1, i, rings.length - 1));
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const cliff = new T.Mesh(geo, mesaMat);
  cliff.castShadow = true; cliff.receiveShadow = true;
  mesa.add(cliff);
  // Fallen boulders scattered only at the mesa foot.
  for (let i = 0; i < 9; i++) {
    const a = hashNoise(m.x, i * 3.7, 9) * Math.PI * 2;
    const rr = m.r * (1.08 + hashNoise(i, m.z, 4) * 0.22);
    const s = 1.6 + hashNoise(i * 5.3, m.x, 2) * 3.4;
    const b = new T.Mesh(new T.DodecahedronGeometry(s, 0), footMat);
    b.position.set(Math.cos(a) * rr, s * 0.42, Math.sin(a) * rr * m.s);
    b.scale.y = 0.62;
    b.rotation.set(a, a * 2.1, a * 0.7);
    b.castShadow = true; b.receiveShadow = true;
    mesa.add(b);
  }
  mesa.position.set(m.x, 0, m.z);
  mesa.rotation.y = hashNoise(m.z, m.x, 7) * Math.PI;
  return mesa;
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
    const saltRing = new T.Mesh(new T.RingGeometry(1.01, 1.17, 48),
      new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, emissive: 0x8a7a55, emissiveIntensity: 0.18, side: T.DoubleSide }));
    saltRing.rotation.x = -Math.PI / 2; saltRing.position.y = 0.16; saltRing.receiveShadow = true;
    pool.add(rim, saltRing, water, deep);
    // Low salt-crust bumps hugging the outer rim — never spikes in the water.
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + p.x;
      const bump = new T.Mesh(new T.DodecahedronGeometry(0.5, 0), rimMat);
      bump.scale.set(0.06, 0.75, 0.09);
      bump.position.set(Math.cos(a) * 1.1, 0.18, Math.sin(a) * 1.1);
      bump.rotation.y = a;
      bump.castShadow = true; bump.receiveShadow = true;
      pool.add(bump);
    }
    pool.scale.set(p.rx, 1, p.rz);
    pool.position.set(p.x, 0, p.z);
    pool.rotation.y = p.rot;
    group.add(pool);
  }

  // Faceted asymmetric mesas: one noise-displaced cliff mesh per butte with
  // uneven ledges, a rocky talus skirt and a warm terracotta height gradient
  // baked into vertex colours. No stacked-cylinder "layer cake".
  const mesaMat = new T.MeshStandardMaterial({
    vertexColors: true, roughness: 0.97, flatShading: true,
  });
  const footMat = new T.MeshStandardMaterial({ color: 0xa8542e, roughness: 1, flatShading: true });
  for (const m of MESAS) group.add(buildMesa(m, mesaMat, footMat));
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
