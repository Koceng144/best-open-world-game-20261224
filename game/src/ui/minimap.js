// minimap.js — the survey chart, rendered live from worldState coordinates:
// salt pan, brine pools, mesa silhouettes, the rail ring and spokes, relay
// diamonds with golden beams, and the player's heading arrow. The world map
// reuses this painter at full size so both charts always agree.

import { LANDMARKS, MESAS, POOLS, WORLD, nearestRelay, state } from '../gameplay/worldState.js';
import { railLoopPoints, railSpokes } from '../gameplay/routes.js';

export function drawChart(ctx, w, h, player, opts = {}) {
  const scale = Math.min(w, h) / (WORLD.radius * (opts.big ? 2.55 : 2.35));
  const cx = w / 2 + (opts.big ? 46 : 0), cy = h / 2 - WORLD.spire.z * scale * 0.35;
  const X = (x) => cx + x * scale;
  const Y = (z) => cy + (z - WORLD.spire.z) * scale;
  const big = opts.big === true;

  // Parchment ground with faint survey grid.
  ctx.fillStyle = '#fdf6e0';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(180,150,95,0.28)';
  ctx.lineWidth = 1;
  const grid = 100 * scale;
  for (let gx = cx % grid; gx < w; gx += grid) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
  for (let gy = cy % grid; gy < h; gy += grid) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

  // Salt pan disc.
  ctx.fillStyle = '#f7efD8';
  ctx.beginPath();
  ctx.arc(X(0), Y(0), WORLD.radius * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = big ? 3 : 2;
  ctx.stroke();

  // Mesas as angular faceted polygons (matching the cliff silhouettes),
  // with a smaller offset inner contour — never concentric ovals.
  const mesaPoly = (m, f, seedOff) => {
    const N = 11;
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + seedOff;
      const h = Math.sin(m.x * 12.9 + i * 78.2 + seedOff * 40) * 43758.5;
      const wob = 0.78 + (h - Math.floor(h)) * 0.42;
      const px = X(m.x + Math.cos(a) * m.r * f * wob);
      const py = Y(m.z + Math.sin(a) * m.r * f * wob * m.s);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };
  for (const m of MESAS) {
    // Wobbly elevation contours ringing the mesa foot (survey style).
    for (const [f, alpha] of [[1.42, 0.32], [1.24, 0.45], [1.08, 0.6]]) {
      mesaPoly(m, f, 0.3 + f);
      ctx.strokeStyle = `rgba(150,84,40,${alpha})`;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(194,94,51,0.85)';
    mesaPoly(m, 0.92, 0.3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,48,20,0.95)';
    ctx.lineWidth = big ? 2 : 1.4;
    ctx.stroke();
    // Inner contour steps climbing to the mesa top.
    for (const f of [0.74, 0.38]) {
      mesaPoly(m, f, 1.15 + f);
      ctx.strokeStyle = 'rgba(120,48,20,0.55)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(224,162,102,0.75)';
    mesaPoly(m, 0.52, 1.15);
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,62,30,0.8)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Brine pools with wobbly shore contours stepping out onto the salt.
  const shorePath = (p, f, seed) => {
    ctx.beginPath();
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const wob = f * (1 + Math.sin(a * 3 + seed) * 0.045 + Math.sin(a * 5 + seed * 2) * 0.03);
      const lx = Math.cos(a) * p.rx * wob, lz = Math.sin(a) * p.rz * wob;
      const ca = Math.cos(-p.rot), sa = Math.sin(-p.rot);
      const px = X(p.x) + (lx * ca - lz * sa) * scale;
      const py = Y(p.z) + (lx * sa + lz * ca) * scale;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };
  for (const p of POOLS) {
    for (const [f, alpha] of [[1.34, 0.3], [1.17, 0.5]]) {
      shorePath(p, f, p.x * 0.13 + f * 7);
      ctx.strokeStyle = `rgba(15,118,110,${alpha})`;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.fillStyle = '#14b8a6';
    ctx.beginPath();
    ctx.ellipse(X(p.x), Y(p.z), p.rx * scale, p.rz * scale, -p.rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    shorePath(p, 0.72, p.z * 0.11);
    ctx.strokeStyle = 'rgba(6,78,59,0.45)';
    ctx.stroke();
  }

  // Rail ring and spokes.
  ctx.strokeStyle = '#8a5a38';
  ctx.lineWidth = big ? 3.4 : 2.2;
  ctx.setLineDash([7, 5]);
  const loop = railLoopPoints();
  ctx.beginPath();
  loop.forEach((p, i) => { if (i === 0) ctx.moveTo(X(p.x), Y(p.z)); else ctx.lineTo(X(p.x), Y(p.z)); });
  ctx.closePath();
  ctx.stroke();
  ctx.lineWidth = big ? 2.2 : 1.4;
  for (const [a, b] of railSpokes()) {
    ctx.beginPath(); ctx.moveTo(X(a.x), Y(a.z)); ctx.lineTo(X(b.x), Y(b.z)); ctx.stroke();
  }
  ctx.setLineDash([]);

  // Trestle bridge: twin deck lines with cross-tie ticks, (58,158)->(-2,28).
  {
    const ax = X(58), ay = Y(158), bx = X(-2), by = Y(28);
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    const nx = -uy, ny = ux; // deck normal
    const half = big ? 4.2 : 2.8;
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = big ? 2.6 : 1.8;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(ax + nx * half * sgn, ay + ny * half * sgn);
      ctx.lineTo(bx + nx * half * sgn, by + ny * half * sgn);
      ctx.stroke();
    }
    ctx.lineWidth = big ? 2 : 1.4;
    const ties = Math.floor(len / (big ? 13 : 9));
    for (let i = 0; i <= ties; i++) {
      const t = i / ties, px = ax + dx * t, py = ay + dy * t;
      ctx.beginPath();
      ctx.moveTo(px - nx * (half + 2.4), py - ny * (half + 2.4));
      ctx.lineTo(px + nx * (half + 2.4), py + ny * (half + 2.4));
      ctx.stroke();
    }
    if (big) {
      ctx.save();
      // Label sits toward the Outpost end of the bridge (t=0.7 from the
      // spire end) so it clears the HELIOS GLASS SPIRE label entirely.
      ctx.translate(bx + (ax - bx) * 0.62 + nx * 58, by + (ay - by) * 0.62 + ny * 58);
      let ang = Math.atan2(dy, dx);
      if (ang > Math.PI / 2 || ang < -Math.PI / 2) ang += Math.PI;
      ctx.rotate(ang);
      ctx.font = '900 14px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(253,246,224,0.96)';
      ctx.lineWidth = 6; ctx.lineJoin = 'round';
      ctx.strokeText('TRESTLE BRIDGE', 0, 0);
      ctx.fillStyle = '#6b4423';
      ctx.fillText('TRESTLE BRIDGE', 0, 0);
      ctx.restore();
    }
  }

  // Outpost plaza at (30,182): ringed plaza icon with a gold block centre.
  {
    const ox = X(30), oy = Y(182), r = big ? 13 : 8.5;
    ctx.fillStyle = '#fff7dd';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(ox, oy, r * 0.62, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(146,64,14,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.save();
    ctx.translate(ox, oy); ctx.rotate(Math.PI / 4);
    const q = r * 0.42;
    ctx.fillRect(-q, -q, q * 2, q * 2);
    ctx.restore();
    if (big) {
      ctx.font = '900 16px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(253,246,224,0.96)';
      ctx.lineWidth = 6; ctx.lineJoin = 'round';
      // Offset left/down so the label clears the red player arrow.
      ctx.strokeText('OUTPOST PLAZA', ox - 44, oy + r + 26);
      ctx.fillStyle = '#92400e';
      ctx.fillText('OUTPOST PLAZA', ox - 44, oy + r + 26);
    }
  }

  // Golden beams from aligned relays to the spire.
  LANDMARKS.forEach((lm, i) => {
    if (!state.relays[i]) return;
    ctx.strokeStyle = 'rgba(245,158,11,0.95)';
    ctx.lineWidth = big ? 4.5 : 3;
    ctx.beginPath();
    ctx.moveTo(X(lm.x), Y(lm.z));
    ctx.lineTo(X(WORLD.spire.x), Y(WORLD.spire.z));
    ctx.stroke();
  });

  // Route line to the nearest unaligned relay.
  const next = nearestRelay(player.x, player.z);
  if (next) {
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = big ? 3.6 : 2.4;
    ctx.setLineDash([2, 7]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(X(player.x), Y(player.z));
    ctx.lineTo(X(next.landmark.x), Y(next.landmark.z));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Relay diamonds and names.
  ctx.textAlign = 'center';
  LANDMARKS.forEach((lm, i) => {
    const x = X(lm.x), y = Y(lm.z), r = big ? 13 : 8;
    ctx.fillStyle = state.relays[i] ? '#f59e0b' : '#ffffff';
    ctx.strokeStyle = '#21303a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (state.relays[i]) {
      ctx.fillStyle = '#fff7dd';
      ctx.beginPath(); ctx.arc(x, y, r * 0.34, 0, Math.PI * 2); ctx.fill();
    }
    if (big) {
      ctx.font = '900 19px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#21303a';
      ctx.strokeStyle = 'rgba(253,246,224,0.96)';
      ctx.lineWidth = 7;
      ctx.lineJoin = 'round';
      const label = lm.name.toUpperCase();
      const off = { brine: [64, -4], pillars: [0, 34], quarry: [-10, -24], mast: [8, -24] }[lm.id] || [0, -22];
      ctx.strokeText(label, x + off[0], y + off[1]);
      ctx.fillText(label, x + off[0], y + off[1]);
      // District sub-labels: the salvage sprawl around the wreck and the
      // waystation camped under the arch.
      const district = { wreck: 'SALVAGE YARD', arch: 'WAYSTATION' }[lm.id];
      if (district) {
        ctx.font = '800 13.5px "Trebuchet MS", sans-serif';
        ctx.lineWidth = 5;
        ctx.strokeText(district, x, y + r + 20);
        ctx.fillStyle = '#8a5a12';
        ctx.fillText(district, x, y + r + 20);
      }
    }
  });

  // The spire: gold star at the centre of the chart.
  const sx = X(WORLD.spire.x), sy = Y(WORLD.spire.z), sr = big ? 17 : 11;
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const rr = i % 2 ? sr * 0.45 : sr;
    const px = sx + Math.cos(a) * rr, py = sy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  if (big) {
    ctx.font = '900 21px "Trebuchet MS", sans-serif';
    ctx.strokeStyle = 'rgba(253,246,224,0.96)';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.strokeText('HELIOS GLASS SPIRE', sx, sy + sr + 24);
    ctx.fillStyle = '#92400e';
    ctx.fillText('HELIOS GLASS SPIRE', sx, sy + sr + 24);
  }

  // Player arrow.
  const px = X(player.x), py = Y(player.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(Math.atan2(Math.sin(player.heading), -Math.cos(player.heading)) + Math.PI);
  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  const pr = big ? 14 : 9;
  ctx.beginPath();
  ctx.moveTo(0, -pr); ctx.lineTo(pr * 0.72, pr * 0.8); ctx.lineTo(0, pr * 0.38); ctx.lineTo(-pr * 0.72, pr * 0.8);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();

  // North mark.
  ctx.fillStyle = '#21303a';
  ctx.font = `900 ${big ? 22 : 15}px "Trebuchet MS", sans-serif`;
  ctx.fillText('N', w - (big ? 34 : 20), big ? 38 : 24);
  ctx.beginPath();
  ctx.moveTo(w - (big ? 34 : 20), big ? 48 : 30);
  ctx.lineTo(w - (big ? 27 : 15), big ? 66 : 42);
  ctx.lineTo(w - (big ? 41 : 25), big ? 66 : 42);
  ctx.closePath(); ctx.fill();
}

export function buildMinimap(player) {
  const canvas = document.getElementById('minimap');
  const ctx = canvas.getContext('2d');
  return {
    draw() { drawChart(ctx, canvas.width, canvas.height, player); },
  };
}
