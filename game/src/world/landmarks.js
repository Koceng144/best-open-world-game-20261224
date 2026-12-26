// landmarks.js — the Helios Glass Spire and the six relay landmarks, each
// with its own silhouette: canyon arch, rusted freighter, brine platform,
// twin pillars, quarry terraces and signal mast. Every landmark carries a
// solar relay dish whose golden beam fires at the spire when aligned.

import { LANDMARKS, WORLD } from '../gameplay/worldState.js';
import { radialTexture } from './sky.js';

const T = window.THREE;

const MAT = {
  rock: new T.MeshStandardMaterial({ color: 0xc25e33, roughness: 0.95, flatShading: true }),
  rockDark: new T.MeshStandardMaterial({ color: 0x9c4622, roughness: 0.97, flatShading: true }),
  rockPale: new T.MeshStandardMaterial({ color: 0xe0a266, roughness: 0.95, flatShading: true }),
  concrete: new T.MeshStandardMaterial({ color: 0xcfc8b8, roughness: 0.92, flatShading: true }),
  steel: new T.MeshStandardMaterial({ color: 0x5b6b73, roughness: 0.45, metalness: 0.75 }),
  rust: new T.MeshStandardMaterial({ color: 0xb85c2c, emissive: 0x2a1206, roughness: 0.85, metalness: 0.3, flatShading: true }),
  dishWhite: new T.MeshStandardMaterial({ color: 0xf8f4e8, roughness: 0.35, metalness: 0.25, side: T.DoubleSide, emissive: 0x9a8a68, emissiveIntensity: 0.38 }),
  gold: new T.MeshStandardMaterial({ color: 0xf5b81e, roughness: 0.3, metalness: 0.7, emissive: 0x92580a, emissiveIntensity: 0.45 }),
  tealGlass: new T.MeshStandardMaterial({ color: 0x2fc4c8, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.9, emissive: 0x0e7c86, emissiveIntensity: 0.95 }),
};

function box(w, h, d, mat, x = 0, y = 0, z = 0, ry = 0) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 14) {
  const m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// ---- The Helios Glass Spire -------------------------------------------------
export function buildSpire() {
  const g = new T.Group();
  const { x, z, height } = WORLD.spire;

  // Stepped survey plaza with a gold compass ring.
  g.add(cyl(30, 34, 2.2, MAT.concrete, 0, 1.1, 0, 36));
  g.add(cyl(21, 24, 2.2, MAT.concrete, 0, 3.2, 0, 36));
  const ring = new T.Mesh(new T.TorusGeometry(16.5, 0.55, 10, 48), MAT.gold);
  ring.rotation.x = Math.PI / 2; ring.position.y = 4.5;
  g.add(ring);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(box(1.4, 7, 1.4, MAT.gold, Math.cos(a) * 16.5, 7.5, Math.sin(a) * 16.5));
    const orb = new T.Mesh(new T.SphereGeometry(1.5, 16, 12), MAT.tealGlass);
    orb.position.set(Math.cos(a) * 16.5, 12.2, Math.sin(a) * 16.5);
    g.add(orb);
  }

  // Tapered glass prism with a molten gold core and climbing rings.
  const prism = new T.Mesh(new T.CylinderGeometry(2.2, 10.5, height, 6, 1), MAT.tealGlass);
  prism.position.y = height / 2 + 4;
  prism.castShadow = true;
  g.add(prism);
  const core = new T.Mesh(
    new T.CylinderGeometry(1.25, 4.1, height * 0.94, 6),
    new T.MeshBasicMaterial({ color: 0xffc93c }));
  core.position.y = height / 2 + 4;
  g.add(core);
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const r = 10.5 + (2.2 - 10.5) * t + 0.9;
    const hoop = new T.Mesh(new T.TorusGeometry(r, 0.58, 8, 6), MAT.gold);
    hoop.rotation.x = Math.PI / 2;
    hoop.rotation.z = Math.PI / 6;
    hoop.position.y = 10 + t * (height - 14);
    g.add(hoop);
  }
  // Crown crystal and finale pillar (hidden until all six relays fire).
  const crown = new T.Mesh(new T.OctahedronGeometry(5.2, 0),
    new T.MeshBasicMaterial({ color: 0xffe27a }));
  crown.position.y = height + 10;
  g.add(crown);
  const pillar = new T.Mesh(
    new T.CylinderGeometry(3.4, 5.2, 620, 20, 1, true),
    new T.MeshBasicMaterial({
      color: 0xffd34d, transparent: true, opacity: 0.0,
      blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide,
    }));
  pillar.position.y = height + 300;
  g.add(pillar);
  const glow = new T.Sprite(new T.SpriteMaterial({
    map: radialTexture('rgba(255,220,120,0.95)', 'rgba(255,220,120,0)'),
    transparent: true, depthWrite: false,
  }));
  glow.scale.set(110, 110, 1);
  glow.position.y = height + 10;
  g.add(glow);
  const crownRing = new T.Mesh(new T.TorusGeometry(8.6, 0.65, 10, 40), MAT.gold);
  crownRing.rotation.x = Math.PI / 2.35;
  crownRing.position.y = height + 10;
  g.add(crownRing);
  const crownRing2 = new T.Mesh(new T.TorusGeometry(11.5, 0.4, 8, 40),
    new T.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.75,
      blending: T.AdditiveBlending, depthWrite: false }));
  crownRing2.rotation.x = Math.PI / 2;
  crownRing2.position.y = height + 2;
  g.add(crownRing2);

  g.position.set(x, 0, z);
  return { group: g, crown, pillar, glow, tip: new T.Vector3(x, height + 10, z) };
}

