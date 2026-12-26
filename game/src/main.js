// main.js — HELIOS FLATS entry point: builds the world, runs the loop and
// wires input to the explorer, the salt-skiff, relay alignment, discovery
// log, HUD, charts and procedural audio. Screenshot poses (?shot=cover |
// drive | relay | map) stage real gameplay states for the dossier renders.

import { LANDMARKS, POOLS, WORLD, activateRelay, relayCount, state } from './gameplay/worldState.js';
import { buildRoutes } from './gameplay/routes.js';
import { discoverPing, finaleChord, relayChime, startAudio, updateAudio } from './gameplay/audio.js';
import { buildSky } from './world/sky.js';
import { buildTerrain, heightAt, surfaceAt } from './world/terrain.js';
import { buildDistricts } from './world/districts.js';
import { buildLife } from './world/life.js';
import { buildLandmarks, buildSpire } from './world/landmarks.js';
import { buildProps } from './world/props.js';
import { animateCharacter, buildCharacter } from './player/character.js';
import { buildSkiff, buildWake } from './player/vehicle.js';
import { buildCameraRig } from './player/camera.js';
import { buildHud } from './ui/hud.js';
import { buildMinimap } from './ui/minimap.js';
import { buildWorldMap } from './ui/worldMap.js';

const T = window.THREE;
const canvas = document.getElementById('scene');
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight));

const scene = new T.Scene();
const sky = buildSky(scene);
const terrain = buildTerrain();
scene.add(terrain);
const spire = buildSpire();
scene.add(spire.group);
const { group: landmarkGroup, relays } = buildLandmarks(spire.tip);
scene.add(landmarkGroup);
scene.add(buildRoutes());
const districts = buildDistricts();
scene.add(districts.group);
const props = buildProps();
scene.add(props.group);
const life = buildLife();
scene.add(life.group);

const explorer = buildCharacter();
const skiff = buildSkiff();
const wake = buildWake();
scene.add(explorer.group, skiff.group, wake.points);

const player = {
  x: WORLD.spawn.x, z: WORLD.spawn.z, heading: WORLD.spawn.heading,
  vx: 0, vz: 0, bob: 0,
};
const skiffState = { x: WORLD.spawn.x + 7, z: WORLD.spawn.z + 3, heading: WORLD.spawn.heading, speed: 0 };

const rig = buildCameraRig(canvas);
const hud = buildHud();
const minimap = buildMinimap(player);
const worldMap = buildWorldMap(player);

const keys = new Set();
addEventListener('keydown', (ev) => {
  startAudio();
  const k = ev.key.toLowerCase();
  if (k === 'm' && !ev.repeat) worldMap.toggle();
  if (k === 'e' && !ev.repeat) toggleSkiff();
  if (k === 'f' && !ev.repeat) tryAlign();
  keys.add(k);
  if (['arrowup', 'arrowdown', ' '].includes(k)) ev.preventDefault();
});
addEventListener('keyup', (ev) => keys.delete(ev.key.toLowerCase()));
canvas.addEventListener('pointerdown', startAudio);

function toggleSkiff() {
  if (state.mode === 'foot') {
    if (Math.hypot(player.x - skiffState.x, player.z - skiffState.z) > 11) {
      hud.toast('THE SALT-SKIFF IS TOO FAR — FOLLOW THE RAILS BACK');
      return;
    }
    state.mode = 'skiff';
    player.heading = skiffState.heading;
    hud.toast('SALT-SKIFF — SHIFT TO BOOST ON FLAT SALT');
  } else {
    state.mode = 'foot';
    player.x = skiffState.x + Math.cos(skiffState.heading) * 4.5;
    player.z = skiffState.z - Math.sin(skiffState.heading) * 4.5;
    player.vx = player.vz = 0;
  }
}

function nearestConsole() {
  let best = null;
  relays.forEach((relay, i) => {
    const d = Math.hypot(player.x - relay.consolePos.x, player.z - relay.consolePos.z);
    if (!best || d < best.dist) best = { index: i, dist: d };
  });
  return best;
}

function setRelayVisual(i) {
  const relay = relays[i];
  relay.beam.visible = true;
  relay.beamCore.visible = true;
  relay.beamGlow.visible = true;
  relay.beacon.visible = false;
  relay.feed.material.color.set(0xffd34d);
  relay.screen.material.color.set(0xfacc15);
  // Swing the dish to face the spire.
  const lm = LANDMARKS[i];
  relay.dishPivot.rotation.y = Math.atan2(WORLD.spire.x - lm.x, WORLD.spire.z - lm.z);
  relay.dishPivot.rotation.x = -0.42;
}

