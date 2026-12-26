// districts.js — the built places that make the flats feel inhabited:
// Outpost Plaza (boardwalk dock, canopy tents, wind turbines, solar racks,
// pennant strings, surveyor NPCs), the elevated railway trestle bridge
// running from the plaza toward the spire, the freighter salvage yard
// (scaffolding, lattice crane, container stacks, rail spur) and the canyon
// arch waystation terrace. Deterministic seeded build; update(t, dt)
// spins turbines, waves pennants, walks one surveyor and sways the crane load.

import { DISTRICTS } from '../gameplay/worldState.js';
import { heightAt } from './terrain.js';

const T = window.THREE;

let seed = 4242;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// ---- shared materials: matte sandstone, brass/steel, wood, canvas --------
const std = (color, roughness = 0.9, metalness = 0, extra = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, flatShading: true, ...extra });
const MAT = {
  wood: std(0x9a6a3f, 0.95),
  woodDark: std(0x6e4a2a, 0.95),
  woodPale: std(0xc49a63, 0.95),
  sandstone: std(0xd9b98a, 1),
  sandstoneDark: std(0xb8935e, 1),
  stone: std(0xa89a86, 1),
  steel: std(0x8b95a1, 0.45, 0.75),
  steelDark: std(0x4b5563, 0.5, 0.7),
  brass: std(0xc9973f, 0.35, 0.85),
  cream: std(0xf6ead2, 0.9),
  canvasOrange: std(0xe8730c, 0.92),
  canvasCream: std(0xf3e3c2, 0.92),
  teal: std(0x0f766e, 0.8, 0.2),
  rustRed: std(0xa63d22, 0.85, 0.25),
  solar: std(0x14335e, 0.18, 0.65, { emissive: 0x0a2a55, emissiveIntensity: 0.5 }),
  lamp: std(0xffc978, 0.4, 0, { emissive: 0xff9a3c, emissiveIntensity: 1.6 }),
  white: std(0xf8f4e8, 0.6, 0.1),
};

// Ribbed container skin: vertical stripes multiply the paint colour.
function ribTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 16) {
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x, 0, 4, 128);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 6, 0, 3, 128);
  }
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fillRect(0, 0, 128, 6); g.fillRect(0, 122, 128, 6);
  const tex = new T.CanvasTexture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
const RIB_TEX = ribTexture();
const containerMat = (color) => new T.MeshStandardMaterial({
  color, map: RIB_TEX, roughness: 0.82, metalness: 0.25, flatShading: true,
});

