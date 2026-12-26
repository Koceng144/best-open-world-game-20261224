// life.js — the living flats: twelve named surveyors staffing the
// districts (standing, walking loops, sighting, charting — each with a
// floating nameplate), three herds of crystal-backed salt grazers
// wandering the pool shores, and 24 glowing salt crystals to collect.
// update(t, dt, player) animates everything and reports crystal pickups.

import { CRYSTALS, SURVEYORS, state } from '../gameplay/worldState.js';
import { heightAt } from './terrain.js';

const T = window.THREE;
const std = (color, roughness = 0.9, metalness = 0, extra = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, flatShading: true, ...extra });
const V3 = (x, y, z) => new T.Vector3(x, y, z);

function box(w, h, d, mat, x = 0, y = 0, z = 0, shadow = true) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}
function cyl(rTop, rBot, h, mat, x = 0, y = 0, z = 0, seg = 10) {
  const m = new T.Mesh(new T.CylinderGeometry(rTop, rBot, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// Floating nameplate: dark survey tag, gold name, quest mark.
function nameplate(name) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 72;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(23,48,62,0.92)';
  g.beginPath(); g.roundRect(6, 6, 244, 60, 14); g.fill();
  g.strokeStyle = '#facc15'; g.lineWidth = 4;
  g.beginPath(); g.roundRect(6, 6, 244, 60, 14); g.stroke();
  g.fillStyle = '#facc15';
  g.font = '900 34px Trebuchet MS, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(`◆ ${name}`, 128, 38);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(new T.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false,
  }));
  sprite.scale.set(2.35, 0.66, 1);
  sprite.position.y = 5.05;
  return sprite;
}

// Surveyor figure: robe cone, chest panel, wide hat, backpack, swingable
// arms/legs — same family as the hero, district colours per person.
function surveyorFigure(shirt, pants, hat, skinTone) {
  const g = new T.Group();
  const skin = std(skinTone, 0.8);
  const robe = cyl(0.44, 0.74, 1.7, std(shirt, 0.88), 0, 1.45, 0, 11);
  const chest = cyl(0.48, 0.52, 0.66, std(0xfff7e6, 0.88), 0, 2.18, 0, 11);
  const belt = new T.Mesh(new T.TorusGeometry(0.52, 0.09, 8, 18), std(0xc9973f, 0.35, 0.85));
  belt.rotation.x = Math.PI / 2; belt.position.y = 1.82; belt.castShadow = true;
  const pack = box(0.74, 0.98, 0.42, std(0x0f766e, 0.85), 0, 2.28, -0.58);
  const packPanel = box(0.58, 0.74, 0.08, std(0x14335e, 0.18, 0.65,
    { emissive: 0x0a2a55, emissiveIntensity: 0.55 }), 0, 2.3, -0.82, false);
  const legGeo = new T.BoxGeometry(0.34, 1.35, 0.38);
  legGeo.translate(0, -0.68, 0);
  const legL = new T.Mesh(legGeo, std(pants, 0.95));
  const legR = new T.Mesh(legGeo, std(pants, 0.95));
  legL.position.set(-0.25, 1.32, 0); legR.position.set(0.25, 1.32, 0);
  legL.castShadow = legR.castShadow = true;
  const armGeo = new T.BoxGeometry(0.29, 1.3, 0.31);
  armGeo.translate(0, -0.58, 0);
  const armL = new T.Mesh(armGeo, std(shirt, 0.9));
  const armR = new T.Mesh(armGeo, std(shirt, 0.9));
  armL.position.set(-0.68, 2.62, 0); armR.position.set(0.68, 2.62, 0);
  armL.castShadow = armR.castShadow = true;
  const head = new T.Mesh(new T.SphereGeometry(0.43, 14, 12), skin);
  head.position.y = 3.06; head.castShadow = true;
  const visor = box(0.62, 0.2, 0.12, std(0x06333d, 0.1, 0.8,
    { emissive: 0x0e7490, emissiveIntensity: 0.5 }), 0, 3.1, 0.38, false);
  const brim = cyl(0.76, 0.8, 0.09, std(hat, 0.95), 0, 3.34, 0, 16);
  const crown = cyl(0.42, 0.47, 0.44, std(hat, 0.95), 0, 3.56, 0, 12);
  const scarf = new T.Mesh(new T.TorusGeometry(0.36, 0.13, 9, 18), std(0xe8730c, 0.9));
  scarf.rotation.x = Math.PI / 2 - 0.15; scarf.position.y = 2.66; scarf.castShadow = true;
  g.add(robe, chest, belt, pack, packPanel, legL, legR, armL, armR, head, visor, brim, crown, scarf);
  g.scale.setScalar(1.28);
  return { group: g, legL, legR, armL, armR };
}