function tryAlign() {
  if (state.mode !== 'foot') return;
  const near = nearestConsole();
  if (!near || near.dist > 10 || state.relays[near.index]) return;
  activateRelay(near.index);
  setRelayVisual(near.index);
  relayChime(relayCount());
  if (state.finale) {
    finaleChord();
    hud.toast('SIX RELAYS ALIGNED — THE HELIOS SPIRE AWAKES', 7);
  } else {
    hud.toast(`${LANDMARKS[near.index].name.toUpperCase()} ALIGNED · ${relayCount()}/6`, 3.2);
  }
}

function clampToPan(p) {
  const dx = p.x - WORLD.spire.x, dz = p.z - WORLD.spire.z;
  const d = Math.hypot(dx, dz);
  const max = WORLD.radius - 6;
  if (d > max) {
    p.x = WORLD.spire.x + dx / d * max;
    p.z = WORLD.spire.z + dz / d * max;
  }
  // Keep the plaza itself walkable but the prism solid.
  if (d < 13) {
    p.x = WORLD.spire.x + dx / (d || 1) * 13;
    p.z = WORLD.spire.z + dz / (d || 1) * 13;
  }
}

function stepFoot(dt) {
  const fwd = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
  const side = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  const run = keys.has('shift') ? 1.75 : 1;
  const speed = 11.5 * run * (surfaceAt(player.x, player.z) === 'brine' ? 0.62 : 1);
  const sin = Math.sin(rig.yaw), cos = Math.cos(rig.yaw);
  let mx = (sin * fwd + cos * side), mz = (cos * fwd - sin * side);
  const len = Math.hypot(mx, mz);
  if (len > 0) {
    mx /= len; mz /= len;
    player.heading = Math.atan2(mx, mz);
    player.x += mx * speed * dt;
    player.z += mz * speed * dt;
    player.bob += dt * speed * 1.35;
    state.speedKmh = speed * 3.6;
  } else {
    state.speedKmh *= Math.max(0, 1 - dt * 8);
  }
  clampToPan(player);
}

function stepSkiff(dt) {
  const throttle = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
  const steer = (keys.has('a') || keys.has('arrowleft') ? 1 : 0) - (keys.has('d') || keys.has('arrowright') ? 1 : 0);
  const surface = surfaceAt(skiffState.x, skiffState.z);
  const boost = keys.has('shift') && surface === 'salt' ? 1.65 : 1;
  const topSpeed = 34 * boost * (surface === 'brine' ? 0.45 : 1);
  const accel = throttle > 0 ? 17 : throttle < 0 ? 22 : 7;
  const target = throttle >= 0 ? topSpeed * throttle : -9;
  skiffState.speed += T.MathUtils.clamp(target - skiffState.speed, -accel * dt, accel * dt);
  skiffState.heading += steer * dt * (0.55 + Math.min(0.75, Math.abs(skiffState.speed) * 0.02))
    * (skiffState.speed < 0 ? -1 : 1);
  skiffState.x += Math.sin(skiffState.heading) * skiffState.speed * dt;
  skiffState.z += Math.cos(skiffState.heading) * skiffState.speed * dt;
  clampToPan(skiffState);
  player.x = skiffState.x;
  player.z = skiffState.z;
  player.heading = skiffState.heading;
  state.speedKmh = Math.abs(skiffState.speed) * 3.6;
  if (Math.abs(skiffState.speed) > 6) {
    wake.emit(
      skiffState.x - Math.sin(skiffState.heading) * 7,
      0.5,
      skiffState.z - Math.cos(skiffState.heading) * 7,
      3.4);
  }
  return steer;
}

function checkDiscovery() {
  POOLS.forEach((pool, i) => {
    if (state.poolsCharted.has(i)) return;
    if (Math.hypot(player.x - pool.x, player.z - pool.z) < pool.rx + 26) {
      state.poolsCharted.add(i);
    }
  });
  LANDMARKS.forEach((lm) => {
    if (state.discovered.has(lm.id)) return;
    if (Math.hypot(player.x - lm.x, player.z - lm.z) < 78) {
      state.discovered.add(lm.id);
      hud.discovery(lm);
      discoverPing();
    }
  });
}

