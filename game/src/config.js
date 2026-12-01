// Every tuning number and colour for Pasar Malam Rush, in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, roadLeft: 220, roadRight: 1060, floorY: 680 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const RIDER = {
  width: 46,
  height: 64,
  speed: 430,
  dashSpeed: 980,
  dashTime: 0.22,
  dashCooldown: 1.6,
  invulnerable: 1.6,
  startX: 640,
  startY: 560,
};

export const LIVES = 3;

/** One wave lasts this long; the wave counter then steps up and the pattern changes. */
export const WAVE = { seconds: 25, count: 6, clearBonus: 100 };

export const SCROLL = { base: 230, perWave: 26 };

export const OBSTACLE = {
  cartWidth: 92,
  cartHeight: 54,
  becakWidth: 56,
  becakHeight: 70,
  personRadius: 15,
  truckWidth: 190,
  truckHeight: 120,
  puddleRadius: 46,
  speedJitter: 55,
};

export const PARCEL = { size: 30, points: 10, interval: 1.15, intervalJitter: 0.7 };
export const KOPI = { size: 30, interval: 9, shieldSeconds: 8 };
export const NEAR_MISS = { points: 5, distance: 26 };

/** Combo: each parcel in a row raises the multiplier by one step, up to this cap. */
export const COMBO = { step: 0.5, cap: 5, decaySeconds: 4 };

/** How many moving things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 96;

export const PALETTE = {
  backdrop: '#0d0a1a',
  sky: '#14102a',
  road: '#23202e',
  roadEdge: '#3a3350',
  lane: '#f5c542',
  sidewalk: '#1c1830',
  stallA: '#ff5d8f',
  stallB: '#2dd4bf',
  stallC: '#ffb020',
  stallD: '#7c5cff',
  rider: '#22d3ee',
  riderDark: '#0e7490',
  cart: '#e5534b',
  becak: '#f97316',
  person: '#f2c94c',
  truck: '#a855f7',
  puddle: '#38bdf8',
  parcel: '#ffd166',
  kopi: '#c084fc',
  panel: '#17122b',
  text: '#f4f1ff',
  muted: '#a49ec7',
  danger: '#ff4d6d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'pasar-malam-rush.best';

/** The six shifts of the night, in order, with the pattern each one adds. */
export const WAVE_NAMES = [
  'Shift 1 — Pasar Senen, Dawn',
  'Shift 2 — Hujan Rintik, Slick Streets',
  'Shift 3 — Jam Sibuk, Rush Hour',
  'Shift 4 — Monsoon, Storm Gusts',
  'Shift 5 — Pasar Malam, Night Crowd',
  'Shift 6 — Boss: Truk Badai',
];
