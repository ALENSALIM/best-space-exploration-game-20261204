// main.js — game loop, fixed timestep, mode machine and shot-mode entry.
// One job: run Kestrel Reach — title, flight, pause, results, restart.
import { CONFIG, SITE_COUNT } from './config.js';
import { liveSeed } from './random.js';
import { SoundEngine } from './audio.js';
import { Input } from './input.js';
import { createSystem, updateSystem, scannedCount } from './system.js';
import { createShip, updateShip, damageShip, orbitalVelocity } from './ship.js';
import { createScanState, updateScan, surveyDone, logLine, showToast, formatTime } from './scan.js';
import { createEvents, updateFlares, flareActive, flareWarning, runRescue, dockAtGate, tessellRefuel, isSheltered } from './events.js';
import { createParticles, updateParticles, spawnParticles, drawFrame } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');
const seedParam = parseInt(params.get('seed') || '7', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 7;

const input = new Input(canvas);
const audio = new SoundEngine();

let state;

function newGame(seedValue) {
  const system = createSystem(seedValue);
  return {
    mode: 'title',
    system,
    ship: createShip(system),
    scan: createScanState(),
    events: createEvents(),
    particles: createParticles(),
    time: 0,
    missionTime: 0,
    shake: 0,
    bestCredits: readBest(),
    surveyComplete: false,
    camera: { x: 0, y: 0 },
    seed: seedValue,
  };
}

function readBest() {
  try {
    const v = window.localStorage.getItem('kestrel-reach-best');
    return v == null ? null : parseInt(v, 10);
  } catch (e) {
    return null;
  }
}

function saveBest(credits) {
  try {
    window.localStorage.setItem('kestrel-reach-best', String(credits));
  } catch (e) {
    // Storage may be unavailable; the best line simply stays blank.
  }
}

// Camera follows the Lantern, clamped inside the Reach.
function updateCamera() {
  const tx = Math.max(0, Math.min(CONFIG.worldW - CONFIG.viewW, state.ship.x - CONFIG.viewW / 2));
  const ty = Math.max(0, Math.min(CONFIG.worldH - CONFIG.viewH, state.ship.y - CONFIG.viewH / 2));
  state.camera.x += (tx - state.camera.x) * 0.12;
  state.camera.y += (ty - state.camera.y) * 0.12;
}

function startMission() {
  state.mode = 'playing';
  state.missionTime = 0;
  state.time = 0;
  audio.ensure();
  logLine(state.scan, 0, 'Launched from Wayfarer Gate — survey the Reach');
}

function restart() {
  const keepBest = state.bestCredits;
  state = newGame(state.seed);
  state.bestCredits = keepBest;
  startMission();
}

function finishMission() {
  state.mode = 'results';
  state.surveyComplete = true;
  if (state.bestCredits == null || state.scan.credits > state.bestCredits) {
    state.bestCredits = state.scan.credits;
    saveBest(state.scan.credits);
  }
  logLine(state.scan, state.missionTime, 'Survey filed at Wayfarer Gate');
  audio.fanfare();
}

function step(dt) {
  state.time += dt;
  // Behind the title screen the planets keep drifting — the ambience.
  if (state.mode === 'title') {
    updateSystem(state.system, dt);
    return;
  }
  if (state.mode !== 'playing') return;

  state.missionTime += dt;
  updateSystem(state.system, dt);

  // Steering: keyboard thrust wins; otherwise the mouse steers toward the
  // pointer while held.
  const keyDir = input.keyThrust();
  let mouseDir = null;
  if (!keyDir && input.mouseDown) {
    const wx = state.camera.x + input.mouseX;
    const wy = state.camera.y + input.mouseY;
    const dx = wx - state.ship.x;
    const dy = wy - state.ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 24) mouseDir = { x: dx / d, y: dy / d };
  }
  const hits = updateShip(state.ship, state.system, dt, keyDir, mouseDir, audio);
  for (const hit of hits) {
    if (hit.type === 'asteroid') {
      const lost = damageShip(state.ship, CONFIG.asteroidDamage);
      state.shake = 14;
      spawnParticles(state.particles, hit.x, hit.y, 22, '#ffb84d', 220, 0.6, 3);
      logLine(state.scan, state.missionTime, `Asteroid strike — hull ${Math.round(state.ship.hull)}%`);
      audio.thud();
      if (lost) return loseShip();
    } else if (hit.type === 'corona') {
      const lost = damageShip(state.ship, CONFIG.coronaDamage);
      state.shake = 10;
      spawnParticles(state.particles, state.ship.x, state.ship.y, 26, '#ff9a3c', 260, 0.7, 3.5);
      logLine(state.scan, state.missionTime, 'Corona burn — hull down, pushed clear');
      audio.thud();
      if (lost) return loseShip();
    } else if (hit.type === 'rescue') {
      runRescue(state.ship, state.system, state.scan, state.missionTime, audio);
    }
  }

  tessellRefuel(state.ship, state.system, state.scan, dt, state.missionTime);
  updateFlares(state.events, dt, state.scan, state.missionTime, audio);

  const scanning = input.down(' ');
  const result = updateScan(
    state.scan, state.system, state.ship, dt, scanning,
    flareActive(state.events), isSheltered(state.system, state.ship),
    state.missionTime, audio,
  );
  if (result && result.site) {
    state.ship.scanTarget = result.site;
    if (result.completed) {
      spawnParticles(state.particles, result.site.x, result.site.y, 30, '#5be08a', 180, 0.9, 3);
      if (surveyDone(state.system)) {
        state.surveyComplete = true;
        showToast(state.scan, 'SURVEY COMPLETE — dock at Wayfarer Gate to file', state.missionTime);
        logLine(state.scan, state.missionTime, 'Survey complete — dock at Wayfarer Gate to file');
      }
    }
  } else {
    state.ship.scanTarget = null;
  }
  // The survey is complete whenever all nine sites are scanned, however the
  // last one got scanned — the Gate can then take the filing.
  if (!state.surveyComplete && surveyDone(state.system)) {
    state.surveyComplete = true;
    showToast(state.scan, 'SURVEY COMPLETE — dock at Wayfarer Gate to file', state.missionTime);
    logLine(state.scan, state.missionTime, 'Survey complete — dock at Wayfarer Gate to file');
  }

  // Engine exhaust puffs while thrusting.
  if (state.ship.thrusting && Math.random() < 0.6) {
    const back = state.ship.angle + Math.PI;
    spawnParticles(
      state.particles,
      state.ship.x + Math.cos(back) * 14, state.ship.y + Math.sin(back) * 14,
      1, '#ffb84d', 60, 0.35, 2.5,
    );
  }

  updateParticles(state.particles, dt);
  state.shake = Math.max(0, state.shake - dt * 30);
  updateCamera();
}