// ---- Screenshot staging: real gameplay states, posed for the dossier. ------
function stageShot(name) {
  const activate = (ids) => ids.forEach((id) => {
    const i = LANDMARKS.findIndex((lm) => lm.id === id);
    activateRelay(i);
    setRelayVisual(i);
    state.discovered.add(id);
  });
  if (name === 'cover') {
    // Outpost Boardwalk golden hour: hero + skiff foreground, NPC/tents/
    // turbines, brine + trestle bridge mid, spire megastructure with
    // three thick gold beams, layered mountains behind.
    activate(['arch', 'wreck', 'brine']);
    life.presetCrystals(7);
    state.poolsCharted.add(0); state.poolsCharted.add(4);
    // Hero whole in right foreground three-quarter to camera, skiff raised
    // on salt beside dock with full hull profile; NPCs read in midground.
    player.x = 63; player.z = 207; player.heading = 2.65;
    skiffState.x = 75; skiffState.z = 198; skiffState.heading = 1.15;
    rig.pin(new T.Vector3(93, 7, 233), new T.Vector3(-4, 32, -46));
    hud.discovery({ name: 'Outpost Plaza', coord: 'TRESTLE BRIDGE · BRINE BASIN' });
    hud.toast('OUTPOST PLAZA · 3/6 ALIGNED', 30);
  } else if (name === 'drive') {
    // Boost beside the trestle bridge toward the Freighter Salvage Yard.
    activate(['arch', 'brine', 'pillars']);
    life.presetCrystals(11);
    state.poolsCharted.add(0); state.poolsCharted.add(2); state.poolsCharted.add(4);
    state.mode = 'skiff';
    skiffState.x = 188; skiffState.z = -72; skiffState.heading = 2.28; skiffState.speed = 33;
    player.x = skiffState.x; player.z = skiffState.z; player.heading = skiffState.heading;
    state.speedKmh = 119;
    for (let i = 0; i < 18; i++) {
      wake.emit(skiffState.x - Math.sin(skiffState.heading) * (7 + i * 1.35) + Math.sin(i * 7.3) * 2.2,
        0.6 + (i % 5) * 0.35, skiffState.z - Math.cos(skiffState.heading) * (7 + i * 1.35) + Math.cos(i * 5.1) * 2.2, 4.2);
    }
    rig.pin(new T.Vector3(166, 5.5, -42), new T.Vector3(246, 18, -136));
    hud.toast('SALT-SKIFF BOOST — 119 KM/H TO THE SALVAGE YARD', 30);
    hud.discovery(LANDMARKS[1]);
  } else if (name === 'relay') {
    // Canyon Arch Waystation platform beside the just-aligned dish,
    // beam firing across the flats to the spire.
    activate(['arch', 'wreck', 'brine']);
    life.presetCrystals(9);
    state.poolsCharted.add(3); state.poolsCharted.add(7);
    const lm = LANDMARKS[0];
    player.x = lm.x + 15; player.z = lm.z + 19; player.heading = -2.2;
    skiffState.x = lm.x + 30; skiffState.z = lm.z + 26; skiffState.heading = -2.4;
    rig.pin(new T.Vector3(lm.x + 38, 10, lm.z + 44), new T.Vector3(lm.x - 20, 26, lm.z - 30));
    hud.toast('CANYON ARCH ALIGNED · 3/6', 30);
    hud.discovery(lm);
  } else if (name === 'map') {
    activate(['arch', 'wreck', 'brine']);
    life.presetCrystals(7);
    player.x = 64; player.z = 204; player.heading = 2.25;
    skiffState.x = 75; skiffState.z = 197; skiffState.heading = 0.9;
    rig.pin(new T.Vector3(84, 5.5, 224), new T.Vector3(-8, 38, -50));
    worldMap.toggle(true);
  }
  if (name) {
    state.toastUntil = performance.now() / 1000 + 60;
    state.discoveryUntil = performance.now() / 1000 + 60;
  }
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
else hud.toast('ALIGN SIX SOLAR RELAYS — PRESS E FOR THE SKIFF', 5);

// ---- Main loop --------------------------------------------------------------
const clock = new T.Clock();
let elapsed = 0;
let frame = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  frame++;

  let steer = 0;
  if (!state.mapOpen && !rig.locked) {
    if (state.mode === 'skiff') steer = stepSkiff(dt);
    else stepFoot(dt);
    checkDiscovery();
  }

  // Explorer + skiff transforms.
  const riding = state.mode === 'skiff';
  if (riding) {
    explorer.group.position.set(skiffState.x, heightAt(skiffState.x, skiffState.z) + 2.55, skiffState.z);
    explorer.group.rotation.y = skiffState.heading;
  } else {
    const bobY = Math.abs(Math.sin(player.bob)) * 0.16;
    explorer.group.position.set(player.x, heightAt(player.x, player.z) + bobY, player.z);
    explorer.group.rotation.y = player.heading;
  }
  animateCharacter(explorer, elapsed, state.speedKmh / 3.6, riding);

  const hover = 0.55 + Math.sin(elapsed * 2.1) * 0.14;
  skiff.group.position.set(skiffState.x, heightAt(skiffState.x, skiffState.z) + hover, skiffState.z);
  skiff.group.rotation.y = skiffState.heading;
  skiff.group.rotation.z = THREE.MathUtils.lerp(skiff.group.rotation.z, steer * 0.16, 0.08);
  skiff.group.rotation.x = THREE.MathUtils.lerp(
    skiff.group.rotation.x, riding ? -Math.min(0.09, Math.abs(skiffState.speed) * 0.002) : 0, 0.06);
  const flameScale = riding ? 0.55 + Math.abs(skiffState.speed) / 34 : 0.3;
  skiff.flames.forEach((f, i) => {
    f.scale.set(1, flameScale * (0.9 + Math.sin(elapsed * 31 + i * 2) * 0.14), 1);
  });

  // Beams pulse; idle beacons breathe; the spire crown turns.
  relays.forEach((relay, i) => {
    if (state.relays[i]) {
      relay.beam.material.opacity = 0.40 + Math.sin(elapsed * 3.4 + i) * 0.05;
      relay.beamCore.material.opacity = 0.88 + Math.sin(elapsed * 4.1 + i) * 0.1;
      const gs = 7 + Math.sin(elapsed * 3.4 + i) * 1.0;
      relay.beamGlow.scale.set(gs, gs, 1);
      relay.dishPivot.rotation.y += Math.sin(elapsed * 0.7 + i) * 0.0004;
    } else {
      relay.beacon.material.opacity = 0.2 + Math.sin(elapsed * 2.2 + i * 1.3) * 0.12;
    }
  });
  spire.crown.rotation.y = elapsed * 0.5;
  spire.glow.material.opacity = state.finale ? 1 : 0.55 + Math.sin(elapsed * 1.8) * 0.12;
  if (state.finale) {
    spire.pillar.material.opacity = Math.min(0.5, spire.pillar.material.opacity + dt * 0.12);
  }

  // Wind-blown dust and clouds.
  districts.update(elapsed, dt);
  life.update(elapsed, dt, rig.locked ? null : player, (n) => {
    hud.toast(`SALT CRYSTAL ◆ ${n}/24`, 1.8);
  });
  terrain.userData.waters.forEach((m) => { m.uniforms.uTime.value = elapsed; });
  props.dust.rotation.y = elapsed * 0.004;
  props.dust.position.x = Math.sin(elapsed * 0.05) * 9;
  sky.clouds.rotation.y = elapsed * 0.0016;

  // Shadow camera follows the action.
  sky.sunLight.position.set(player.x + sky.sunDir.x * 420, sky.sunDir.y * 420 + 40, player.z + sky.sunDir.z * 420);
  sky.sunLight.target.position.set(player.x, 0, player.z);

  if (!rig.locked) {
    rig.update(new T.Vector3(player.x, 2, player.z), state.speedKmh, dt);
  }

  // Prompt + HUD + charts.
  let prompt = '';
  if (!rig.locked) {
    if (state.mode === 'foot') {
      const near = nearestConsole();
      if (near && near.dist < 10 && !state.relays[near.index]) {
        prompt = `F — ALIGN ${LANDMARKS[near.index].name.toUpperCase()} RELAY`;
      } else if (Math.hypot(player.x - skiffState.x, player.z - skiffState.z) < 11) {
        prompt = 'E — RIDE THE SALT-SKIFF';
      }
    } else {
      prompt = '';
    }
  }
  hud.update(player, prompt);
  if (frame % 3 === 0) minimap.draw();
  if (state.mapOpen && frame % 6 === 0) worldMap.draw();
  updateAudio(state.speedKmh, riding);

  renderer.render(scene, rig.camera);
}
animate();
