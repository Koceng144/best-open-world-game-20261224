// worldMap.js — fullscreen topographic survey chart (M): the same painter as
// the minimap, plus title block, legend, relay ledger and route summary.

import { LANDMARKS, relayCount, state } from '../gameplay/worldState.js';
import { drawChart } from './minimap.js';

export function buildWorldMap(player) {
  const overlay = document.getElementById('map-overlay');
  const canvas = document.getElementById('world-map');
  const ctx = canvas.getContext('2d');

  function draw() {
    drawChart(ctx, canvas.width, canvas.height, player, { big: true });
    const w = canvas.width, h = canvas.height;

    // Title block, top-left.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,252,240,0.94)';
    ctx.strokeStyle = '#21303a';
    ctx.lineWidth = 2.5;
    ctx.fillRect(22, 22, 470, 104);
    ctx.strokeRect(22, 22, 470, 104);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(22, 22, 470, 8);
    ctx.fillStyle = '#17303e';
    ctx.font = '900 40px "Trebuchet MS", sans-serif';
    ctx.fillText('HELIOS FLATS', 42, 76);
    ctx.font = '800 16px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#8a5a12';
    ctx.fillText('SALT PAN SURVEY · SIX SOLAR RELAYS', 42, 104);

    // Relay ledger, bottom-left.
    const ly = h - 22 - (LANDMARKS.length * 27 + 52);
    ctx.fillStyle = 'rgba(23,48,62,0.92)';
    ctx.fillRect(22, ly, 372, LANDMARKS.length * 27 + 52);
    ctx.strokeStyle = '#facc15';
    ctx.strokeRect(22, ly, 372, LANDMARKS.length * 27 + 52);
    ctx.fillStyle = '#facc15';
    ctx.font = '900 19px "Trebuchet MS", sans-serif';
    ctx.fillText(`SOLAR RELAYS  ${relayCount()}/6`, 42, ly + 32);
    LANDMARKS.forEach((lm, i) => {
      const y = ly + 62 + i * 27;
      ctx.fillStyle = state.relays[i] ? '#f59e0b' : '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(52, y - 8); ctx.lineTo(60, y); ctx.lineTo(52, y + 8); ctx.lineTo(44, y);
      ctx.closePath(); ctx.fill();
      ctx.font = '800 16.5px "Trebuchet MS", sans-serif';
      ctx.fillStyle = state.relays[i] ? '#fde68a' : '#cbd5e1';
      ctx.fillText(lm.name, 72, y + 6);
      ctx.textAlign = 'right';
      ctx.fillText(state.relays[i] ? 'ALIGNED' : 'DARK', 374, y + 6);
      ctx.textAlign = 'left';
    });

    // Legend, bottom-right.
    const lx = w - 322, ly2 = h - 212;
    ctx.fillStyle = 'rgba(255,252,240,0.94)';
    ctx.strokeStyle = '#21303a';
    ctx.fillRect(lx, ly2, 300, 190);
    ctx.strokeRect(lx, ly2, 300, 190);
    ctx.fillStyle = '#17303e';
    ctx.font = '900 17px "Trebuchet MS", sans-serif';
    ctx.fillText('LEGEND', lx + 18, ly2 + 30);
    const rows = [
      ['#14b8a6', 'brine pool — slow crossing'],
      ['#c25e33', 'red mesa butte'],
      ['#8a5a38', 'survey railway ring'],
      ['#dc2626', 'route to next relay'],
      ['#f59e0b', 'aligned relay beam'],
      ['#6b4423', 'trestle bridge crossing'],
      ['#f59e0b', 'outpost plaza'],
    ];
    rows.forEach(([col, label], i) => {
      const y = ly2 + 54 + i * 19;
      ctx.fillStyle = col;
      ctx.fillRect(lx + 18, y - 9, 26, 11);
      ctx.fillStyle = '#334155';
      ctx.font = '700 15px "Trebuchet MS", sans-serif';
      ctx.fillText(label, lx + 56, y + 2);
    });
  }

  return {
    draw,
    toggle(force) {
      state.mapOpen = force !== undefined ? force : !state.mapOpen;
      overlay.classList.toggle('show', state.mapOpen);
      document.getElementById('hud').style.visibility = state.mapOpen ? 'hidden' : 'visible';
      if (state.mapOpen) draw();
    },
  };
}