function signTexture(text, sub) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#3d2c1c'; g.fillRect(0, 0, 512, 160);
  g.strokeStyle = '#e8b34b'; g.lineWidth = 8; g.strokeRect(10, 10, 492, 140);
  g.fillStyle = '#ffe9c4';
  g.font = 'bold 54px Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, sub ? 62 : 82);
  if (sub) {
    g.font = '28px Georgia, serif'; g.fillStyle = '#e8b34b';
    g.fillText(sub, 256, 118);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- primitive helpers ----------------------------------------------------
function box(w, h, d, mat, x = 0, y = 0, z = 0, ry = 0, shadow = true) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}
function cyl(rTop, rBot, h, mat, x = 0, y = 0, z = 0, seg = 10, shadow = true) {
  const m = new T.Mesh(new T.CylinderGeometry(rTop, rBot, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}
// Beam between two points (braces, cables, jibs, pennant strings).
function beam(a, b, thick, mat, shadow = false) {
  const dir = new T.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = new T.Mesh(new T.BoxGeometry(thick, len, thick), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}
const V3 = (x, y, z) => new T.Vector3(x, y, z);

function crate(x, z, s, ry, parent, y = 0) {
  const g = new T.Group();
  g.add(box(s, s, s, MAT.woodPale, 0, s / 2, 0));
  g.add(box(s * 1.04, s * 0.16, s * 1.04, MAT.woodDark, 0, s * 0.5, 0, 0, false));
  g.position.set(x, y, z); g.rotation.y = ry;
  parent.add(g);
  return g;
}
function barrel(x, z, mat, parent, y = 0) {
  const b = cyl(0.42, 0.42, 1.05, mat, x, y + 0.53, z, 12);
  parent.add(b);
  const hoop = cyl(0.45, 0.45, 0.09, MAT.steelDark, x, y + 0.78, z, 12, false);
  parent.add(hoop);
  return b;
}
function signBoard(text, sub, x, z, ry, parent, w = 7) {
  const g = new T.Group();
  const h = w * 0.31;
  g.add(cyl(0.14, 0.17, 3.4, MAT.woodDark, -w * 0.36, 1.7, 0, 8));
  g.add(cyl(0.14, 0.17, 3.4, MAT.woodDark, w * 0.36, 1.7, 0, 8));
  const board = new T.Mesh(
    new T.BoxGeometry(w, h, 0.22),
    [MAT.woodDark, MAT.woodDark, MAT.woodDark, MAT.woodDark,
     new T.MeshStandardMaterial({ map: signTexture(text, sub), roughness: 0.9 }),
     MAT.woodDark],
  );
  board.position.y = 3.1;
  board.castShadow = true; board.receiveShadow = true;
  g.add(board);
  g.position.set(x, heightAt(x, z), z);
  g.rotation.y = ry;
  parent.add(g);
  return g;
}

// Triangle pennant flag; registered for the wave animation.
const pennants = [];
function pennantString(a, b, sag, count, parent, colors = [0xe8730c, 0xf3e3c2, 0x0f766e]) {
  const pts = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const p = a.clone().lerp(b, t);
    p.y -= Math.sin(t * Math.PI) * sag;
    pts.push(p);
  }
  for (let i = 0; i < count; i++) parent.add(beam(pts[i], pts[i + 1], 0.035, MAT.steelDark));
  const flagGeo = new T.BufferGeometry();
  flagGeo.setAttribute('position', new T.Float32BufferAttribute(
    [-0.42, 0, 0, 0.42, 0, 0, 0, -1.05, 0], 3));
  flagGeo.computeVertexNormals();
  for (let i = 1; i < count; i++) {
    const mat = std(colors[i % colors.length], 0.9, 0, { side: T.DoubleSide });
    const flag = new T.Mesh(flagGeo, mat);
    const dir = pts[i + 1].clone().sub(pts[i - 1]);
    flag.position.copy(pts[i]);
    flag.rotation.y = Math.atan2(dir.x, dir.z) + Math.PI / 2;
    parent.add(flag);
    pennants.push({ mesh: flag, phase: rnd() * Math.PI * 2, baseY: flag.rotation.y });
  }
}
function flagPole(x, z, h, parent, color = 0xe8730c) {
  const g = new T.Group();
  g.add(cyl(0.09, 0.13, h, MAT.woodDark, 0, h / 2, 0, 8));
  g.add(new T.Mesh(new T.SphereGeometry(0.22, 10, 8), MAT.brass));
  g.children[1].position.y = h + 0.15;
  const flagGeo = new T.BufferGeometry();
  flagGeo.setAttribute('position', new T.Float32BufferAttribute(
    [0, 0, 0, 2.3, -0.42, 0, 0, -0.95, 0], 3));
  flagGeo.computeVertexNormals();
  const flag = new T.Mesh(flagGeo, std(color, 0.9, 0, { side: T.DoubleSide }));
  flag.position.y = h - 0.25;
  flag.rotation.y = 0.7; // streaming away from the NW wind
  g.add(flag);
  pennants.push({ mesh: flag, phase: rnd() * Math.PI * 2, baseY: 0.7, big: true });
  g.position.set(x, heightAt(x, z), z);
  parent.add(g);
  return g;
}

// ---- Outpost Plaza ---------------------------------------------------------
function buildOutpost(parent, anim) {
  const g = new T.Group();
  const O = DISTRICTS.outpost; // (30, 182)

  // Boardwalk dock: plank deck on posts running north from the plaza edge
  // (40,178) out toward the brine pool shore (55,140), past the skiff berth.
  const dockA = V3(40, 0, 178), dockB = V3(55, 0, 140);
  const dockDir = dockB.clone().sub(dockA);
  const dockLen = dockDir.length();
  const dockYaw = Math.atan2(dockDir.x, dockDir.z);
  const dock = new T.Group();
  dock.position.copy(dockA); dock.rotation.y = dockYaw;
  for (let z = 0; z <= dockLen; z += 1.45) {
    dock.add(box(4.4, 0.22, 1.28, (Math.floor(z) % 3 === 0) ? MAT.woodPale : MAT.wood,
      0, 1.05, z, 0, false));
  }
  for (const sx of [-2.05, 2.05]) {
    dock.add(box(0.34, 0.5, dockLen, MAT.woodDark, sx, 0.78, dockLen / 2));
    for (let z = 1; z < dockLen; z += 5.2) {
      dock.add(cyl(0.2, 0.24, 2.4, MAT.woodDark, sx, -0.1, z, 8));
    }
    // Rope handrail on the pool side only, so the berth stays open.
    if (sx < 0) {
      for (let z = 0; z <= dockLen; z += 6.5) {
        dock.add(cyl(0.11, 0.13, 1.5, MAT.woodDark, sx, 1.85, z, 8, false));
      }
      dock.add(beam(V3(sx, 2.55, 0), V3(sx, 2.55, dockLen), 0.07, MAT.cream));
    }
  }
  // End platform with crates, barrels and a mooring bollard.
  dock.add(box(7.5, 0.24, 6, MAT.wood, 0, 1.05, dockLen + 1.5));
  crate(-2.4, dockLen + 2.6, 1.5, 0.3, dock, 1.17);
  crate(-2.2, dockLen + 0.8, 1.1, -0.2, dock, 1.17);
  barrel(2.6, dockLen + 2.4, MAT.teal, dock, 1.17);
  barrel(3.3, dockLen + 1.2, MAT.rustRed, dock, 1.17);
  dock.add(cyl(0.3, 0.38, 0.9, MAT.steelDark, 3.2, 1.6, dockLen + 3.6, 10));
  g.add(dock);

  // Striped canopy canvas: orange/cream bands so tents read as fabric,
  // not plain brown tables, even at thumbnail size.
  const stripeTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g2 = c.getContext('2d');
    for (let i = 0; i < 8; i++) {
      g2.fillStyle = i % 2 ? '#f3e3c2' : '#e8730c';
      g2.fillRect(i * 16, 0, 16, 128);
    }
    g2.fillStyle = 'rgba(0,0,0,0.12)';
    for (let i = 0; i < 8; i++) g2.fillRect(i * 16, 0, 2, 128);
    const tex = new T.CanvasTexture(c);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(2.2, 1);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  })();
  const canopyMat = new T.MeshStandardMaterial({
    map: stripeTex, roughness: 0.92, flatShading: true, side: T.DoubleSide,
  });

  // Canopy tents: 4 poles, pitched striped canvas, side walls, pennant
  // trim, crates + barrels inside.
  const tent = (x, z, ry, w, d) => {
    const t = new T.Group();
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      t.add(cyl(0.13, 0.16, 3.4, MAT.woodDark, sx * w / 2, 1.7, sz * d / 2, 8));
    }
    const roofL = box(w + 1.6, 0.16, d * 0.72, canopyMat, 0, 4.05, -d * 0.26);
    roofL.rotation.x = 0.52;
    const roofR = box(w + 1.6, 0.16, d * 0.72, canopyMat, 0, 4.05, d * 0.26);
    roofR.rotation.x = -0.52;
    const ridge = cyl(0.12, 0.12, w + 1.8, MAT.woodDark, 0, 4.72, 0, 8);
    ridge.rotation.z = Math.PI / 2;
    const backWall = box(w, 2.6, 0.12, MAT.canvasCream, 0, 1.6, -d / 2);
    const sideL = box(0.12, 2.2, d * 0.8, canopyMat, -w / 2, 1.4, -d * 0.08);
    const sideR = box(0.12, 2.2, d * 0.8, canopyMat, w / 2, 1.4, -d * 0.08);
    // Scalloped valance along the open front edge.
    const valance = box(w + 1.4, 0.55, 0.1, canopyMat, 0, 3.32, d * 0.52);
    t.add(roofL, roofR, ridge, backWall, sideL, sideR, valance);
    crate(-w / 2 + 1.2, -d / 2 + 1.4, 1.5, 0.2, t);
    crate(-w / 2 + 1.3, -d / 2 + 1.3, 1.05, -0.15, t, 1.5);
    barrel(w / 2 - 1.1, -d / 2 + 1.2, MAT.teal, t);
    barrel(w / 2 - 2.1, -d / 2 + 1.5, MAT.rustRed, t);
    t.add(box(w * 0.55, 0.9, 1.6, MAT.wood, 0.4, 0.75, 0.6)); // work bench
    t.position.set(x, heightAt(x, z), z);
    t.rotation.y = ry;
    g.add(t);
  };
  tent(22, 212, 0.4, 9, 7);
  tent(40, 206, -0.3, 10, 7.5);
  tent(6, 180, 1.15, 8, 6.5);

  // Survey station: the outpost's one permanent building — sandstone
  // walls, pitched terracotta roof, glowing windows, porch, chimney and
  // a brass weather mast, so the plaza reads as a place people live.
  const station = new T.Group();
  station.add(box(15, 6.4, 10.5, MAT.sandstone, 0, 3.2, 0));
  station.add(box(15.7, 0.7, 11.2, MAT.sandstoneDark, 0, 0.35, 0));
  station.add(box(15.7, 0.55, 11.2, MAT.woodDark, 0, 6.55, 0));
  const roofL2 = box(16.8, 0.35, 7.4, MAT.rustRed, 0, 8.6, -2.9);
  roofL2.rotation.x = 0.62;
  const roofR2 = box(16.8, 0.35, 7.4, MAT.rustRed, 0, 8.6, 2.9);
  roofR2.rotation.x = -0.62;
  const ridge2 = cyl(0.28, 0.28, 17, MAT.woodDark, 0, 10.15, 0, 10);
  ridge2.rotation.z = Math.PI / 2;
  station.add(roofL2, roofR2, ridge2);
  // Gable triangles closing the roof ends.
  for (const sx of [-7.45, 7.45]) {
    const gableGeo = new T.BufferGeometry();
    gableGeo.setAttribute('position', new T.Float32BufferAttribute(
      [0, 6.8, -5.2, 0, 6.8, 5.2, 0, 10.1, 0], 3));
    gableGeo.computeVertexNormals();
    const gable = new T.Mesh(gableGeo, std(0xd9b98a, 1, 0, { side: T.DoubleSide }));
    gable.position.x = sx;
    gable.castShadow = true;
    station.add(gable);
  }
  const winMat = std(0xffd98a, 0.25, 0.1, { emissive: 0xffb84d, emissiveIntensity: 1.5 });
  for (const wx of [-5.2, -1.8, 3.4, 6.0]) {
    station.add(box(1.7, 2.1, 0.18, MAT.woodDark, wx, 3.9, 5.28, 0, false));
    station.add(box(1.4, 1.8, 0.22, winMat, wx, 3.9, 5.3, 0, false));
    station.add(box(0.14, 1.8, 0.26, MAT.woodDark, wx, 3.9, 5.32, 0, false));
  }
  station.add(box(2.1, 4.1, 0.24, MAT.teal, 0.9, 2.05, 5.3)); // door
  station.add(box(0.24, 0.24, 0.3, MAT.brass, 1.65, 2.1, 5.45, 0, false));
  // Porch: deck, posts, striped awning, bench and barrels.
  station.add(box(13, 0.35, 3.6, MAT.wood, 0, 0.55, 7.0));
  for (const px of [-6, -2, 2, 6]) {
    station.add(cyl(0.15, 0.18, 3.6, MAT.woodDark, px, 2.4, 8.5, 8));
  }
  const awning = box(13.6, 0.16, 4.2, canopyMat, 0, 4.45, 7.1);
  awning.rotation.x = -0.32;
  station.add(awning);
  station.add(box(3.4, 0.22, 1.0, MAT.woodPale, -4.2, 1.25, 7.6));
  station.add(box(3.4, 0.9, 0.18, MAT.wood, -4.2, 1.85, 8.05));
  crate(5.4, 7.4, 1.4, 0.3, station, 0.72);
  barrel(-6.2, 7.2, MAT.teal, station, 0.72);
  // Chimney + brass weather mast with spinning cups on the ridge.
  station.add(box(1.5, 3.4, 1.5, MAT.sandstoneDark, -5.6, 10.4, 0));
  station.add(box(1.9, 0.4, 1.9, MAT.stone, -5.6, 12.25, 0));
  station.add(cyl(0.09, 0.12, 5.2, MAT.brass, 6.4, 12.4, 0, 8));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const cup = new T.Mesh(new T.SphereGeometry(0.34, 10, 8, 0, Math.PI), MAT.brass);
    cup.position.set(6.4 + Math.cos(a) * 0.85, 14.9, Math.sin(a) * 0.85);
    cup.rotation.y = -a;
    cup.castShadow = true;
    station.add(cup);
  }
  station.position.set(-12, heightAt(-12, 194), 194);
  station.rotation.y = 0.42;
  g.add(station);
  signBoard('SURVEY STATION', 'EST. FIRST LIGHT', 2, 204, 0.9, g, 8);

  // Wind turbines: tapered tower, nacelle, 3 blades facing the SE breeze.
  const turbine = (x, z, h, speed) => {
    const t = new T.Group();
    t.add(cyl(0.55, 1.05, h, MAT.white, 0, h / 2, 0, 12));
    t.add(cyl(1.7, 2.0, 0.8, MAT.sandstoneDark, 0, 0.4, 0, 14));
    const rotor = new T.Group();
    rotor.position.set(0, h, 0);
    rotor.rotation.y = 0.6;
    const nacelle = box(1.3, 1.3, 3.6, MAT.white, 0, 0, -0.8);
    rotor.add(nacelle);
    const blades = new T.Group();
    blades.position.z = 1.15;
    const hub = new T.Mesh(new T.SphereGeometry(0.62, 12, 10), MAT.canvasOrange);
    hub.castShadow = true;
    blades.add(hub);
    for (let i = 0; i < 3; i++) {
      const blade = box(0.85, h * 0.42, 0.14, MAT.cream, 0, h * 0.21 + 0.4, 0);
      blade.geometry.translate(0, 0, 0);
      const holder = new T.Group();
      holder.rotation.z = (i / 3) * Math.PI * 2;
      blade.rotation.y = 0.28; // pitch
      holder.add(blade);
      blades.add(holder);
    }
    rotor.add(blades);
    t.add(rotor);
    t.position.set(x, heightAt(x, z), z);
    g.add(t);
    anim.turbines.push({ blades, speed });
  };
  turbine(-16, 148, 19, 1.7);
  turbine(-28, 216, 16, 2.2);

  // Solar panel racks: tilted dark-blue panels in brass frames on legs.
  const solarRack = (x, z, ry) => {
    const r = new T.Group();
    for (let i = -1; i <= 1; i++) {
      const panel = new T.Group();
      panel.add(box(4.6, 0.18, 3.1, MAT.brass, 0, 0, 0));
      panel.add(box(4.35, 0.24, 2.85, MAT.solar, 0, 0.05, 0, 0, false));
      panel.position.set(i * 4.9, 2.1, 0);
      panel.rotation.x = -0.62; // tilted up toward the NW sun
      r.add(panel);
      r.add(cyl(0.14, 0.17, 2.6, MAT.steelDark, i * 4.9 - 1.8, 1.1, 0.9, 8, false));
      r.add(cyl(0.14, 0.17, 1.4, MAT.steelDark, i * 4.9 + 1.8, 0.6, -0.9, 8, false));
    }
    r.position.set(x, heightAt(x, z), z);
    r.rotation.y = ry;
    g.add(r);
  };
  solarRack(54, 198, 0.5);
  solarRack(62, 186, 0.5);

  // Plaza dressing: sign, lamp posts, pennant strings, scattered cargo.
  signBoard('OUTPOST PLAZA', 'SURVEY CAMP · BERTH 1', 36, 171, 1.05, g, 8.5);
  const lampPost = (x, z) => {
    const l = new T.Group();
    l.add(cyl(0.12, 0.16, 4.6, MAT.steelDark, 0, 2.3, 0, 8));
    const bulb = new T.Mesh(new T.SphereGeometry(0.42, 12, 10), MAT.lamp);
    bulb.position.y = 4.85;
    l.add(bulb);
    l.add(cyl(0.05, 0.62, 0.5, MAT.brass, 0, 5.35, 0, 10, false));
    l.position.set(x, heightAt(x, z), z);
    g.add(l);
  };
  lampPost(24, 188); lampPost(46, 190); lampPost(26, 202); lampPost(48, 204);
  pennantString(V3(24, 4.7, 188), V3(46, 4.7, 190), 1.1, 11, g);
  pennantString(V3(26, 4.7, 202), V3(48, 4.7, 204), 1.1, 11, g);
  pennantString(V3(24, 4.7, 188), V3(26, 4.7, 202), 0.9, 8, g);
  crate(30, 190, 1.6, 0.4, g); crate(32, 189, 1.15, -0.2, g);
  barrel(28.2, 191.5, MAT.rustRed, g); barrel(50, 196, MAT.teal, g);
  crate(52, 178, 1.4, 0.7, g); barrel(20, 190, MAT.teal, g);
  flagPole(30, 196, 9, g);

  // Surveyors live in life.js (12 named, quest-carrying). Chart table
  // and telescope props stay here for INES and BRAM to work at.
  const table = new T.Group();
  table.add(box(3.6, 0.18, 2.2, MAT.wood, 0, 1.55, 0));
  const chart = box(3.2, 0.06, 1.85, MAT.cream, 0, 1.68, 0, 0, false);
  table.add(chart);
  table.add(box(1.4, 0.05, 0.9, MAT.teal, -0.7, 1.73, 0.2, 0.3, false));
  for (const sx of [-1.6, 1.6]) for (const sz of [-0.9, 0.9]) {
    table.add(cyl(0.09, 0.11, 1.55, MAT.woodDark, sx, 0.78, sz, 8, false));
  }
  table.position.set(33, 0, 195.5); table.rotation.y = 0.5;
  g.add(table);

  const tripod = new T.Group();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    tripod.add(beam(V3(0, 2.5, 0), V3(Math.cos(a) * 1.15, 0, Math.sin(a) * 1.15),
      0.11, MAT.woodDark));
  }
  const tube = cyl(0.3, 0.38, 2.6, MAT.brass, 0, 3.0, 0, 12);
  tube.rotation.x = Math.PI / 2 - 0.5;
  tube.position.z = -0.4;
  tripod.add(tube);
  tripod.position.set(45.2, 0, 172.2);
  tripod.rotation.y = -0.7;
  g.add(tripod);

  parent.add(g);
  return g;
}