// Posts: [x, z, yaw, behaviour]. Behaviour: stand | walk loop | point |
// sight | carry. Outpost four are staged so three read clearly in cover.
const POSTS = [
  { x: 48, z: 200, yaw: 2.85, act: 'point' },                    // MIRA
  { x: 42, z: 208, yaw: 0.6, act: 'walk',
    loop: [[42, 208], [54, 204], [56, 194], [44, 196]] },       // TOMAS
  { x: 33.5, z: 193.5, yaw: 2.6, act: 'point' },                 // INES chart table
  { x: 47, z: 176, yaw: -0.7, act: 'sight' },                    // BRAM telescope
  { x: 232, z: -126, yaw: 2.2, act: 'stand' },                   // SABLE
  { x: 244, z: -146, yaw: -1.2, act: 'walk',
    loop: [[244, -146], [256, -128], [242, -118], [230, -134]] }, // ORIN
  { x: 226, z: -140, yaw: 1.4, act: 'carry' },                   // PETRA
  { x: -216, z: -162, yaw: 2.4, act: 'stand' },                  // JUNIPER
  { x: -252, z: -156, yaw: 0.9, act: 'point' },                  // HALVOR
  { x: 16, z: 6, yaw: 2.9, act: 'stand' },                       // WREN spire plaza
  { x: -18, z: -2, yaw: -2.6, act: 'walk',
    loop: [[-18, -2], [-8, 14], [10, 16], [18, 2]] },           // CASPIAN
  { x: 4, z: -56, yaw: 0.2, act: 'sight' },                      // SOLENE
];
const PALETTES = [
  [0xe8730c, 0x37506b, 0xf3e3c2, 0xd9a066], [0x0f766e, 0x6e4a2a, 0xe8730c, 0xb97a4e],
  [0xb45309, 0x334155, 0xf6ead2, 0xe8b07d], [0x1d4e89, 0x6e4a2a, 0xf3e3c2, 0x8a5a34],
  [0xa63d22, 0x334155, 0xf6ead2, 0xd9a066], [0x0f766e, 0x37506b, 0xe8730c, 0xe8b07d],
  [0xe8730c, 0x334155, 0x0f766e, 0xb97a4e], [0x7c5cbf, 0x37506b, 0xf3e3c2, 0xd9a066],
  [0x37506b, 0x6e4a2a, 0xb45309, 0xe8b07d], [0xf3e3c2, 0x0f766e, 0xe8730c, 0x8a5a34],
  [0x14b8a6, 0x334155, 0xf6ead2, 0xd9a066], [0xc9973f, 0x37506b, 0xfff7e6, 0xb97a4e],
];

