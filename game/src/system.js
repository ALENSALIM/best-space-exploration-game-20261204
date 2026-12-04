// system.js — the Kestrel Reach itself: star, planets on their orbits, the
// asteroid belt, the three anomalies and Wayfarer Gate. One job: where
// everything in the system is, and how it moves.
import { CONFIG, STAR, GATE, PLANETS, ANOMALIES } from './config.js';
import { mulberry32, rand } from './random.js';

// Build a fresh system. Planets start at their fixed layout angles and drift
// along their orbits; the belt and starfield are seeded so a seed fixes them.
export function createSystem(seed) {
  const rng = mulberry32(seed);
  const planets = PLANETS.map((p) => ({
    ...p,
    angle: p.angle,
    x: STAR.x + Math.cos(p.angle) * p.orbit,
    y: STAR.y + Math.sin(p.angle) * p.orbit,
    scanned: false,
    scanProgress: 0,
  }));
  const belt = [];
  for (let i = 0; i < CONFIG.beltCount; i++) {
    const a = rng() * Math.PI * 2;
    const r = rand(rng, CONFIG.beltInner, CONFIG.beltOuter);
    belt.push({
      angle: a,
      radius: r,
      size: rand(rng, 8, 22),
      spin: rand(rng, -1.2, 1.2),
      rot: rng() * Math.PI * 2,
      speed: rand(rng, 0.004, 0.011) * (rng() < 0.5 ? 1 : -1),
      verts: makeRockVerts(rng),
      x: STAR.x + Math.cos(a) * r,
      y: STAR.y + Math.sin(a) * r,
    });
  }
  const anomalies = ANOMALIES.map((a) => ({
    ...a,
    scanned: false,
    scanProgress: 0,
    pulse: rng() * Math.PI * 2,
  }));
  const gate = {
    ...GATE,
    angle: GATE.angle,
    x: STAR.x + Math.cos(GATE.angle) * GATE.orbit,
    y: STAR.y + Math.sin(GATE.angle) * GATE.orbit,
  };
  // Three parallax starfield layers, seeded so shot frames are fixed.
  // Stars live on a tile slightly larger than the view and wrap, so the
  // density stays even wherever the camera flies.
  const starfield = [];
  for (let layer = 0; layer < 3; layer++) {
    const stars = [];
    const count = [260, 150, 70][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * 1400,
        y: rng() * 800,
        r: rand(rng, 0.6, 1.4 + layer * 0.5),
        tw: rng() * Math.PI * 2,
        twSpeed: rand(rng, 0.5, 2.2),
      });
    }
    starfield.push(stars);
  }
  return { star: STAR, gate, planets, belt, anomalies, starfield };
}

function makeRockVerts(rng) {
  const verts = [];
  const n = 7 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    verts.push({ a, r: rand(rng, 0.72, 1.08) });
  }
  return verts;
}

// Advance orbits, belt drift and anomaly pulses by dt seconds.
export function updateSystem(system, dt) {
  for (const p of system.planets) {
    p.angle += p.speed * dt;
    p.x = STAR.x + Math.cos(p.angle) * p.orbit;
    p.y = STAR.y + Math.sin(p.angle) * p.orbit;
  }
  system.gate.angle += GATE.speed * dt;
  system.gate.x = STAR.x + Math.cos(system.gate.angle) * GATE.orbit;
  system.gate.y = STAR.y + Math.sin(system.gate.angle) * GATE.orbit;
  for (const rock of system.belt) {
    rock.angle += rock.speed * dt;
    rock.rot += rock.spin * dt;
    rock.x = STAR.x + Math.cos(rock.angle) * rock.radius;
    rock.y = STAR.y + Math.sin(rock.angle) * rock.radius;
  }
  for (const a of system.anomalies) a.pulse += dt * 1.6;
}

// Every scannable site in the system: planets and anomalies.
export function allSites(system) {
  return [...system.planets, ...system.anomalies];
}

export function scannedCount(system) {
  return allSites(system).filter((s) => s.scanned).length;
}

// Is the ship tucked in a planet's shadow cone (sheltered from a flare)?
// The cone runs outward from the star, behind the planet.
export function inShadow(system, x, y) {
  const sx = x - STAR.x;
  const sy = y - STAR.y;
  const dShip = Math.hypot(sx, sy);
  if (dShip < 10) return false;
  for (const p of system.planets) {
    const px = p.x - STAR.x;
    const py = p.y - STAR.y;
    const dPlanet = Math.hypot(px, py);
    if (dShip <= dPlanet) continue;
    const dot = (sx * px + sy * py) / (dShip * dPlanet);
    if (dot > 0.94) return true;
  }
  return false;
}
