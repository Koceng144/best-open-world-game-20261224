// hud.js — objective card, mode pill, interaction prompt, toasts and the
// discovery log line. Plain DOM over the canvas, updated from worldState.

import { LANDMARKS, nearestRelay, relayCount, state } from '../gameplay/worldState.js';

const el = (id) => document.getElementById(id);

export function buildHud() {
  const pips = el('relay-pips');
  for (let i = 0; i < LANDMARKS.length; i++) pips.appendChild(document.createElement('span'));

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
      [...pips.children].forEach((pip, i) => pip.classList.toggle('on', state.relays[i]));
      const next = nearestRelay(player.x, player.z);
      el('objective-next').textContent = state.finale
        ? 'The spire is awake — free roam the flats'
        : next
          ? `Next relay — ${next.landmark.name} · ${Math.round(next.dist)} m`
          : 'All relays aligned';
      el('mode-name').textContent = state.mode === 'skiff' ? 'SALT-SKIFF' : 'ON FOOT';
      el('mode-speed').textContent = `${Math.round(state.speedKmh)} km/h`;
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