// Crystal-backed salt grazer: barrel body, long neck, crystal shard crest,
// four trotting legs, swishing tail. Herds wander pool-shore loops.
function grazer(scale, tint) {
  const g = new T.Group();
  const hide = std(tint, 0.92);
  const belly = std(0xf6ead2, 0.92);
  const body = new T.Mesh(new T.SphereGeometry(1.55, 14, 11), hide);
  body.scale.set(1, 0.92, 1.45);
  body.position.y = 2.35; body.castShadow = true; body.receiveShadow = true;
  const chest = new T.Mesh(new T.SphereGeometry(1.15, 12, 10), belly);
  chest.scale.set(0.92, 0.9, 1);
  chest.position.set(0, 2.1, 1.55); chest.castShadow = true;
  const neck = cyl(0.42, 0.62, 1.7, hide, 0, 3.35, 2.15, 10);
  neck.rotation.x = 0.55;
  const head = new T.Mesh(new T.SphereGeometry(0.62, 12, 10), hide);
  head.scale.set(0.82, 0.9, 1.35);
  head.position.set(0, 4.05, 2.85); head.castShadow = true;
  const muzzle = box(0.62, 0.5, 0.85, belly, 0, 3.82, 3.55);
  const earL = box(0.16, 0.62, 0.34, hide, -0.55, 4.45, 2.6);
  const earR = box(0.16, 0.62, 0.34, hide, 0.55, 4.45, 2.6);
  earL.rotation.z = 0.5; earR.rotation.z = -0.5;
  const hornMat = std(0x14b8a6, 0.25, 0.2, { emissive: 0x0d9488, emissiveIntensity: 0.85 });
  const horn = new T.Mesh(new T.ConeGeometry(0.2, 1.15, 8), hornMat);
  horn.position.set(0, 4.85, 2.95); horn.rotation.x = -0.25; horn.castShadow = true;
  g.add(body, chest, neck, head, muzzle, earL, earR, horn);
  // Glowing crystal crest along the spine.
  const crestMat = std(0x2dd4bf, 0.2, 0.15, { emissive: 0x14b8a6, emissiveIntensity: 1.1 });
  for (let i = 0; i < 5; i++) {
    const s = 0.95 - Math.abs(i - 2) * 0.17;
    const shard = new T.Mesh(new T.OctahedronGeometry(s, 0), crestMat);
    shard.scale.set(0.55, 1.5, 0.8);
    shard.position.set(0, 3.75 - Math.abs(i - 2) * 0.16, 1.15 - i * 0.72);
    shard.rotation.x = -0.35 + i * 0.1;
    shard.castShadow = true;
    g.add(shard);
  }
  const legs = [];
  const legGeo = new T.CylinderGeometry(0.24, 0.19, 2.1, 9);
  legGeo.translate(0, -1.05, 0);
  for (const [lx, lz] of [[-0.85, 1.35], [0.85, 1.35], [-0.85, -1.45], [0.85, -1.45]]) {
    const leg = new T.Mesh(legGeo, hide);
    leg.position.set(lx, 2.05, lz);
    leg.castShadow = true;
    const hoof = box(0.42, 0.26, 0.55, std(0x4b5563, 0.7), 0, -2.05, 0.08);
    leg.add(hoof);
    g.add(leg);
    legs.push(leg);
  }
  const tail = cyl(0.09, 0.16, 1.7, hide, 0, 2.9, -2.35, 8);
  tail.rotation.x = 0.7;
  const tuft = new T.Mesh(new T.OctahedronGeometry(0.34, 0), crestMat);
  tuft.position.set(0, 2.15, -2.95);
  g.add(tail, tuft);
  g.scale.setScalar(scale);
  return { group: g, legs, head, tail };
}

const HERDS = [
  { cx: 96, cz: 148, r: 17, speed: 0.055, phase: 0.4 },     // outpost pool shore
  { cx: 214, cz: -92, r: 20, speed: 0.045, phase: 2.4 },    // salvage flats
  { cx: -196, cz: -118, r: 18, speed: 0.05, phase: 4.2 },   // waystation pan
];