// ---- Elevated railway trestle bridge ---------------------------------------
function buildBridge(parent) {
  const { from, to, deckY } = DISTRICTS.bridge; // (58,158) -> (-2,28), y 7
  const dir = V3(to.x - from.x, 0, to.z - from.z);
  const len = dir.length();
  const g = new T.Group();
  g.position.set(from.x, 0, from.z);
  g.rotation.y = Math.atan2(dir.x, dir.z); // local +z runs toward the spire

  // Deck: longitudinal beams, plank deck segments, sleepers, twin rails.
  for (const sx of [-2.2, 2.2]) g.add(box(0.55, 0.85, len, MAT.woodDark, sx, deckY - 0.55, len / 2));
  for (let z = 3.5; z < len; z += 7) {
    g.add(box(5.6, 0.3, 7.05, MAT.wood, 0, deckY - 0.05, z));
  }
  for (let z = 1.2; z < len; z += 2.6) {
    g.add(box(3.4, 0.22, 0.85, MAT.woodDark, 0, deckY + 0.2, z, 0, false));
  }
  for (const sx of [-0.85, 0.85]) {
    g.add(box(0.2, 0.34, len, MAT.steel, sx, deckY + 0.48, len / 2, 0, false));
  }
  // Guard beams: posts + two side rails each side.
  for (const sx of [-2.62, 2.62]) {
    g.add(box(0.24, 0.3, len, MAT.woodPale, sx, deckY + 1.55, len / 2, 0, false));
    g.add(box(0.2, 0.24, len, MAT.wood, sx, deckY + 0.85, len / 2, 0, false));
    for (let z = 2; z < len; z += 7.15) {
      g.add(box(0.26, 1.7, 0.26, MAT.woodDark, sx, deckY + 0.8, z, 0, false));
    }
  }
  // Trestle bents every ~14 m: splayed paired posts down to the ground
  // (sampled heightAt, so feet land true in dips and basin skirt), a cap
  // beam under the deck and X cross-braces.
  const cosY = Math.cos(g.rotation.y), sinY = Math.sin(g.rotation.y);
  const worldAt = (lx, lz) => ({
    x: from.x + lx * cosY + lz * sinY,
    z: from.z - lx * sinY + lz * cosY,
  });
  for (let z = 7; z < len - 3; z += 14) {
    g.add(box(6.4, 0.55, 0.7, MAT.woodDark, 0, deckY - 1.15, z));
    for (const sx of [-1, 1]) {
      const foot = worldAt(sx * 2.9, z);
      const gy = heightAt(foot.x, foot.z) - 0.4;
      g.add(beam(V3(sx * 2.9, gy, z), V3(sx * 2.0, deckY - 0.9, z), 0.52, MAT.wood, true));
      g.add(box(1.5, 0.5, 1.5, MAT.sandstoneDark, sx * 2.9, gy + 0.35, z));
    }
    const w0 = worldAt(0, z);
    const midY = Math.max(1.2, (deckY + heightAt(w0.x, w0.z)) / 2);
    g.add(beam(V3(-2.75, 0.4, z), V3(2.15, deckY - 1.3, z), 0.3, MAT.steelDark));
    g.add(beam(V3(2.75, 0.4, z), V3(-2.15, deckY - 1.3, z), 0.3, MAT.steelDark));
    g.add(box(5.6, 0.36, 0.4, MAT.wood, 0, midY, z, 0, false));
  }
  // Approach ramps at both ends down to the salt.
  const ramp = (z0, z1, flip) => {
    const rLen = Math.abs(z1 - z0);
    const deck = box(5.6, 0.35, rLen + 1, MAT.wood, 0, deckY / 2, (z0 + z1) / 2);
    deck.rotation.x = flip * Math.atan2(deckY, rLen);
    g.add(deck);
    for (const sx of [-0.85, 0.85]) {
      const rail = box(0.2, 0.3, rLen + 1, MAT.steel, sx, deckY / 2 + 0.55, (z0 + z1) / 2, 0, false);
      rail.rotation.x = flip * Math.atan2(deckY, rLen);
      g.add(rail);
    }
    for (const sx of [-2.5, 2.5]) {
      g.add(beam(V3(sx, 0, z1), V3(sx, deckY - 0.6, z0), 0.45, MAT.wood, true));
    }
  };
  ramp(0, -13, -1);
  ramp(len, len + 13, 1);
  parent.add(g);
  return g;
}