// ---- Relay dish + beam ------------------------------------------------------
function buildRelay(lm, spireTip) {
  const g = new T.Group();
  g.add(cyl(5.2, 6.4, 1.6, MAT.concrete, 0, 0.8, 0, 24));
  g.add(cyl(1.1, 1.7, 7.5, MAT.steel, 0, 5.2, 0, 12));

  const dishPivot = new T.Group();
  dishPivot.rotation.order = 'YXZ'; // yaw-then-tilt, matches beam origin math
  dishPivot.position.y = 9.6;
  const dish = new T.Mesh(new T.SphereGeometry(7.6, 28, 12, 0, Math.PI * 2, 0, 0.86), MAT.dishWhite);
  dish.rotation.x = Math.PI;           // bowl opens upward-forward
  dish.position.y = 2.4;
  dish.castShadow = true;
  dishPivot.add(dish);
  const rim = new T.Mesh(new T.TorusGeometry(5.85, 0.32, 8, 36), MAT.gold);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 2.4 - Math.cos(0.86) * 7.6 + 7.6 - 7.6 + 2.55;
  dishPivot.add(rim);
  const feedArm = cyl(0.16, 0.16, 6.4, MAT.steel, 0, 3.4, 0, 6);
  dishPivot.add(feedArm);
  const feed = new T.Mesh(new T.SphereGeometry(0.85, 14, 10),
    new T.MeshBasicMaterial({ color: 0x8a8f94 }));
  feed.position.y = 6.2;
  dishPivot.add(feed);
  // Gold emitter ring centred exactly on the feed — the beam starts here.
  const emitter = new T.Mesh(new T.TorusGeometry(0.85, 0.14, 10, 28), MAT.gold);
  emitter.position.y = 6.2;
  emitter.rotation.x = -1.05;
  dishPivot.add(emitter);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + 0.5;
    const arm = cyl(0.13, 0.13, 6.6, MAT.steel, Math.cos(a) * 2.9, 4.6, Math.sin(a) * 2.9, 6);
    arm.rotation.z = Math.cos(a) * 1.02; arm.rotation.x = -Math.sin(a) * 1.02;
    dishPivot.add(arm);
  }
  g.add(dishPivot);

  // Alignment console the player stands at and presses F.
  const console_ = new T.Group();
  console_.add(box(2.2, 1.5, 1.1, MAT.steel, 0, 0.75, 0));
  const screen = new T.Mesh(new T.PlaneGeometry(1.7, 0.95),
    new T.MeshBasicMaterial({ color: 0x134e4a }));
  screen.position.set(0, 1.72, 0.18);
  screen.rotation.x = -0.5;
  console_.add(screen);
  console_.position.set(7.5, 0, 5.5);
  console_.rotation.y = -0.9;
  g.add(console_);

  // Golden beam to the spire: two additive layers (thin white-gold core
  // inside a transparent gold aura) whose base sits EXACTLY at the centre
  // of the emitter ring once the dish swings to its aligned pose.
  const alignYaw = Math.atan2(WORLD.spire.x - lm.x, WORLD.spire.z - lm.z);
  const feedLocal = new T.Vector3(0, 6.2, 0)
    .applyEuler(new T.Euler(-0.42, alignYaw, 0, 'YXZ'));
  const from = new T.Vector3(lm.x + feedLocal.x, 9.6 + feedLocal.y, lm.z + feedLocal.z);
  const dir = spireTip.clone().sub(from);
  const len = dir.length();
  const beamQuat = new T.Quaternion()
    .setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize());
  const beamMid = from.clone().addScaledVector(dir, 0.5);
  const beam = new T.Mesh(
    new T.CylinderGeometry(0.95, 1.8, len, 14, 1, true),
    new T.MeshBasicMaterial({
      color: 0xf59e0b, transparent: true, opacity: 0.30, depthWrite: false, side: T.DoubleSide,
    }));
  beam.position.copy(beamMid);
  beam.quaternion.copy(beamQuat);
  beam.visible = false;
  const beamCore = new T.Mesh(
    new T.CylinderGeometry(0.17, 0.34, len, 10, 1, true),
    new T.MeshBasicMaterial({
      color: 0xffe9a8, transparent: true, opacity: 0.92, depthWrite: false, side: T.DoubleSide,
    }));
  beamCore.position.copy(beamMid);
  beamCore.quaternion.copy(beamQuat);
  beamCore.visible = false;
  // Flare sprite pinned to the emitter centre.
  const beamGlow = new T.Sprite(new T.SpriteMaterial({
    map: radialTexture('rgba(255,224,130,0.98)', 'rgba(255,180,40,0)'),
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  }));
  beamGlow.scale.set(7.2, 7.2, 1);
  beamGlow.position.copy(from);
  beamGlow.visible = false;

  // Idle beacon so an unaligned relay still pulls the eye across the pan.
  const beacon = new T.Mesh(
    new T.CylinderGeometry(0.5, 1.1, 64, 10, 1, true),
    new T.MeshBasicMaterial({
      color: 0x2dd4bf, transparent: true, opacity: 0.3,
      blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide,
    }));
  beacon.position.set(lm.x, 40, lm.z);

  g.position.set(lm.x, 0, lm.z);
  return { group: g, dishPivot, feed, screen, beam, beamCore, beamGlow, beacon, consolePos: new T.Vector3(lm.x + 7.5, 0, lm.z + 5.5) };
}