export function buildLife() {
  const group = new T.Group();

  const npcs = SURVEYORS.map((s, i) => {
    const post = POSTS[i];
    const fig = surveyorFigure(...PALETTES[i]);
    fig.group.add(nameplate(s.name));
    fig.group.position.set(post.x, heightAt(post.x, post.z), post.z);
    fig.group.rotation.y = post.yaw;
    if (post.act === 'point') { fig.armR.rotation.x = -1.05; fig.armL.rotation.x = -0.4; }
    if (post.act === 'sight') { fig.armR.rotation.x = -1.25; fig.armL.rotation.x = -0.85; }
    if (post.act === 'carry') {
      fig.armL.rotation.x = -0.95; fig.armR.rotation.x = -0.95;
      fig.group.add(box(0.95, 0.8, 0.8, std(0xc49a63, 0.95), 0, 2.15, 0.78));
    }
    group.add(fig.group);
    return { ...fig, post, seg: 0, dist: 0, phase: i * 1.37 };
  });

  const grazers = [];
  HERDS.forEach((herd, h) => {
    for (let i = 0; i < 3; i++) {
      const gr = grazer(1.05 + i * 0.22, [0xe8d9b8, 0xd9b98a, 0xf0e2c4][i]);
      group.add(gr.group);
      grazers.push({ ...gr, herd, offset: i * 2.15 + h, radius: herd.r * (0.72 + i * 0.24) });
    }
  });

  // Collectible crystals: teal/gold octahedra on small salt plinths.
  const crystalMeshes = CRYSTALS.map((c, i) => {
    const g = new T.Group();
    const gold = i % 4 === 3;
    const mat = std(gold ? 0xfacc15 : 0x2dd4bf, 0.15, 0.2, {
      emissive: gold ? 0xd97706 : 0x0d9488, emissiveIntensity: 1.25,
    });
    const main = new T.Mesh(new T.OctahedronGeometry(1.05, 0), mat);
    main.scale.set(0.72, 1.65, 0.72);
    main.position.y = 2.5; main.castShadow = true;
    const side = new T.Mesh(new T.OctahedronGeometry(0.55, 0), mat);
    side.scale.set(0.7, 1.5, 0.7);
    side.position.set(0.85, 1.7, 0.3); side.rotation.z = -0.4;
    const plinth = cyl(1.15, 1.5, 0.85, std(0xf8f4e8, 0.65, 0.05), 0, 0.42, 0, 9);
    g.add(main, side, plinth);
    g.position.set(c.x, heightAt(c.x, c.z), c.z);
    group.add(g);
    return { group: g, main, side, x: c.x, z: c.z, taken: false, phase: i * 0.83 };
  });

  function update(t, dt, player, onPickup) {
    for (const npc of npcs) {
      const { post } = npc;
      if (post.act === 'walk') {
        const loop = post.loop;
        const a = loop[npc.seg];
        const b = loop[(npc.seg + 1) % loop.length];
        const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
        npc.dist += 2.2 * dt;
        if (npc.dist >= segLen) { npc.dist = 0; npc.seg = (npc.seg + 1) % loop.length; }
        const k = Math.min(1, npc.dist / segLen);
        const x = a[0] + (b[0] - a[0]) * k;
        const z = a[1] + (b[1] - a[1]) * k;
        npc.group.position.set(x, heightAt(x, z) + Math.abs(Math.sin(t * 5 + npc.phase)) * 0.08, z);
        const targetYaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
        let dy = targetYaw - npc.group.rotation.y;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        npc.group.rotation.y += dy * Math.min(1, dt * 5);
        const swing = Math.sin(t * 5 + npc.phase) * 0.55;
        npc.legL.rotation.x = swing; npc.legR.rotation.x = -swing;
        npc.armL.rotation.x = -swing * 0.7; npc.armR.rotation.x = swing * 0.7;
      } else {
        // Idle life: breathing sway, occasional arm gesture.
        npc.group.rotation.y = post.yaw + Math.sin(t * 0.45 + npc.phase) * 0.14;
        if (post.act === 'stand') {
          npc.armL.rotation.x = Math.sin(t * 1.4 + npc.phase) * 0.16;
          npc.armR.rotation.x = Math.sin(t * 1.4 + npc.phase + 1) * 0.16;
        }
        if (post.act === 'point') {
          npc.armR.rotation.x = -1.05 + Math.sin(t * 1.8 + npc.phase) * 0.1;
        }
      }
    }

    for (const gr of grazers) {
      const a = gr.herd.phase + t * gr.herd.speed + gr.offset * 0.35;
      const x = gr.herd.cx + Math.cos(a) * gr.radius;
      const z = gr.herd.cz + Math.sin(a) * gr.radius * 0.72;
      // Tangent heading along the elliptical wander loop.
      const dx = -Math.sin(a) * gr.radius;
      const dz = Math.cos(a) * gr.radius * 0.72;
      gr.group.position.set(x, heightAt(x, z) + Math.abs(Math.sin(t * 3.1 + gr.offset)) * 0.12, z);
      gr.group.rotation.y = Math.atan2(dx, dz);
      const trot = Math.sin(t * 3.1 + gr.offset) * 0.42;
      gr.legs[0].rotation.x = trot; gr.legs[3].rotation.x = trot;
      gr.legs[1].rotation.x = -trot; gr.legs[2].rotation.x = -trot;
      gr.head.position.y = 4.05 + Math.sin(t * 1.7 + gr.offset) * 0.14;
      gr.tail.rotation.z = Math.sin(t * 2.6 + gr.offset) * 0.35;
    }

    for (const c of crystalMeshes) {
      if (c.taken) continue;
      c.main.rotation.y = t * 1.6 + c.phase;
      c.main.position.y = 2.5 + Math.sin(t * 2.2 + c.phase) * 0.22;
      c.side.rotation.y = -t * 1.3 + c.phase;
      if (player && Math.hypot(player.x - c.x, player.z - c.z) < 7) {
        c.taken = true;
        c.group.visible = false;
        state.crystals++;
        state.crystalsTaken.add(c);
        if (onPickup) onPickup(state.crystals);
      }
    }
  }

  // Screenshot staging: mark the first n crystals collected (real counter).
  function presetCrystals(n) {
    crystalMeshes.slice(0, n).forEach((c) => {
      if (!c.taken) { c.taken = true; c.group.visible = false; state.crystals++; }
    });
  }

  return { group, update, presetCrystals, npcs, grazers, crystalMeshes };
}
