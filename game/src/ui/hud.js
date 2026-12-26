// hud.js — objective card, mode pill, interaction prompt, toasts and the
// discovery log line. Plain DOM over the canvas, updated from worldState.

import { LANDMARKS, SURVEYORS, nearestRelay, questProgress, relayCount, state } from '../gameplay/worldState.js';

const el = (id) => document.getElementById(id);

// Compass strip geometry: 2 px per degree, one label every 45 degrees
// (90 px), three full cycles so the strip can slide either way forever.
const PX_PER_DEG = 2;
const CYCLE_PX = 360 * PX_PER_DEG;
const COMPASS_VIEW_W = 216;

export function buildHud() {
  const pips = el('relay-pips');
  for (let i = 0; i < LANDMARKS.length; i++) pips.appendChild(document.createElement('span'));

  // Build the compass tick strip: N NE E SE S SW W NW, repeated 3x.
  const strip = el('compass-strip');
  const diamond = el('compass-diamond');
  const target = el('compass-target');
  if (strip) {
    const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    let html = '';
    for (let cycle = 0; cycle < 3; cycle++) {
      for (const pt of points) {
        html += `<span${pt.length === 1 ? ' class="cardinal"' : ''}>${pt}</span>`;
      }
    }
    strip.innerHTML = html;
  }
  const wrapDeg = (d) => ((d + 540) % 360) - 180;

  const hud = {
    toast(text, seconds = 2.6) {
      const t = el('toast');
      t.textContent = text;
      t.classList.add('show');
      state.toastUntil = performance.now() / 1000 + seconds;
    },
    discovery(lm) {
      const d = el('discovery');
      d.innerHTML = `<div class="d-name">${lm.name.toUpperCase()}</div>` +
        `<div class="d-coord">DISCOVERED · ${lm.coord}</div>`;
      d.classList.add('show');
      state.discoveryUntil = performance.now() / 1000 + 4.2;
    },
    update(player, promptText) {
      el('relay-count').textContent = `${relayCount()}/6`;
      el('crystal-count').textContent = `${state.crystals}/24`;
      // Quest tracker: the outpost surveyors field quests, live
      // progress from real state, done quests ticked gold.
      const questList = el('quest-list');
      if (questList) {
        const rows = SURVEYORS.slice(0, 3).map((s) => {
          const prog = questProgress(s);
          const done = prog >= s.goal;
          return `<div class="quest-row${done ? ' done' : ''}">` +
            `<span class="q-name">${done ? '✓' : '◆'} ${s.name}</span> — ${s.quest} ` +
            `<span class="q-prog">${prog}/${s.goal}</span></div>`;
        }).join('');
        if (questList.innerHTML !== rows) questList.innerHTML = rows;
      }
      [...pips.children].forEach((pip, i) => pip.classList.toggle('on', state.relays[i]));
      const next = nearestRelay(player.x, player.z);
      el('objective-next').textContent = state.finale
        ? 'The spire is awake — free roam the flats'
        : next
          ? `Next relay — ${next.landmark.name} · ${Math.round(next.dist)} m`
          : 'All relays aligned';
      el('mode-name').textContent = state.mode === 'skiff' ? 'SALT-SKIFF' : 'ON FOOT';
      el('mode-speed').textContent = `${Math.round(state.speedKmh)} km/h`;
      // Compass: bearing from heading vector (sin, cos) in xz, north = -z.
      // Bearing clockwise from north = atan2(east, north) = atan2(sin, -cos).
      if (strip) {
        const bearing = Math.atan2(Math.sin(player.heading), -Math.cos(player.heading)) * 180 / Math.PI;
        const shift = COMPASS_VIEW_W / 2 - CYCLE_PX - 45 - ((bearing + 360) % 360) * PX_PER_DEG; // -45: label centres sit mid-span
        strip.style.transform = `translateX(${shift}px)`;
        if (next && !state.finale) {
          const dx = next.landmark.x - player.x, dz = next.landmark.z - player.z;
          const targetBearing = Math.atan2(dx, -dz) * 180 / Math.PI;
          const rel = wrapDeg(targetBearing - bearing);
          const off = Math.max(-102, Math.min(102, rel * PX_PER_DEG));
          diamond.style.left = `calc(50% + ${off}px)`;
          diamond.style.opacity = Math.abs(rel) > 54 ? '0.35' : '1';
          target.textContent = `◆ ${next.landmark.name} ${Math.round(next.dist)}m`;
        } else {
          diamond.style.opacity = '0';
          target.textContent = state.finale ? '◆ Helios Spire awake' : '◆ All relays aligned';
        }
      }
      const prompt = el('prompt');
      prompt.textContent = promptText || '';
      prompt.classList.toggle('show', Boolean(promptText));
      const now = performance.now() / 1000;
      if (now > state.toastUntil) el('toast').classList.remove('show');
      if (now > state.discoveryUntil) el('discovery').classList.remove('show');
      el('finale-banner').classList.toggle('show', state.finale && now < state.toastUntil + 6);
    },
  };
  return hud;
}