// ---- Landmark silhouettes ---------------------------------------------------
function archLandmark() {
  const g = new T.Group();
  const legL = cyl(7, 11, 44, MAT.rock, -17, 20, 0, 9); legL.rotation.z = 0.13;
  const legR = cyl(7, 11, 44, MAT.rockDark, 17, 20, 0, 9); legR.rotation.z = -0.13;
  const span = new T.Mesh(new T.TorusGeometry(19, 6.4, 10, 22, Math.PI), MAT.rock);
  span.position.y = 40; span.castShadow = true; span.receiveShadow = true;
  const band = new T.Mesh(new T.TorusGeometry(19, 6.7, 8, 22, Math.PI * 0.5), MAT.rockPale);
  band.position.y = 40; band.rotation.z = Math.PI * 0.25;
  g.add(legL, legR, span, band);
  for (let i = 0; i < 7; i++) {
    const b = new T.Mesh(new T.DodecahedronGeometry(2 + (i % 3), 0), MAT.rockDark);
    b.position.set(-26 + i * 8.5, 1.4, 14 + (i % 2) * 7);
    b.castShadow = true;
    g.add(b);
  }
  g.rotation.y = 0.7;
  return g;
}

function wreckLandmark() {
  const g = new T.Group();
  const hull = box(74, 13, 17, MAT.rust, 0, 6.5, 0);
  hull.rotation.z = 0.045;
  // Tapered, slightly lifted bow so the wreck reads as a ship from afar.
  const bow = new T.Mesh(new T.CylinderGeometry(0.4, 8.4, 30, 4), MAT.rust);
  bow.rotation.z = Math.PI / 2 - 0.1; bow.rotation.y = Math.PI / 4;
  bow.scale.set(1, 1, 1.85);
  bow.position.set(50, 7.6, 0);
  bow.castShadow = true; bow.receiveShadow = true;
  const stern = box(14, 20, 16, MAT.rust, -40, 10, 0);
  g.add(hull, bow, stern);
  // Hull ribs + waterline stripe along both flanks.
  const ribMat = new T.MeshStandardMaterial({ color: 0x6e3319, roughness: 0.9, metalness: 0.3, flatShading: true });
  for (let i = 0; i < 11; i++) {
    for (const side of [-1, 1]) {
      g.add(box(1.1, 12.4, 0.7, ribMat, -33 + i * 6.6, 6.5, side * 8.65));
    }
  }
  for (const side of [-1, 1]) {
    g.add(box(73, 1.5, 0.5, ribMat, 0, 2.1, side * 8.7));
    g.add(box(73, 0.8, 0.5, MAT.gold, 0, 12.6, side * 8.7));
    g.add(box(73, 2.4, 0.55, new T.MeshStandardMaterial({ color: 0xe8d9a8, roughness: 0.85, flatShading: true }), 0, 9.6, side * 8.72));
  }
  // Bridge tower: window bands on three faces + funnel.
  const winMat = new T.MeshStandardMaterial({
    color: 0x164e63, roughness: 0.15, metalness: 0.5,
    emissive: 0x0e7490, emissiveIntensity: 0.55,
  });
  g.add(box(1.2, 3.2, 13.5, winMat, -32.6, 16.4, 0));
  for (const side of [-1, 1]) {
    g.add(box(12.5, 3.2, 1.2, winMat, -40, 16.4, side * 8.1));
    for (let i = 0; i < 4; i++) {
      g.add(box(2.1, 2.1, 0.6, winMat, -45 + i * 3.4, 10.5, side * 8.15));
    }
  }
  g.add(box(15.5, 1.1, 17.5, ribMat, -40, 20.4, 0));
  const funnel = cyl(2.6, 3.1, 9, ribMat, -44, 24.5, 0, 14);
  g.add(funnel);
  g.add(cyl(2.75, 2.75, 1.6, MAT.gold, -44, 28.2, 0, 14));
  const containerCols = [0xb45309, 0x0f766e, 0x9a3412, 0x365314, 0x7c2d12, 0x155e75];
  containerCols.forEach((col, i) => {
    const mat = new T.MeshStandardMaterial({ color: col, roughness: 0.8, metalness: 0.25, flatShading: true });
    const c = box(13, 6, 7, mat, -24 + (i % 3) * 15, 16 + Math.floor(i / 3) * 6.4, (i % 2) * 7 - 3.5, (i % 3 - 1) * 0.06);
    g.add(c);
  });
  const fallen = box(13, 6, 7, new T.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.85, flatShading: true }), 16, 3, 18, 0.8);
  fallen.rotation.z = 0.16;
  g.add(fallen);
  // Crane and mast.
  g.add(cyl(0.7, 0.9, 34, MAT.steel, -6, 24, 0, 8));
  const jib = box(30, 1.1, 1.1, MAT.steel, 6, 40, 0); jib.rotation.z = 0.22;
  g.add(jib);
  g.add(cyl(0.4, 0.6, 26, MAT.rust, -40, 30, 0, 8));
  g.rotation.y = -0.55;
  g.position.y = -1;
  return g;
}

