// terrain.js — the hexagonal salt pan as a real heightfield: gentle salt
// hills with terraced outer shelves, true depressions under the turquoise
// brine pools (animated shader water, stepped crystal rims), flattened
// pads at the spire / outpost / relays, faceted red mesas and the outer
// sand apron. heightAt(x,z) is the single ground-truth every builder and
// (eventually) the player controller can sample.

import { DISTRICTS, LANDMARKS, MESAS, POOLS, WORLD } from '../gameplay/worldState.js';

const T = window.THREE;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smoothstep = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

// Normalised elliptical distance to a pool (1 = shoreline ellipse).
// Same rotation convention as surfaceAt, so water, rim, depression and
// gameplay surface all line up exactly.
function poolQ(p, x, z) {
  const dx = x - p.x, dz = z - p.z;
  const c = Math.cos(p.rot), s = Math.sin(p.rot);
  const lx = (dx * c + dz * s) / p.rx;
  const lz = (-dx * s + dz * c) / p.rz;
  return Math.hypot(lx, lz);
}

// Pads kept dead flat so structures, the explorer and the skiff sit true.
const FLATTEN = [
  { x: WORLD.spire.x, z: WORLD.spire.z, r: 75 },
  { x: DISTRICTS.outpost.x, z: DISTRICTS.outpost.z, r: 70 },
  { x: WORLD.spawn.x, z: WORLD.spawn.z, r: 46 },
  ...LANDMARKS.map((lm) => ({ x: lm.x, z: lm.z, r: 55 })),
];

export function heightAt(x, z) {
  // Gentle low-frequency salt hills, amp ~1.6 m.
  let h = 1.6 * (
    0.55 * Math.sin(x * 0.011 + 1.7) * Math.cos(z * 0.009 - 0.6)
    + 0.3 * Math.sin((x + z) * 0.017 + 0.4)
    + 0.15 * Math.sin(x * 0.045) * Math.sin(z * 0.04)
  );
  // Terraced shelves on the outer pan: quantise height in 0.55 m steps,
  // blended in with distance from the spire.
  const dSpire = Math.hypot(x - WORLD.spire.x, z - WORLD.spire.z);
  const terrace = smoothstep(280, 430, dSpire) * 0.78;
  if (terrace > 0) h = lerp(h, Math.round(h / 0.55) * 0.55, terrace);

  // Brine basins: calm the hills near a pool, then carve a smooth
  // depression 2.4 m deep inside the shoreline ellipse.
  let depression = 0;
  let nearestQ = Infinity;
  for (const p of POOLS) {
    const q = poolQ(p, x, z);
    if (q < nearestQ) nearestQ = q;
    if (q < 1.3) depression = Math.max(depression, smoothstep(1.25, 0.55, q));
  }
  h *= 1 - 0.85 * smoothstep(1.9, 1.15, nearestQ);
  h -= 2.4 * depression;

  // Flatten pads (spire plaza, outpost, spawn, each relay).
  let mask = 1;
  for (const f of FLATTEN) {
    const d = Math.hypot(x - f.x, z - f.z);
    if (d < f.r) mask = Math.min(mask, smoothstep(f.r * 0.55, f.r, d));
  }
  h *= mask;

  // Settle to apron level at the heightfield edge so the pan meets the
  // sand ring without a cliff or a poke-through.
  const dOrigin = Math.hypot(x, z);
  h = lerp(h, -0.25, smoothstep(470, 545, dOrigin));
  return h;
}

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
  tex.colorSpace = T.SRGBColorSpace;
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
  // Warmer golden-hour strata.
  const low = new T.Color(0x96431f), mid = new T.Color(0xd06a36),
    high = new T.Color(0xf0bc82), cap = new T.Color(0xf6e3ba);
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

// Animated brine shader: turquoise depth gradient, fake ripple normals as
// moving interference bands, warm sun-glint stripes, soft shoreline fade.
function brineMaterial() {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: [
      'varying vec2 vUv;',
      'void main(){ vUv = uv;',
      ' gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    ].join('\n'),
    fragmentShader: [
      'varying vec2 vUv; uniform float uTime;',
      'void main(){',
      ' vec2 c = vUv - 0.5;',
      ' float r = length(c) * 2.0;',
      ' float ripple = sin(vUv.x * 90.0 + uTime * 1.7 + sin(vUv.y * 70.0 - uTime * 1.3) * 2.2)',
      '              * sin(vUv.y * 80.0 - uTime * 1.1 + sin(vUv.x * 60.0 + uTime) * 1.8);',
      ' vec3 deep = vec3(0.02, 0.42, 0.48);',
      ' vec3 shallow = vec3(0.10, 0.85, 0.78);',
      ' vec3 col = mix(deep, shallow, smoothstep(0.15, 1.0, r) * 0.75 + ripple * 0.12);',
      // Sun glint: sharp warm stripes raking across the surface.
      ' float glint = pow(0.5 + 0.5 * sin((vUv.x * 1.4 + vUv.y) * 160.0',
      '               + uTime * 2.3 + ripple * 6.0), 10.0);',
      ' col += vec3(1.0, 0.72, 0.42) * glint * 0.4;',
      ' float alpha = 0.86 * smoothstep(1.0, 0.9, r);',
      ' gl_FragColor = vec4(col, alpha); }',
    ].join('\n'),
  });
}

