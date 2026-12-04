// shots.js — deterministic screenshot frames: ?shot=title|action|surge|finish
// with a seed. Each mode stages one fixed frame of the game's own code and
// renders it once, without advancing the simulation. One job: the four
// pictures the entry is judged by.
import { CONFIG } from './config.js';
import { createSystem } from './system.js';
import { createShip } from './ship.js';
import { createScanState } from './scan.js';
import { createEvents } from './events.js';
import { createParticles } from './render.js';

// Stage a complete game state for one fixed shot. Positions come from the
// seeded system, so the same seed always paints the same frame.
export function stageShot(mode, seed) {
  const system = createSystem(seed);
  const ship = createShip(system);
  const scan = createScanState();
  const events = createEvents();
  const particles = createParticles();
  const state = {
    mode: 'playing',
    system, ship, scan, events, particles,
    time: 0,
    missionTime: 0,
    shake: 0,
    bestCredits: null,
    surveyComplete: false,
    camera: { x: 0, y: 0 },
    seed,
  };

  if (mode === 'title') {
    state.mode = 'title';
    // Planets drifted a little behind the title; the clock itself sits where
    // the "Press ENTER to launch" blink is on, so the line shows in the shot.
    advanceOrbits(system, 12.4);
    state.time = 1.0;
    state.camera = { x: 1700, y: 2140 };
    return state;
  }

  if (mode === 'action') {
    // The Lantern beside ringed Tessell, scan ring half full, 4/9 surveyed.
    const tessell = system.planets.find((p) => p.id === 'tessell');
    const cinder = system.planets.find((p) => p.id === 'cinder');
    const mire = system.planets.find((p) => p.id === 'mire');
    const vigil = system.planets.find((p) => p.id === 'vigil');
    cinder.scanned = true;
    mire.scanned = true;
    vigil.scanned = true;
    const comet = system.anomalies.find((a) => a.id === 'comet');
    comet.scanned = true;
    tessell.scanProgress = 0.5;
    ship.scanTarget = tessell;
    ship.x = tessell.x + tessell.radius + 95;
    ship.y = tessell.y - 30;
    ship.vx = -40;
    ship.vy = 12;
    ship.angle = Math.atan2(ship.vy, ship.vx);
    ship.flame = 0.8;
    ship.fuel = 62;
    ship.hull = 100;
    scan.credits = 1240;
    scan.cargo = ['Ti', 'He-3', 'Bio', 'Ice'];
    // The four sites already surveyed: Cinder, Mire, Vigil, singing comet.
    scan.discoveries = [
      { name: 'Titanium veins', credits: 120, where: 'Cinder' },
      { name: 'Microbial mats', credits: 200, where: 'Mire' },
      { name: 'Water-ice fields', credits: 80, where: 'Vigil' },
      { name: 'Singing comet', credits: 150, where: 'Singing comet' },
    ];
    scan.log = [
      { time: 124, text: 'Helium-3 clouds found on Tessell (+90 cr)' },
      { time: 61, text: 'Titanium veins found on Cinder (+120 cr)' },
    ];
    scan.toast = { text: 'Helium-3 clouds found on Tessell! +90 cr', until: 999 };
    state.missionTime = 124;
    state.time = 124;
    state.camera = centerCamera(ship);
    return state;
  }

  if (mode === 'surge') {
    // Danger in the asteroid belt, near the singing comet, flare incoming.
    const comet = system.anomalies.find((a) => a.id === 'comet');
    const cinder = system.planets.find((p) => p.id === 'cinder');
    const tessell = system.planets.find((p) => p.id === 'tessell');
    const mire = system.planets.find((p) => p.id === 'mire');
    const vigil = system.planets.find((p) => p.id === 'vigil');
    const hollow = system.planets.find((p) => p.id === 'hollow');
    const aurel = system.planets.find((p) => p.id === 'aurel');
    const ripple = system.anomalies.find((a) => a.id === 'ripple');
    for (const s of [cinder, tessell, mire, vigil, hollow, aurel, ripple]) s.scanned = true;
    ship.x = comet.x - 260;
    ship.y = comet.y + 120;
    ship.vx = 180;
    ship.vy = -60;
    ship.angle = Math.atan2(ship.vy, ship.vx);
    ship.flame = 1;
    ship.fuel = 18;
    ship.hull = 41;
    scan.credits = 2930;
    scan.cargo = ['Ti', 'He-3', 'Bio', 'Ice', 'Bk', 'Xe'];
    scan.log = [
      { time: 372, text: 'Xenocrystals found on Aurel (+500 cr)' },
      { time: 340, text: 'Ancient beacon found on Hollow (+400 cr)' },
    ];
    events.flarePhase = 'warn';
    events.flarePhaseT = 2.1;
    state.missionTime = 372;
    state.time = 372;
    state.camera = centerCamera(ship);
    return state;
  }

  if (mode === 'finish') {
    // The results screen: 9/9, every discovery listed.
    for (const s of [...system.planets, ...system.anomalies]) s.scanned = true;
    ship.x = system.gate.x + 70;
    ship.y = system.gate.y + 40;
    ship.fuel = 100;
    ship.hull = 88;
    scan.credits = 4870;
    scan.cargo = ['Ti', 'He-3', 'Bio', 'Ice', 'Bk', 'Xe'];
    scan.discoveries = [
      { name: 'Titanium veins', credits: 120, where: 'Cinder' },
      { name: 'Helium-3 clouds', credits: 90, where: 'Tessell' },
      { name: 'Microbial mats', credits: 200, where: 'Mire' },
      { name: 'Water-ice fields', credits: 80, where: 'Vigil' },
      { name: 'Ancient beacon', credits: 400, where: 'Hollow' },
      { name: 'Xenocrystal spires', credits: 500, where: 'Aurel' },
      { name: 'Singing comet', credits: 150, where: 'Singing comet' },
      { name: 'Gravity ripple', credits: 150, where: 'Gravity ripple' },
      { name: 'Derelict relay', credits: 150, where: 'Derelict relay' },
    ];
    scan.log = [
      { time: 372, text: 'Derelict relay logged (+150 cr)' },
      { time: 355, text: 'Survey complete — dock at Wayfarer Gate to file' },
    ];
    state.missionTime = 372.455;
    // The results blink ("Press R to fly again") reads off state.time; park
    // it where the blink is on so the line shows in the shot.
    state.time = 371.23;
    state.mode = 'results';
    state.surveyComplete = true;
    state.camera = centerCamera(ship);
    return state;
  }

  return state;
}

function advanceOrbits(system, seconds) {
  // Move the planets along their orbits without touching anything else.
  for (const p of system.planets) {
    p.angle += p.speed * seconds;
    p.x = system.star.x + Math.cos(p.angle) * p.orbit;
    p.y = system.star.y + Math.sin(p.angle) * p.orbit;
  }
  system.gate.angle += 0.02 * seconds;
  system.gate.x = system.star.x + Math.cos(system.gate.angle) * system.gate.orbit;
  system.gate.y = system.star.y + Math.sin(system.gate.angle) * system.gate.orbit;
}

function centerCamera(ship) {
  return {
    x: Math.max(0, Math.min(CONFIG.worldW - CONFIG.viewW, ship.x - CONFIG.viewW / 2)),
    y: Math.max(0, Math.min(CONFIG.worldH - CONFIG.viewH, ship.y - CONFIG.viewH / 2)),
  };
}