function brineLandmark() {
  const g = new T.Group();
  // Stilted survey platform over a great turquoise pool.
  const deck = cyl(17, 17, 1.4, MAT.concrete, 0, 4.6, 0, 28);
  g.add(deck);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.add(cyl(0.55, 0.7, 5.4, MAT.steel, Math.cos(a) * 14.5, 2.2, Math.sin(a) * 14.5, 8));
  }
  const hut = box(9, 5.5, 7, MAT.dishWhite, -7, 8, -4, 0.3);
  const roof = box(10.4, 0.7, 8.4, MAT.gold, -7, 11.1, -4, 0.3);
  g.add(hut, roof);
  for (let i = 0; i < 5; i++) {
    const tank = cyl(1.7, 1.7, 4.6, i % 2 ? MAT.tealGlass : MAT.steel, 8 + (i % 3) * 4, 7.6, -8 + Math.floor(i / 3) * 5, 14);
    g.add(tank);
  }
  return g;
}

function pillarsLandmark() {
  const g = new T.Group();
  const p1 = cyl(6.5, 10, 58, MAT.rock, -13, 27, 0, 10); p1.rotation.z = 0.05;
  const p2 = cyl(5.4, 8.6, 46, MAT.rockDark, 13, 21, 3, 10); p2.rotation.z = -0.07;
  g.add(p1, p2);
  for (const [x, y, r] of [[-13, 57, 8.6], [13, 45, 7.2]]) {
    const cap = cyl(r, r * 1.06, 3.4, MAT.rockPale, x, y, x < 0 ? 0 : 3, 10);
    g.add(cap);
  }
  for (let i = 0; i < 6; i++) {
    const b = new T.Mesh(new T.DodecahedronGeometry(1.8 + (i % 3) * 0.9, 0), MAT.rockPale);
    b.position.set(-20 + i * 8, 1.2, 13 - (i % 2) * 5);
    b.castShadow = true;
    g.add(b);
  }
  return g;
}