export function buildTerrain() {
  const group = new T.Group();

  // Heightfield pan: 1100 m plane, ~7.3 m vertex spacing, displaced by
  // heightAt and tinted per-vertex (warm lows, white highs, damp teal
  // shoreline ring, dark teal basin floor) under the hex salt texture.
  const SIZE = 1100, SEG = 150;
  const geo = new T.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const posAttr = geo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const warmLow = new T.Color(0.94, 0.83, 0.65);
  const whiteHigh = new T.Color(1.0, 0.99, 0.95);
  const damp = new T.Color(0.42, 0.74, 0.68);
  const basinFloor = new T.Color(0.3, 0.62, 0.6);
  const tmp = new T.Color();
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i), z = posAttr.getZ(i);
    const h = heightAt(x, z);
    posAttr.setY(i, h);
    tmp.copy(warmLow).lerp(whiteHigh, clamp01((h + 0.6) / 2.0));
    let nearestQ = Infinity;
    for (const p of POOLS) nearestQ = Math.min(nearestQ, poolQ(p, x, z));
    if (nearestQ < 1.6) {
      // Damp teal ring hugging the shoreline, dark floor under the water.
      const ring = Math.exp(-Math.pow((nearestQ - 1.1) / 0.17, 2));
      tmp.lerp(damp, ring * 0.65);
      tmp.lerp(basinFloor, smoothstep(0.98, 0.55, nearestQ) * 0.8);
    }
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const pan = new T.Mesh(geo, new T.MeshStandardMaterial({
    map: saltTexture(), vertexColors: true, roughness: 0.62, metalness: 0.04,
  }));
  pan.receiveShadow = true;
  group.add(pan);

  // Warm sand apron beyond the heightfield, running to the ridge feet.
  const apron = new T.Mesh(
    new T.RingGeometry(520, 1500, 72),
    new T.MeshStandardMaterial({ color: 0xe8c48f, roughness: 1 }),
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.32;
  apron.receiveShadow = true;
  group.add(apron);

  // Brine pools: shader water sunk in the depression, three stepped white
  // crystal terrace rings descending to the shoreline, crystal bumps on
  // the rim only — never spikes in the water.
  const rimMats = [0xfffdf2, 0xfdf6e0, 0xf7ecd2].map((c) => new T.MeshStandardMaterial({
    color: c, roughness: 0.85, flatShading: true,
    emissive: 0x8a7a55, emissiveIntensity: 0.12,
  }));
  const waters = [];
  let seed = 999;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const p of POOLS) {
    const pool = new T.Group();
    pool.position.set(p.x, 0, p.z);
    pool.rotation.y = -p.rot; // matches poolQ / surfaceAt convention
    // Stepped terraces: nested elliptical discs, tops descending inward.
    const steps = [
      { inner: 1.12, outer: 1.26, top: 0.34 },
      { inner: 1.02, outer: 1.13, top: 0.08 },
      { inner: 0.94, outer: 1.03, top: -0.22 },
    ];
    steps.forEach((st, i) => {
      const ring = new T.Mesh(new T.RingGeometry(st.inner, st.outer, 56), rimMats[i]);
      ring.rotation.x = -Math.PI / 2;
      ring.scale.set(p.rx, p.rz, 1);
      ring.position.y = st.top;
      ring.receiveShadow = true;
      pool.add(ring);
      const wall = new T.Mesh(
        new T.CylinderGeometry(st.outer, st.outer, 0.55, 56, 1, true), rimMats[i]);
      wall.scale.set(p.rx, 1, p.rz);
      wall.position.y = st.top - 0.27;
      pool.add(wall);
    });
    // Water just below the innermost rim step.
    const mat = brineMaterial();
    waters.push(mat);
    const water = new T.Mesh(new T.CircleGeometry(1, 56), mat);
    water.rotation.x = -Math.PI / 2;
    water.scale.set(p.rx * 0.97, p.rz * 0.97, 1);
    water.position.y = -0.55;
    water.renderOrder = 2;
    // Self-animating even before main.js wires the uniform each frame.
    water.onBeforeRender = () => { mat.uniforms.uTime.value = performance.now() / 1000; };
    pool.add(water);
    // Crystal bumps clustered on the two outer rim steps.
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + rnd() * 0.2;
      const outer = i % 2 === 0;
      const q = outer ? 1.17 : 1.06;
      const s = 0.45 + rnd() * 0.75;
      const bump = new T.Mesh(new T.DodecahedronGeometry(s, 0), rimMats[outer ? 0 : 1]);
      bump.scale.y = 0.72;
      bump.position.set(
        Math.cos(a) * p.rx * q,
        (outer ? 0.34 : 0.08) + s * 0.3,
        Math.sin(a) * p.rz * q,
      );
      bump.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      bump.castShadow = true; bump.receiveShadow = true;
      pool.add(bump);
    }
    group.add(pool);
  }
  group.userData.waters = waters;

  // Faceted asymmetric mesas: one noise-displaced cliff mesh per butte with
  // uneven ledges, a rocky talus skirt and a warm terracotta height gradient
  // baked into vertex colours. No stacked-cylinder "layer cake".
  const mesaMat = new T.MeshStandardMaterial({
    vertexColors: true, roughness: 0.97, flatShading: true,
  });
  const footMat = new T.MeshStandardMaterial({ color: 0xb05a30, roughness: 1, flatShading: true });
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