function loseShip() {
  state.mode = 'lost';
  if (state.bestCredits == null || state.scan.credits > state.bestCredits) {
    state.bestCredits = state.scan.credits;
    saveBest(state.scan.credits);
  }
  audio.klaxon();
}

function handleKeys() {
  if (input.wasPressed('enter')) {
    if (state.mode === 'title') {
      audio.ensure();
      startMission();
    }
  }
  if (input.wasPressed('m')) {
    audio.ensure();
    const muted = audio.toggleMute();
    showToast(state.scan, muted ? 'Sound muted' : 'Sound on', state.missionTime);
  }
  if (input.wasPressed('r')) {
    audio.ensure();
    restart();
  }
  if (input.wasPressed('p')) {
    if (state.mode === 'playing') state.mode = 'paused';
    else if (state.mode === 'paused') state.mode = 'playing';
  }
  if (input.wasPressed('e') && state.mode === 'playing') {
    const d = Math.hypot(state.ship.x - state.system.gate.x, state.ship.y - state.system.gate.y);
    if (d < CONFIG.dockRange) {
      dockAtGate(state.ship, state.system, state.scan, state.missionTime, audio);
      if (state.surveyComplete) finishMission();
    }
  }
  // Clicking the canvas also starts audio (browsers need a gesture) and
  // launches from the title.
  if (input.mouseDown && state.mode === 'title') {
    audio.ensure();
    startMission();
  }
}

// Fixed-timestep loop: the simulation advances in 1/60s steps.
let last = performance.now();
let acc = 0;
function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  handleKeys();
  acc += elapsed;
  const stepSize = 1 / 60;
  let guard = 0;
  while (acc >= stepSize && guard < 5) {
    step(stepSize);
    acc -= stepSize;
    guard++;
  }
  drawFrame(ctx, state);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Shot mode: one fixed frame, no simulation, then signal readiness.
if (shotMode) {
  state = stageShot(shotMode, seed);
  drawFrame(ctx, state);
  window.__shotReady = true;
} else {
  state = newGame(liveSeed());
  // Title ambience: the camera rests on Kestrel and the inner system, with
  // the Gate clear of the title panel and the star's label clear of its text.
  state.camera = { x: 1700, y: 2140 };
  requestAnimationFrame(frame);
}

// Test hook for the playtest harness: the live state, plus a way to move
// the ship so each mechanic can be driven through CDP.
window.__game = {
  get state() { return state; },
  get input() { return input; },
  teleport(x, y, orbit = false) {
    state.ship.x = x;
    state.ship.y = y;
    if (orbit) {
      // Put the ship on a circular orbit around Kestrel at this spot, so it
      // holds station instead of falling straight into the star.
      const v = orbitalVelocity(x, y);
      state.ship.vx = v.vx;
      state.ship.vy = v.vy;
    } else {
      state.ship.vx = 0;
      state.ship.vy = 0;
    }
  },
  start() { if (state.mode === 'title') startMission(); },
  restart() { restart(); },
};