// ---- Freighter salvage yard -------------------------------------------------
function buildSalvage(parent, anim) {
  const g = new T.Group();
  // Hull centreline (landmarks.js): centre ~(279,-154), axis u, SW flank v.
  const C = { x: 279.4, z: -154.2 };
  const u = { x: -0.407, z: -0.913 };
  const v = { x: -0.913, z: 0.407 };
  const hullYaw = Math.atan2(u.x, u.z);

  // Scaffolding towers with catwalks hugging the hull's SW flank, clear of
  // the relay dish at (252,-142).
  const scaffold = (t, h) => {
    const cx = C.x + u.x * t + v.x * 13.5;
    const cz = C.z + u.z * t + v.z * 13.5;
    const s = new T.Group();
    const W = 3.1; // half footprint
    for (const sx of [-W, W]) for (const sz of [-W, W]) {
      s.add(cyl(0.17, 0.2, h, MAT.steel, sx, h / 2, sz, 8));
    }
    for (const ly of [h * 0.36, h * 0.7, h - 0.15]) {
      s.add(box(W * 2 + 0.3, 0.24, 0.24, MAT.steelDark, 0, ly, -W, 0, false));
      s.add(box(W * 2 + 0.3, 0.24, 0.24, MAT.steelDark, 0, ly, W, 0, false));
      s.add(box(0.24, 0.24, W * 2 + 0.3, MAT.steelDark, -W, ly, 0, 0, false));
      s.add(box(0.24, 0.24, W * 2 + 0.3, MAT.steelDark, W, ly, 0, 0, false));
    }
    // Diagonal braces on the outer (SW, local -x) and end faces.
    s.add(beam(V3(-W, 0.3, -W), V3(-W, h - 0.3, W), 0.16, MAT.brass));
    s.add(beam(V3(-W, 0.3, W), V3(-W, h - 0.3, -W), 0.16, MAT.brass));
    s.add(beam(V3(-W, 0.3, W), V3(W, h - 0.3, W), 0.16, MAT.brass));
    // Catwalk deck + plank bridge reaching toward the hull (+x local).
    s.add(box(W * 2 + 0.8, 0.26, W * 2 + 0.8, MAT.woodPale, 0, h + 0.12, 0));
    s.add(box(7.5, 0.22, 2.2, MAT.wood, W + 3.4, h + 0.05, 0));
    s.add(beam(V3(W + 6.8, h - 0.1, 0.9), V3(W, h - 4.5, 0.9), 0.14, MAT.steelDark));
    s.add(beam(V3(W + 6.8, h - 0.1, -0.9), V3(W, h - 4.5, -0.9), 0.14, MAT.steelDark));
    // Guard rail + ladder rungs down the outer face.
    s.add(box(0.18, 0.2, W * 2 + 0.8, MAT.steel, -W - 0.3, h + 1.5, 0, 0, false));
    for (const sz of [-W, 0, W]) {
      s.add(box(0.18, 1.5, 0.18, MAT.steel, -W - 0.3, h + 0.85, sz, 0, false));
    }
    for (let y = 0.9; y < h; y += 0.85) {
      s.add(box(0.14, 0.12, 1.1, MAT.brass, -W - 0.35, y, 0, 0, false));
    }
    s.add(box(0.14, h, 0.14, MAT.steelDark, -W - 0.35, h / 2, -0.55, 0, false));
    s.add(box(0.14, h, 0.14, MAT.steelDark, -W - 0.35, h / 2, 0.55, 0, false));
    crate(1.4, -1.6, 1.3, 0.4, s, h + 0.25);
    barrel(-1.8, 1.9, MAT.teal, s, h + 0.25);
    s.position.set(cx, heightAt(cx, cz), cz);
    s.rotation.y = hullYaw;
    g.add(s);
  };
  scaffold(-24, 13);
  scaffold(0, 17.5);
  scaffold(24, 11.5);

  // Lattice crane with a container hanging over the yard.
  const crane = new T.Group();
  const craneBase = { x: 238, z: -118 };
  crane.add(box(9, 1.1, 9, MAT.sandstoneDark, 0, 0.55, 0));
  const MH = 29;
  for (const sx of [-1.5, 1.5]) for (const sz of [-1.5, 1.5]) {
    crane.add(beam(V3(sx * 1.25, 1, sz * 1.25), V3(sx * 0.62, MH, sz * 0.62), 0.34, MAT.rustRed, true));
  }
  for (let i = 1; i <= 5; i++) {
    const y = 1 + (MH - 1) * (i / 6);
    const w = 1.5 * (1.25 - 0.63 * (i / 6)) + 0.15;
    crane.add(box(w * 2, 0.26, 0.26, MAT.steelDark, 0, y, -w, 0, false));
    crane.add(box(w * 2, 0.26, 0.26, MAT.steelDark, 0, y, w, 0, false));
    crane.add(box(0.26, 0.26, w * 2, MAT.steelDark, -w, y, 0, 0, false));
    crane.add(box(0.26, 0.26, w * 2, MAT.steelDark, w, y, 0, 0, false));
    crane.add(beam(V3(-w, y - 4.4, -w), V3(w, y, -w), 0.15, MAT.brass));
    crane.add(beam(V3(w, y - 4.4, w), V3(-w, y, w), 0.15, MAT.brass));
  }
  crane.add(box(3.4, 2.6, 3.4, MAT.cream, 0, MH + 1.2, 0)); // cab housing
  crane.add(box(3.5, 1.1, 0.3, MAT.solar, 0, MH + 1.6, 1.75, 0, false));
  crane.add(cyl(0.22, 0.3, 7, MAT.steelDark, 0, MH + 5.5, 0, 8)); // apex post
  // Jib reaching NE toward the hull, counter-jib with counterweight SW.
  const jibTip = V3(23, MH + 6.5, -21);
  const jibBase = V3(0, MH + 1.8, 0);
  crane.add(beam(jibBase, jibTip, 0.55, MAT.rustRed, true));
  crane.add(beam(V3(0, MH + 0.6, 0), jibTip.clone().add(V3(0, -1.6, 0)), 0.34, MAT.rustRed));
  for (let i = 1; i <= 4; i++) {
    const p = jibBase.clone().lerp(jibTip, i / 5);
    crane.add(beam(p, p.clone().add(V3(0, -1.7, 0)), 0.15, MAT.steelDark));
  }
  crane.add(beam(V3(0, MH + 8.8, 0), jibTip, 0.11, MAT.steelDark));
  const counterTip = V3(-11, MH + 4.2, 10);
  crane.add(beam(jibBase, counterTip, 0.45, MAT.rustRed, true));
  crane.add(beam(V3(0, MH + 8.8, 0), counterTip, 0.11, MAT.steelDark));
  crane.add(box(4.2, 4.6, 3.4, MAT.steelDark, counterTip.x, counterTip.y - 3.2, counterTip.z));
  // Hanging load: pivot at the jib tip so update() can sway cable + box.
  const load = new T.Group();
  load.position.copy(jibTip);
  load.add(cyl(0.07, 0.07, 19, MAT.steelDark, 0, -9.5, 0, 6, false));
  load.add(box(1.1, 1.4, 1.1, MAT.brass, 0, -19.4, 0));
  const hanging = new T.Mesh(new T.BoxGeometry(11.5, 5, 5), containerMat(0xa63d22));
  hanging.position.y = -22.8;
  hanging.rotation.y = 0.5;
  hanging.castShadow = true; hanging.receiveShadow = true;
  load.add(hanging);
  crane.add(load);
  anim.craneLoad = load;
  crane.position.set(craneBase.x, heightAt(craneBase.x, craneBase.z), craneBase.z);
  g.add(crane);

  // Ground container stacks: rust-red / teal / cream, ribbed skins.
  const container = (x, z, ry, color, level = 0) => {
    const c = new T.Mesh(new T.BoxGeometry(12, 5.2, 5.2), containerMat(color));
    c.position.set(x, heightAt(x, z) + 2.6 + level * 5.3, z);
    c.rotation.y = ry;
    c.castShadow = true; c.receiveShadow = true;
    g.add(c);
  };
  container(236, -152, 0.5, 0xa63d22);
  container(236, -152, 0.53, 0x0f766e, 1);
  container(244, -168, -0.2, 0xe8d9a8);
  container(244, -168, -0.17, 0xa63d22, 1);
  container(226, -134, 1.05, 0x0f766e);
  container(268, -106, 0.35, 0xe8d9a8);
  container(282, -126, -0.65, 0xa63d22);
  crate(232, -142, 1.7, 0.3, g); crate(234, -140, 1.2, -0.4, g);
  barrel(230, -144, MAT.rustRed, g); barrel(258, -116, MAT.teal, g);

  // Rail spur running in from the SW with a buffer stop and sign posts
  // pointing the way to the relay.
  const spurA = V3(222, 0, -102), spurB = V3(243, 0, -129);
  const spurDir = spurB.clone().sub(spurA);
  const spurLen = spurDir.length();
  const spur = new T.Group();
  spur.position.copy(spurA);
  spur.rotation.y = Math.atan2(spurDir.x, spurDir.z);
  for (let z = 0.8; z < spurLen; z += 2.2) {
    spur.add(box(3.2, 0.24, 0.8, MAT.woodDark, 0, 0.28, z, 0, false));
  }
  for (const sx of [-0.85, 0.85]) {
    spur.add(box(0.2, 0.34, spurLen, MAT.steel, sx, 0.55, spurLen / 2, 0, false));
  }
  spur.add(box(3.6, 1.5, 0.6, MAT.rustRed, 0, 1.0, spurLen - 0.4));
  spur.add(beam(V3(-1.4, 0.2, spurLen - 2.6), V3(-1.4, 1.5, spurLen - 0.5), 0.3, MAT.steelDark));
  spur.add(beam(V3(1.4, 0.2, spurLen - 2.6), V3(1.4, 1.5, spurLen - 0.5), 0.3, MAT.steelDark));
  g.add(spur);
  signBoard('SALVAGE YARD', 'RELAY →', 228, -112, 2.25, g, 7);
  flagPole(246, -120, 8, g, 0x0f766e);
  flagPole(240, -160, 8, g);

  parent.add(g);
  return g;
}

