// worldState.js — the single source of truth for HELIOS FLATS geography and
// progress. Terrain, landmarks, minimap and world map all read these exact
// coordinates, so the chart always matches the world the player crosses.

export const WORLD = {
  radius: 430,            // playable salt pan, metres from the spire
  spire: { x: 0, z: -30, height: 118 },
  spawn: { x: -34, z: 118, heading: -0.32 },
};

// Six relay landmarks ring the spire; each has its own silhouette and biome.
export const LANDMARKS = [
  { id: 'arch',    name: 'Canyon Arch',    x: -238, z: -168, kind: 'arch',    coord: 'N 41.2 · W 118.4' },
  { id: 'wreck',   name: 'Freighter Wreck',x:  252, z: -142, kind: 'wreck',   coord: 'N 41.0 · W 117.6' },
  { id: 'brine',   name: 'Brine Basin',    x:  286, z:   96, kind: 'brine',   coord: 'N 40.6 · W 117.4' },
  { id: 'pillars', name: 'Twin Pillars',   x:   96, z:  288, kind: 'pillars', coord: 'N 40.3 · W 117.9' },
  { id: 'quarry',  name: 'Quarry Terrace', x: -196, z:  238, kind: 'quarry',  coord: 'N 40.4 · W 118.2' },
  { id: 'mast',    name: 'Signal Mast',    x: -304, z:   18, kind: 'mast',    coord: 'N 40.8 · W 118.7' },
];

// Turquoise brine pools scattered on the pan (ellipse radii rx/rz).
export const POOLS = [
  { x: 118, z: 118, rx: 62, rz: 34, rot: 0.5 },
  { x: -128, z: 34, rx: 48, rz: 26, rot: -0.4 },
  { x: 178, z: -38, rx: 40, rz: 22, rot: 0.9 },
  { x: -66, z: -196, rx: 56, rz: 30, rot: 0.2 },
  { x: 36, z: 238, rx: 44, rz: 24, rot: -0.7 },
  { x: -268, z: 142, rx: 38, rz: 20, rot: 0.3 },
  { x: 318, z: 196, rx: 52, rz: 28, rot: 0.6 },
  { x: -352, z: -96, rx: 46, rz: 24, rot: -0.2 },
];

// Red mesa buttes framing the horizon (radius, height, squash).
export const MESAS = [
  { x: -392, z: -268, r: 118, h: 64, s: 0.72 },
  { x: 396, z: -292, r: 132, h: 78, s: 0.66 },
  { x: 452, z: 42, r: 108, h: 56, s: 0.8 },
  { x: -458, z: 96, r: 116, h: 60, s: 0.74 },
  { x: 268, z: 392, r: 124, h: 52, s: 0.7 },
  { x: -252, z: 408, r: 110, h: 48, s: 0.78 },
  { x: 24, z: -448, r: 142, h: 84, s: 0.62 },
  { x: -148, z: -392, r: 76, h: 42, s: 0.8 },
  { x: 188, z: -386, r: 84, h: 46, s: 0.76 },
];

// Built districts dressing the pan (districts.js reads these anchors).
export const DISTRICTS = {
  outpost: { x: 30, z: 182 },                              // Outpost Plaza
  bridge: { from: { x: 58, z: 158 }, to: { x: -2, z: 28 }, deckY: 7 },
  salvage: { x: 260, z: -140 },                            // freighter salvage yard
  waystation: { x: -238, z: -168 },                        // canyon arch terrace
};

// Brutalist ruins and survey props that dress the empty pan.
export const RUINS = [
  { x: 148, z: 196, rot: 0.6 }, { x: -176, z: -64, rot: -0.4 },
  { x: 88, z: -238, rot: 1.1 }, { x: -96, z: 318, rot: 0.2 },
  { x: 348, z: -44, rot: -0.9 },
];

// Twelve named surveyors staff the districts; each carries a field quest
// whose progress reads real game state (relays, crystals, charted pools,
// discovered landmarks), so the quest tracker never lies.
export const SURVEYORS = [
  { name: 'MIRA',  district: 'Outpost Plaza',   quest: 'Chart 3 brine pools',        kind: 'pools',     goal: 3 },
  { name: 'TOMAS', district: 'Outpost Plaza',   quest: 'Gather 8 salt crystals',     kind: 'crystals',  goal: 8 },
  { name: 'INES',  district: 'Outpost Plaza',   quest: 'Align 3 solar relays',       kind: 'relays',    goal: 3 },
  { name: 'BRAM',  district: 'Outpost Plaza',   quest: 'Discover 4 landmarks',       kind: 'discovered', goal: 4 },
  { name: 'SABLE', district: 'Salvage Yard',    quest: 'Gather 16 salt crystals',    kind: 'crystals',  goal: 16 },
  { name: 'ORIN',  district: 'Salvage Yard',    quest: 'Align 4 solar relays',       kind: 'relays',    goal: 4 },
  { name: 'PETRA', district: 'Salvage Yard',    quest: 'Chart 5 brine pools',        kind: 'pools',     goal: 5 },
  { name: 'JUNIPER', district: 'Canyon Waystation', quest: 'Discover 6 landmarks',   kind: 'discovered', goal: 6 },
  { name: 'HALVOR', district: 'Canyon Waystation', quest: 'Align all 6 relays',      kind: 'relays',    goal: 6 },
  { name: 'WREN',  district: 'Spire Plaza',     quest: 'Gather all 24 crystals',     kind: 'crystals',  goal: 24 },
  { name: 'CASPIAN', district: 'Spire Plaza',   quest: 'Chart all 8 brine pools',    kind: 'pools',     goal: 8 },
  { name: 'SOLENE', district: 'Spire Plaza',    quest: 'Wake the Helios Spire',      kind: 'relays',    goal: 6 },
];

// 24 glowing salt crystals scattered along routes and district edges.
export const CRYSTALS = [
  [48, 168], [72, 140], [96, 176], [20, 150], [-12, 128], [-58, 96],
  [-118, 58], [-178, -18], [-214, -96], [-206, -196], [-128, -196],
  [-38, -158], [52, -178], [142, -132], [206, -96], [232, -168],
  [262, -64], [252, 34], [206, 116], [140, 196], [84, 248], [8, 268],
  [-92, 252], [-168, 196],
].map(([x, z]) => ({ x, z }));

export const state = {
  mode: 'foot',                 // 'foot' | 'skiff'
  relays: LANDMARKS.map(() => false),
  discovered: new Set(),
  crystals: 0,
  crystalsTaken: new Set(),
  poolsCharted: new Set(),
  finale: false,
  mapOpen: false,
  speedKmh: 0,
  toastUntil: 0,
  discoveryUntil: 0,
};

export function questProgress(surveyor) {
  const raw = {
    relays: relayCount(),
    crystals: state.crystals,
    pools: state.poolsCharted.size,
    discovered: state.discovered.size,
  }[surveyor.kind] ?? 0;
  return Math.min(raw, surveyor.goal);
}

export function relayCount() {
  return state.relays.filter(Boolean).length;
}

export function nearestRelay(x, z) {
  let best = null;
  LANDMARKS.forEach((lm, i) => {
    if (state.relays[i]) return;
    const d = Math.hypot(lm.x - x, lm.z - z);
    if (!best || d < best.dist) best = { index: i, landmark: lm, dist: d };
  });
  return best;
}

export function activateRelay(index) {
  if (state.relays[index]) return false;
  state.relays[index] = true;
  if (relayCount() === LANDMARKS.length) state.finale = true;
  return true;
}
