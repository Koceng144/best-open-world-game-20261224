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
  // Faceted spire glass: mostly-opaque reflective teal so the gold core
  // glows through the facets without the tower reading as a ghost.
  spireGlass: new T.MeshStandardMaterial({ color: 0x37c8cc, roughness: 0.06, metalness: 0.35, transparent: true, opacity: 0.82, emissive: 0x0e7c86, emissiveIntensity: 0.85, flatShading: true }),
  brass: new T.MeshStandardMaterial({ color: 0xc9973f, roughness: 0.32, metalness: 0.85, emissive: 0x5c3a08, emissiveIntensity: 0.35 }),
  steelDark: new T.MeshStandardMaterial({ color: 0x3d4a52, roughness: 0.42, metalness: 0.8 }),
  flame: new T.MeshStandardMaterial({ color: 0xffb52e, roughness: 0.4, emissive: 0xff8a00, emissiveIntensity: 2.4, flatShading: true }),
  flameCore: new T.MeshBasicMaterial({ color: 0xffe9a8 }),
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

// Connected rod between two EXACT endpoints (Vector3 or [x,y,z]): a cylinder
// whose length, midpoint and quaternion all derive from a->b, so both ends
// land precisely on the parts they join — nothing floats.
function rodBetween(a, b, r, mat, seg = 8) {
  const va = Array.isArray(a) ? new T.Vector3(...a) : a;
  const vb = Array.isArray(b) ? new T.Vector3(...b) : b;
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const m = new T.Mesh(new T.CylinderGeometry(r, r, len, seg), mat);
  m.position.copy(va).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
// Same exact-endpoint construction, box section (buttresses, beams).
function boxBetween(a, b, w, d, mat) {
  const va = Array.isArray(a) ? new T.Vector3(...a) : a;
  const vb = Array.isArray(b) ? new T.Vector3(...b) : b;
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const m = new T.Mesh(new T.BoxGeometry(w, len, d), mat);
  m.position.copy(va).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// ---- The Helios Glass Spire -------------------------------------------------
export function buildSpire() {
  const g = new T.Group();
  const { x, z, height } = WORLD.spire;

  // Circular stepped plaza: three tiers rising to the prism foot.
  g.add(cyl(32, 36, 2, MAT.concrete, 0, 1, 0, 40));       // tier 1, top y=2
  g.add(cyl(24, 27.5, 2, MAT.concrete, 0, 3, 0, 40));     // tier 2, top y=4
  g.add(cyl(17, 20, 2, MAT.concrete, 0, 5, 0, 40));       // tier 3, top y=6
  // Gold compass ring inlaid on the top tier, with radial tick marks and
  // taller cardinal markers so the plaza reads as a survey instrument.
  const ring = new T.Mesh(new T.TorusGeometry(14.6, 0.42, 10, 56), MAT.gold);
  ring.rotation.x = Math.PI / 2; ring.position.y = 6.12;
  g.add(ring);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const cardinal = i % 6 === 0;
    const tick = box(2.1, cardinal ? 1.5 : 0.55, cardinal ? 0.85 : 0.45, MAT.gold,
      Math.cos(a) * 14.6, 6.2, Math.sin(a) * 14.6, -a);
    g.add(tick);
  }
  // Solar torches around tier 2: steel posts with brass bowls and emissive
  // gold flame cones (open flames, not lanterns).
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.cos(a) * 21.5, pz = Math.sin(a) * 21.5;
    g.add(cyl(0.85, 1.15, 0.7, MAT.steelDark, px, 4.35, pz, 10));       // foot on tier 2
    g.add(cyl(0.24, 0.34, 4.6, MAT.steel, px, 6.9, pz, 8));             // post
    const bowl = cyl(1.05, 0.42, 0.85, MAT.brass, px, 9.55, pz, 12);    // bowl
    g.add(bowl);
    const flame = new T.Mesh(new T.ConeGeometry(0.72, 2.5, 9), MAT.flame);
    flame.position.set(px, 11.15, pz);
    flame.rotation.y = a;
    g.add(flame);
    const flameCore = new T.Mesh(new T.ConeGeometry(0.36, 1.6, 8), MAT.flameCore);
    flameCore.position.set(px, 10.85, pz);
    g.add(flameCore);
  }

  // Faceted glass tower: hex prism in reflective glass over a molten gold
  // core, gold edge ribs running base-to-tip along the hex corners, and
  // outer glass fins/shards leaning in against the prism faces.
  const prism = new T.Mesh(new T.CylinderGeometry(2.2, 10.5, height, 6, 1), MAT.spireGlass);
  prism.position.y = height / 2 + 4;
  prism.castShadow = true;
  g.add(prism);
  const core = new T.Mesh(
    new T.CylinderGeometry(1.25, 4.1, height * 0.94, 6),
    new T.MeshBasicMaterial({ color: 0xffc93c }));
  core.position.y = height / 2 + 4;
  g.add(core);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    // Gold rib exactly along each hex edge, foot buried in tier 3.
    g.add(rodBetween(
      [Math.cos(a) * 10.2, 5, Math.sin(a) * 10.2],
      [Math.cos(a) * 2.05, height + 3.4, Math.sin(a) * 2.05], 0.34, MAT.gold, 6));
    // Outer glass fin: tapered shard leaning into the prism face, its foot
    // planted on tier 3 and its tip fused against the tower.
    const finH = i % 2 ? height * 0.58 : height * 0.8;
    const fin = new T.Mesh(new T.CylinderGeometry(0.12, 2.5, finH, 4), MAT.spireGlass);
    const lean = 0.1;
    const baseR = 13.2;
    fin.position.set(
      Math.cos(a) * (baseR - Math.sin(lean) * finH / 2),
      5.4 + Math.cos(lean) * finH / 2,
      Math.sin(a) * (baseR - Math.sin(lean) * finH / 2));
    fin.scale.set(1, 1, 0.32);
    fin.rotation.order = 'YXZ';
    fin.rotation.y = -a; // blade plane radial, lean tips it into the tower
    fin.rotation.z = lean;
    fin.castShadow = true;
    g.add(fin);
    // Brass shoe clamping each fin foot to the plaza.
    g.add(box(2.6, 1.1, 1.5, MAT.brass, Math.cos(a) * baseR, 6.2, Math.sin(a) * baseR, -a));
  }
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const r = 10.5 + (2.2 - 10.5) * t + 0.9;
    const hoop = new T.Mesh(new T.TorusGeometry(r, 0.58, 8, 6), MAT.gold);
    hoop.rotation.x = Math.PI / 2;
    hoop.rotation.z = Math.PI / 6;
    hoop.position.y = 10 + t * (height - 14);
    g.add(hoop);
  }

  // Four angled steel buttresses: exact-endpoint box beams from foot
  // plinths on tier 1 up to collars fused into the tower at mid-height,
  // with a diagonal brace rod on each.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a), sa = Math.sin(a);
    const foot = [ca * 29, 2.4, sa * 29];
    const shoulder = [ca * 6.1, 56, sa * 6.1]; // tower r~6.9 here: end buried in glass
    g.add(box(4.6, 2.2, 4.6, MAT.concrete, ca * 29, 2.6, sa * 29, -a)); // plinth on tier 1
    g.add(boxBetween(foot, shoulder, 2.3, 1.5, MAT.steel));
    g.add(rodBetween([ca * 29, 3.4, sa * 29], [ca * 12.5, 33, sa * 12.5], 0.42, MAT.steelDark));
    const collar = new T.Mesh(new T.TorusGeometry(7.3, 0.62, 8, 6), MAT.brass);
    collar.rotation.x = Math.PI / 2; collar.rotation.z = Math.PI / 6;
    collar.position.y = 56;
    if (i === 0) g.add(collar); // one shared collar ring at shoulder height
    g.add(box(2.9, 2.9, 2.9, MAT.brass, ca * 7.6, 53.5, sa * 7.6, -a)); // shoulder block
  }

  // Rotating crown: a gold prism ring carrying crystal shards around a
  // central crystal — main spins crown.rotation.y, and the off-axis shards
  // make that rotation read from the ground.
  const crown = new T.Group();
  crown.position.y = height + 10;
  const crystal = new T.Mesh(new T.OctahedronGeometry(5.2, 0),
    new T.MeshBasicMaterial({ color: 0xffe27a }));
  crown.add(crystal);
  const crownRing = new T.Mesh(new T.TorusGeometry(8.6, 0.65, 10, 40), MAT.gold);
  crownRing.rotation.x = Math.PI / 2.35;
  crown.add(crownRing);
  const crownRing2 = new T.Mesh(new T.TorusGeometry(11.5, 0.4, 8, 40),
    new T.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.75,
      blending: T.AdditiveBlending, depthWrite: false }));
  crownRing2.rotation.x = Math.PI / 2;
  crownRing2.position.y = -8;
  crown.add(crownRing2);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const shard = new T.Mesh(new T.OctahedronGeometry(1.7, 0),
      new T.MeshBasicMaterial({ color: i % 2 ? 0xffd34d : 0x9be8e8 }));
    shard.position.set(Math.cos(a) * 8.6, Math.sin(a) * 2.2, Math.sin(a) * 8.6);
    shard.scale.y = 1.9;
    crown.add(shard);
    crown.add(rodBetween([0, 0, 0], shard.position.clone(), 0.16, MAT.brass, 6));
  }
  g.add(crown);

  // Soft light pillar: always faintly present (0.10); main raises the
  // opacity toward 0.5 on the finale. Additive + transparent throughout.
  const pillar = new T.Mesh(
    new T.CylinderGeometry(3.4, 5.2, 620, 20, 1, true),
    new T.MeshBasicMaterial({
      color: 0xffd34d, transparent: true, opacity: 0.10,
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

  g.position.set(x, 0, z);
  return { group: g, crown, pillar, glow, tip: new T.Vector3(x, height + 10, z) };
}

// ---- Relay dish + beam ------------------------------------------------------
function buildRelay(lm, spireTip) {
  const g = new T.Group();
  g.add(cyl(5.2, 6.4, 1.6, MAT.concrete, 0, 0.8, 0, 24));
  // Pedestal mast rising through the bowl centre to the pivot point itself:
  // the dish's central spine lies on the pivot Y axis, so mast top, gimbal
  // ball and spine stay connected at every yaw/tilt.
  g.add(cyl(0.95, 1.75, 9.6, MAT.steel, 0, 4.8, 0, 12));
  g.add(cyl(2.3, 2.9, 1.1, MAT.steelDark, 0, 1.95, 0, 14)); // mast collar on the plinth
  const gimbal = new T.Mesh(new T.SphereGeometry(1.05, 14, 10), MAT.brass);
  gimbal.position.y = 9.6;
  gimbal.castShadow = true;
  g.add(gimbal);
  for (let i = 0; i < 4; i++) { // mast gussets fused plinth-to-mast
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    g.add(rodBetween([Math.cos(a) * 4.4, 1.5, Math.sin(a) * 4.4],
      [Math.cos(a) * 1.25, 5.4, Math.sin(a) * 1.25], 0.3, MAT.steelDark));
  }

  // Dish geometry (pivot-local, emitter centre EXACTLY at (0,6.2,0) so the
  // beam-origin math below stays true): sphere cap R=7.6, theta 0.86,
  // flipped to open upward, centre y=2.4. Hence rim circle radius
  // R*sin(0.86)=5.77 at y=2.4-R*cos(0.86)=-2.55, bowl pole at y=-5.2.
  const R = 7.6, TH = 0.86;
  const rimR = R * Math.sin(TH), rimY = 2.4 - R * Math.cos(TH), poleY = 2.4 - R;
  const emitterPos = new T.Vector3(0, 6.2, 0);
  const dishPivot = new T.Group();
  dishPivot.rotation.order = 'YXZ'; // yaw-then-tilt, matches beam origin math
  dishPivot.position.y = 9.6;
  const dish = new T.Mesh(new T.SphereGeometry(R, 28, 12, 0, Math.PI * 2, 0, TH), MAT.dishWhite);
  dish.rotation.x = Math.PI;           // bowl opens upward-forward
  dish.position.y = 2.4;
  dish.castShadow = true;
  dishPivot.add(dish);
  // Brass rim torus exactly on the bowl rim circle.
  const rim = new T.Mesh(new T.TorusGeometry(rimR, 0.3, 10, 44), MAT.brass);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = rimY;
  rim.castShadow = true;
  dishPivot.add(rim);
  // Central column: bowl back centre (pole) straight to the emitter centre.
  dishPivot.add(rodBetween([0, poleY - 0.9, 0], emitterPos, 0.17, MAT.steel, 8));
  // Rear hub behind the bowl + metal ribs hub -> rim back points (points
  // chosen on the sphere surface: r=5.6 => y=2.4-sqrt(R^2-5.6^2)=-2.74).
  const hubPos = new T.Vector3(0, poleY - 1.15, 0);
  const hub = new T.Mesh(new T.SphereGeometry(0.85, 14, 10), MAT.steelDark);
  hub.position.copy(hubPos);
  hub.castShadow = true;
  dishPivot.add(hub);
  const ribY = 2.4 - Math.sqrt(R * R - 5.6 * 5.6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.26;
    dishPivot.add(rodBetween(hubPos,
      [Math.cos(a) * 5.6, ribY, Math.sin(a) * 5.6], 0.15, MAT.steelDark));
  }
  // Tripod feed arms: exact rim points -> emitter centre.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    dishPivot.add(rodBetween(
      [Math.cos(a) * rimR, rimY, Math.sin(a) * rimR], emitterPos, 0.13, MAT.steel));
    const foot = new T.Mesh(new T.SphereGeometry(0.3, 10, 8), MAT.brass);
    foot.position.set(Math.cos(a) * rimR, rimY, Math.sin(a) * rimR);
    dishPivot.add(foot);
  }
  // Emitter sphere + brass ring at the focal point; main recolours feed.
  const feed = new T.Mesh(new T.SphereGeometry(0.85, 16, 12),
    new T.MeshBasicMaterial({ color: 0x8a8f94 }));
  feed.position.copy(emitterPos);
  dishPivot.add(feed);
  const emitter = new T.Mesh(new T.TorusGeometry(0.98, 0.15, 10, 30), MAT.brass);
  emitter.position.copy(emitterPos);
  emitter.rotation.x = Math.PI / 2;
  dishPivot.add(emitter);
  const emitterRing2 = new T.Mesh(new T.TorusGeometry(0.98, 0.09, 8, 30), MAT.gold);
  emitterRing2.position.copy(emitterPos);
  emitterRing2.rotation.y = Math.PI / 2;
  dishPivot.add(emitterRing2);
  g.add(dishPivot);

  // Alignment console, physically fused to the floor: plinth, body, sloped
  // screen panel on support struts, side pipes running to ground feet, and
  // a sagging cable from the console base to the dish plinth.
  const console_ = new T.Group();
  console_.add(box(2.8, 0.5, 1.8, MAT.concrete, 0, 0.25, 0));            // plinth
  console_.add(box(2.2, 1.15, 1.15, MAT.steel, 0, 1.07, 0));             // body on plinth
  console_.add(box(2.35, 0.22, 1.3, MAT.steelDark, 0, 1.72, 0));         // cap
  const screen = new T.Mesh(new T.PlaneGeometry(1.7, 0.95),
    new T.MeshBasicMaterial({ color: 0x134e4a }));
  screen.position.set(0, 2.06, 0.24);
  screen.rotation.x = -0.5;
  console_.add(screen);
  const panelBack = box(1.98, 1.22, 0.16, MAT.steelDark, 0, 2.02, 0.16);
  panelBack.rotation.x = -0.5;
  console_.add(panelBack);
  for (const side of [-1, 1]) {
    // Strut from body top to the panel back corner.
    console_.add(rodBetween([side * 0.85, 1.72, -0.4], [side * 0.85, 2.28, -0.06], 0.09, MAT.steel));
    // Side pipe: body flank down to a ground foot beside the plinth.
    console_.add(rodBetween([side * 1.1, 1.35, 0.25], [side * 1.55, 0.12, 0.55], 0.13, MAT.brass));
    console_.add(cyl(0.34, 0.42, 0.24, MAT.steelDark, side * 1.55, 0.12, 0.55, 10));
    const knob = new T.Mesh(new T.SphereGeometry(0.17, 10, 8), MAT.gold);
    knob.position.set(side * 0.72, 1.86, 0.52);
    console_.add(knob);
  }
  console_.position.set(7.5, 0, 5.5);
  console_.rotation.y = -0.9;
  g.add(console_);
  // Cable (in relay space): console base -> sag -> dish plinth top edge.
  const cableMat = new T.MeshStandardMaterial({ color: 0x27313a, roughness: 0.8 });
  const cablePts = [
    new T.Vector3(6.55, 0.55, 4.75), new T.Vector3(5.7, 0.16, 4.15),
    new T.Vector3(4.75, 0.14, 3.5), new T.Vector3(3.9, 0.7, 2.85),
    new T.Vector3(3.35, 1.62, 2.45),
  ];
  for (let i = 0; i < cablePts.length - 1; i++) {
    g.add(rodBetween(cablePts[i], cablePts[i + 1], 0.1, cableMat, 6));
  }

  // Golden beam to the spire: thick warm-gold aura (1.6 at the emitter
  // tapering out to 2.6 at the spire) around a 0.35 core, additive; main
  // overrides opacity (0.34+-) and visibility. Base sits EXACTLY at the
  // emitter centre once the dish swings to its aligned pose.
  const alignYaw = Math.atan2(WORLD.spire.x - lm.x, WORLD.spire.z - lm.z);
  const feedLocal = emitterPos.clone()
    .applyEuler(new T.Euler(-0.42, alignYaw, 0, 'YXZ'));
  const from = new T.Vector3(lm.x + feedLocal.x, 9.6 + feedLocal.y, lm.z + feedLocal.z);
  const dir = spireTip.clone().sub(from);
  const len = dir.length();
  const beamQuat = new T.Quaternion()
    .setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize());
  const beamMid = from.clone().addScaledVector(dir, 0.5);
  const beam = new T.Mesh(
    new T.CylinderGeometry(2.6, 1.6, len, 16, 1, true),
    new T.MeshBasicMaterial({
      color: 0xf59e0b, transparent: true, opacity: 0.42, depthWrite: false,
      side: T.DoubleSide,
    }));
  beam.position.copy(beamMid);
  beam.quaternion.copy(beamQuat);
  beam.visible = false;
  const beamCore = new T.Mesh(
    new T.CylinderGeometry(0.5, 0.35, len, 12, 1, true),
    new T.MeshBasicMaterial({
      color: 0xffc93c, transparent: true, opacity: 0.95, depthWrite: false,
      side: T.DoubleSide,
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
  const legL = cyl(7.5, 12, 48, MAT.rock, -19, 22, 0, 9); legL.rotation.z = 0.13;
  const legR = cyl(7.5, 12, 48, MAT.rockDark, 19, 22, 0, 9); legR.rotation.z = -0.13;
  const span = new T.Mesh(new T.TorusGeometry(21, 7, 10, 24, Math.PI), MAT.rock);
  span.position.y = 44; span.castShadow = true; span.receiveShadow = true;
  const band = new T.Mesh(new T.TorusGeometry(21, 7.3, 8, 24, Math.PI * 0.5), MAT.rockPale);
  band.position.y = 44; band.rotation.z = Math.PI * 0.25;
  const band2 = new T.Mesh(new T.TorusGeometry(21, 7.25, 8, 24, Math.PI * 0.34), MAT.rockDark);
  band2.position.y = 44; band2.rotation.z = Math.PI * 0.08;
  // Pale keystone wedged at the crown of the span.
  const keystone = box(7, 10, 9, MAT.rockPale, 0, 66, 0);
  keystone.rotation.z = 0.05;
  g.add(legL, legR, span, band, band2, keystone);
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
