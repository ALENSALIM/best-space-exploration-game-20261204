// config.js — constants for Kestrel Reach: playfield size, ship physics,
// star-system layout, discovery credits and palette. One job: the numbers.
export const CONFIG = {
  viewW: 1280,
  viewH: 720,
  worldW: 5600,
  worldH: 4800,
  // Ship flight model.
  shipAccel: 330, // px/s^2 of thrust
  shipDrag: 0.02, // very gentle drag: the ship keeps its velocity, and a
  // circular orbit around Kestrel holds for a long while
  shipMaxSpeed: 560,
  shipRadius: 13,
  // Fuel and hull.
  fuelMax: 100,
  fuelBurn: 5.5, // per second of thrust
  fuelLow: 20, // warning threshold
  tessellRefuel: 4, // fuel per second near Tessell
  hullMax: 100,
  asteroidDamage: 12,
  coronaDamage: 25,
  coronaRadius: 60, // star corona reach beyond the star body
  // Scanning.
  scanTime: 3.0, // seconds of holding Space to complete a scan
  scanRange: 115, // extra reach beyond a body's radius
  // Solar flares.
  flarePeriod: 45, // seconds between flares
  flareWarn: 3, // warning seconds before the wash
  flareDuration: 5, // wash seconds
  // Rescue tug.
  rescueCost: 150,
  rescueDelay: 3, // seconds adrift on empty fuel before the tug comes
  rescueFuel: 20, // fuel the tug leaves you with at the Gate
  // Gate services.
  repairCost: 100,
  repairAmount: 25,
  dockRange: 110, // distance from the Gate centre that counts as docked
  // Asteroid belt.
  beltCount: 84,
  beltInner: 1180,
  beltOuter: 1360,
};

export const STAR = {
  id: 'kestrel',
  name: 'Kestrel',
  x: 2300,
  y: 2400,
  radius: 120,
  color: '#ff9a3c',
  core: '#ffd27a',
  gravity: 9000000,
};

export const GATE = {
  id: 'gate',
  name: 'Wayfarer Gate',
  orbit: 270, // distance from the star
  angle: -0.9, // starting angle around the star
  speed: 0.02, // radians per second
  radius: 34,
};

// Six planets. orbit = distance from Kestrel, angle = starting angle,
// speed = radians per second around the star. Fixed layout, same every run.
export const PLANETS = [
  {
    id: 'cinder', name: 'Cinder', kind: 'rock',
    color: '#c96a4a', dark: '#7a3524', radius: 26,
    orbit: 400, angle: 0.6, speed: 0.055,
    gravity: 600000, discovery: 'Titanium veins', credits: 120,
    blurb: 'Titanium veins found on Cinder',
  },
  {
    id: 'tessell', name: 'Tessell', kind: 'gas',
    color: '#3fb8a6', dark: '#1d6f66', radius: 54,
    orbit: 720, angle: 2.4, speed: 0.038,
    gravity: 1200000, discovery: 'Helium-3 clouds', credits: 90,
    blurb: 'Helium-3 clouds found on Tessell', rings: true, refuel: true,
  },
  {
    id: 'mire', name: 'Mire', kind: 'swamp',
    color: '#6da24a', dark: '#33511f', radius: 40,
    orbit: 1060, angle: 4.4, speed: 0.028,
    gravity: 800000, discovery: 'Microbial mats', credits: 200,
    blurb: 'Microbial mats found on Mire',
  },
  {
    id: 'vigil', name: 'Vigil', kind: 'ice',
    color: '#bcd8e8', dark: '#6d93a8', radius: 36,
    orbit: 1520, angle: 1.2, speed: 0.021,
    gravity: 700000, discovery: 'Water-ice fields', credits: 80,
    blurb: 'Water-ice fields found on Vigil',
  },
  {
    id: 'hollow', name: 'Hollow', kind: 'moon',
    color: '#9a9a92', dark: '#55554f', radius: 28,
    orbit: 1880, angle: 3.6, speed: 0.017,
    gravity: 500000, discovery: 'Ancient beacon', credits: 400,
    blurb: 'Ancient beacon found on Hollow',
  },
  {
    id: 'aurel', name: 'Aurel', kind: 'desert',
    color: '#e8b64a', dark: '#9a7420', radius: 44,
    orbit: 2240, angle: 5.5, speed: 0.014,
    gravity: 900000, discovery: 'Xenocrystal spires', credits: 500,
    blurb: 'Xenocrystals found on Aurel',
  },
];

// Three anomalies at fixed spots in the Reach.
export const ANOMALIES = [
  {
    id: 'comet', name: 'Singing comet', color: '#7ad7ff',
    x: 3300, y: 980, radius: 16,
    discovery: 'Singing comet', credits: 150,
    blurb: 'Singing comet logged (+150 cr)',
  },
  {
    id: 'ripple', name: 'Gravity ripple', color: '#c98cff',
    x: 880, y: 2980, radius: 16,
    discovery: 'Gravity ripple', credits: 150,
    blurb: 'Gravity ripple logged (+150 cr)',
  },
  {
    id: 'relay', name: 'Derelict relay', color: '#ffb84d',
    x: 4300, y: 2450, radius: 16,
    discovery: 'Derelict relay', credits: 150,
    blurb: 'Derelict relay logged (+150 cr)',
  },
];

export const SITE_COUNT = PLANETS.length + ANOMALIES.length; // 9

export const CARGO = {
  cinder: { icon: 'Ti', label: 'Titanium' },
  tessell: { icon: 'He-3', label: 'Helium-3' },
  mire: { icon: 'Bio', label: 'Microbes' },
  vigil: { icon: 'Ice', label: 'Water ice' },
  hollow: { icon: 'Bk', label: 'Beacon' },
  aurel: { icon: 'Xe', label: 'Xenocrystals' },
};

export const COLORS = {
  bg: '#04060f',
  hudText: '#eaf2ff',
  hudDim: '#9fb4d8',
  amber: '#ffb84d',
  green: '#5be08a',
  red: '#ff6a5e',
  teal: '#4de3d1',
  panel: 'rgba(6, 12, 26, 0.72)',
  panelBorder: 'rgba(140, 180, 255, 0.35)',
};