// ---- Canyon Arch waystation -------------------------------------------------
function buildWaystation(parent) {
  const g = new T.Group();
  const W = DISTRICTS.waystation; // (-238,-168), relay sits at y 0

  // Stepped stone terrace discs sunk flush with the flattened pad (ground
  // h=0 here): inner disc top ~y=0 so the relay base sits true with no
  // floating, rings stepping down outward to grade.
  const discs = [
    { r: 16, top: 0.01, mat: MAT.sandstoneDark },
    { r: 13.5, top: 0.04, mat: MAT.sandstone },
    { r: 11, top: 0.07, mat: MAT.stone },
  ];
  for (const d of discs) {
    const disc = cyl(d.r, d.r + 0.7, 1.6, d.mat, W.x, d.top - 0.8, W.z, 36);
    disc.castShadow = false;
    g.add(disc);
  }
  // Retaining wall around the terrace (gap at the SE stair approach) and a
  // stone curb ring, so the flush platform still reads as a terrace.
  const wall = new T.Mesh(
    new T.CylinderGeometry(16.2, 16.7, 0.95, 40, 1, true, 1.29, Math.PI * 2 - 0.48),
    std(0xb8935e, 1, 0, { side: T.DoubleSide }),
  );
  wall.position.set(W.x, 0.02, W.z);
  wall.castShadow = true; wall.receiveShadow = true;
  g.add(wall);
  const curb = new T.Mesh(new T.TorusGeometry(11.1, 0.2, 8, 44), MAT.sandstoneDark);
  curb.rotation.x = Math.PI / 2;
  curb.position.set(W.x, 0.1, W.z);
  curb.castShadow = true; curb.receiveShadow = true;
  g.add(curb);
  // Rim stones around the terrace edge.
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + rnd() * 0.12;
    let da = Math.abs(a - 0.524); // stair approach azimuth
    if (da > Math.PI) da = Math.PI * 2 - da;
    if (da < 0.32) continue;
    const s = 0.7 + rnd() * 0.7;
    const stone = new T.Mesh(new T.DodecahedronGeometry(s, 0), MAT.sandstoneDark);
    stone.position.set(W.x + Math.cos(a) * 15.9, 0.55, W.z + Math.sin(a) * 15.9);
    stone.scale.y = 0.65;
    stone.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    stone.castShadow = true; stone.receiveShadow = true;
    g.add(stone);
  }
  // Stairs up the SE approach (toward the spire).
  const stairDir = Math.atan2(0 - W.x, -30 - W.z); // yaw facing the spire
  const stairs = new T.Group();
  for (let i = 0; i < 5; i++) {
    stairs.add(box(5.5, 0.42, 1.7, i % 2 ? MAT.sandstone : MAT.stone,
      0, -0.16 + i * 0.045, 17.5 - i * 1.55));
  }
  for (const sx of [-3.1, 3.1]) {
    stairs.add(beam(V3(sx, 0.05, 18.6), V3(sx, 0.42, 11.6), 0.32, MAT.sandstoneDark, true));
  }
  stairs.position.set(W.x, 0, W.z);
  stairs.rotation.y = stairDir;
  g.add(stairs);

  // Shade canopy NW of the relay with crates and a chart table.
  const canopy = new T.Group();
  for (const sx of [-4, 4]) for (const sz of [-3, 3]) {
    canopy.add(cyl(0.13, 0.16, 3.8, MAT.woodDark, sx, 1.9, sz, 8));
  }
  const roof = box(10.5, 0.16, 8, MAT.canvasOrange, 0, 4.1, 0);
  roof.rotation.z = 0.09;
  const roofStripe = box(10.5, 0.18, 2.2, MAT.canvasCream, 0, 4.14, 0, 0, false);
  roofStripe.rotation.z = 0.09;
  canopy.add(roof, roofStripe);
  crate(-2.8, -1.6, 1.5, 0.3, canopy);
  crate(-2.7, -1.5, 1.0, -0.2, canopy, 1.5);
  barrel(3.1, -1.8, MAT.teal, canopy);
  canopy.add(box(3.4, 0.16, 2, MAT.wood, 1.2, 1.5, 1.2));
  canopy.add(box(3.0, 0.05, 1.7, MAT.cream, 1.2, 1.62, 1.2, 0.15, false));
  for (const sx of [-0.3, 2.7]) for (const sz of [0.4, 2.0]) {
    canopy.add(cyl(0.09, 0.11, 1.5, MAT.woodDark, sx, 0.75, sz, 8, false));
  }
  canopy.position.set(W.x - 15, heightAt(W.x - 15, W.z + 11), W.z + 11);
  canopy.rotation.y = 0.65;
  g.add(canopy);

  // Route flag poles, cairns, sign and cargo around the terrace.
  flagPole(W.x + 19, W.z + 6, 9.5, g);
  flagPole(W.x + 13, W.z - 16, 9.5, g);
  flagPole(W.x - 6, W.z - 20, 9.5, g);
  flagPole(W.x - 20, W.z - 4, 9.5, g, 0x0f766e);
  pennantString(V3(W.x + 19, 8.6, W.z + 6), V3(W.x + 13, 8.6, W.z - 16), 1.6, 10, g);
  const cairn = (x, z) => {
    const c = new T.Group();
    let y = 0;
    for (let i = 0; i < 4; i++) {
      const s = 1.15 - i * 0.24;
      const stone = new T.Mesh(new T.DodecahedronGeometry(s, 0),
        i % 2 ? MAT.sandstone : MAT.sandstoneDark);
      stone.position.set((rnd() - 0.5) * 0.4, y + s * 0.55, (rnd() - 0.5) * 0.4);
      stone.scale.y = 0.72;
      stone.rotation.y = rnd() * 3;
      stone.castShadow = true; stone.receiveShadow = true;
      c.add(stone);
      y += s * 0.95;
    }
    c.position.set(x, heightAt(x, z), z);
    g.add(c);
  };
  cairn(W.x + 22, W.z + 14);
  cairn(W.x + 4, W.z + 24);
  cairn(W.x - 24, W.z + 16);
  signBoard('CANYON ARCH', 'WAYSTATION · RELAY 1', W.x + 17, W.z + 15, 2.25, g, 7.5);
  crate(W.x + 9, W.z + 12, 1.5, 0.5, g);
  barrel(W.x + 11, W.z + 10.5, MAT.rustRed, g);
  const rope = new T.Mesh(new T.TorusGeometry(0.85, 0.28, 8, 20), MAT.cream);
  rope.rotation.x = Math.PI / 2;
  rope.position.set(W.x + 7.5, 0.3, W.z + 14);
  rope.castShadow = true;
  g.add(rope);

  parent.add(g);
  return g;
}

// ---- assembly + animation ---------------------------------------------------
export function buildDistricts() {
  seed = 4242;
  pennants.length = 0;
  const group = new T.Group();
  const anim = { turbines: [], craneLoad: null };
  buildOutpost(group, anim);
  buildBridge(group);
  buildSalvage(group, anim);
  buildWaystation(group);

  function update(t, dt) {
    for (const tb of anim.turbines) tb.blades.rotation.z += dt * tb.speed;
    for (const p of pennants) {
      const wave = Math.sin(t * 3.1 + p.phase) * (p.big ? 0.16 : 0.3);
      p.mesh.rotation.y = p.baseY + wave;
      p.mesh.rotation.x = Math.sin(t * 4.3 + p.phase * 1.7) * 0.12;
    }
    if (anim.craneLoad) {
      anim.craneLoad.rotation.x = Math.sin(t * 0.55) * 0.035;
      anim.craneLoad.rotation.z = Math.sin(t * 0.42 + 1.3) * 0.045;
    }
  }
  return { group, update };
}