function quarryLandmark() {
  const g = new T.Group();
  const cols = [0xd98a52, 0xc96a3b, 0xb4532a, 0xe0a266];
  for (let i = 0; i < 4; i++) {
    const step = box(64 - i * 13, 6.5, 40 - i * 7,
      new T.MeshStandardMaterial({ color: cols[i], roughness: 0.97, flatShading: true }),
      -i * 5, 3.2 + i * 6.4, -i * 3, 0.16);
    g.add(step);
  }
  // Cut salt blocks waiting on the terrace floor.
  for (let i = 0; i < 8; i++) {
    g.add(box(4.6, 3, 3.2, MAT.dishWhite, -22 + (i % 4) * 7.5, 1.5 + Math.floor(i / 4) * 3.1, 22, (i % 3) * 0.2));
  }
  const cranePost = cyl(0.6, 0.8, 26, MAT.steel, 18, 13, 8, 8);
  const craneArm = box(24, 1, 1, MAT.steel, 8, 25.4, 8);
  g.add(cranePost, craneArm);
  g.rotation.y = 0.5;
  return g;
}

function mastLandmark() {
  const g = new T.Group();
  const H = 74;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = cyl(0.4, 0.55, H, MAT.steel, Math.cos(a) * 4.6, H / 2, Math.sin(a) * 4.6, 6);
    leg.rotation.z = Math.cos(a) * 0.062;
    leg.rotation.x = -Math.sin(a) * 0.062;
    g.add(leg);
  }
  for (let i = 1; i <= 6; i++) {
    const y = (i / 7) * H, r = 6.4 - i * 0.62;
    const frame = new T.Mesh(new T.TorusGeometry(r, 0.28, 6, 4), MAT.rust);
    frame.rotation.x = Math.PI / 2;
    frame.rotation.z = Math.PI / 4;
    frame.position.y = y;
    g.add(frame);
  }
  g.add(box(7, 4.5, 7, MAT.concrete, 0, 2.2, 0));
  const lamp = new T.Mesh(new T.SphereGeometry(2.1, 16, 12), new T.MeshBasicMaterial({ color: 0xff5a3c }));
  lamp.position.y = H + 3;
  g.add(lamp);
  const sideDish = new T.Mesh(new T.SphereGeometry(5.4, 20, 10, 0, Math.PI * 2, 0, 0.8), MAT.dishWhite);
  sideDish.position.set(6.5, 48, 0);
  sideDish.rotation.z = -1.15;
  sideDish.castShadow = true;
  g.add(sideDish);
  return g;
}

const BUILDERS = {
  arch: archLandmark, wreck: wreckLandmark, brine: brineLandmark,
  pillars: pillarsLandmark, quarry: quarryLandmark, mast: mastLandmark,
};

export function buildLandmarks(spireTip) {
  const group = new T.Group();
  const relays = [];
  LANDMARKS.forEach((lm) => {
    const sil = BUILDERS[lm.kind]();
    // Offset the silhouette so the dish and console stay reachable.
    const away = Math.atan2(lm.x - WORLD.spire.x, lm.z - WORLD.spire.z);
    sil.position.set(lm.x + Math.sin(away) * 30, 0, lm.z + Math.cos(away) * 30);
    sil.rotation.y += away;
    group.add(sil);
    const relay = buildRelay(lm, spireTip);
    group.add(relay.group, relay.beam, relay.beamCore, relay.beamGlow, relay.beacon);
    relays.push(relay);
  });
  return { group, relays };
}
