// events.js — solar flares, the rescue tug, Gate refuel/repair and the
// mission-complete check. One job: everything that happens to the pilot
// on a schedule or at the Gate, rather than under the stick.
import { CONFIG } from './config.js';
import { logLine, showToast } from './scan.js';
import { inShadow } from './system.js';
import { orbitalVelocity } from './ship.js';

export function createEvents() {
  return {
    flareTimer: CONFIG.flarePeriod, // counts down to the next flare
    flarePhase: 'calm', // 'calm' | 'warn' | 'flare'
    flarePhaseT: 0,
    flareCount: 0,
  };
}

// Advance the flare clock. Returns 'warn' on the frame the warning starts
// and 'flare' on the frame the wash starts, so the caller can sound alarms.
export function updateFlares(events, dt, scan, missionTime, audio) {
  if (events.flarePhase === 'calm') {
    events.flareTimer -= dt;
    if (events.flareTimer <= 0) {
      events.flarePhase = 'warn';
      events.flarePhaseT = CONFIG.flareWarn;
      logLine(scan, missionTime, 'SOLAR FLARE INCOMING — take cover');
      if (audio) audio.alarm();
      return 'warn';
    }
  } else if (events.flarePhase === 'warn') {
    events.flarePhaseT -= dt;
    if (events.flarePhaseT <= 0) {
      events.flarePhase = 'flare';
      events.flarePhaseT = CONFIG.flareDuration;
      events.flareCount++;
      return 'flare';
    }
  } else {
    events.flarePhaseT -= dt;
    if (events.flarePhaseT <= 0) {
      events.flarePhase = 'calm';
      events.flareTimer = CONFIG.flarePeriod;
      logLine(scan, missionTime, 'Flare passed — instruments clear');
    }
  }
  return null;
}

export function flareActive(events) {
  return events.flarePhase === 'flare';
}

export function flareWarning(events) {
  return events.flarePhase === 'warn';
}

// The rescue tug: tows the Lantern back to Wayfarer Gate, costs credits and
// wipes the unfiled scan progress on the site the pilot was working on.
export function runRescue(ship, system, scan, missionTime, audio) {
  ship.x = system.gate.x + 70;
  ship.y = system.gate.y + 40;
  const v = orbitalVelocity(ship.x, ship.y);
  ship.vx = v.vx;
  ship.vy = v.vy;
  ship.fuel = CONFIG.rescueFuel;
  const lost = Math.min(scan.credits, CONFIG.rescueCost);
  scan.credits -= lost;
  for (const site of [...system.planets, ...system.anomalies]) {
    if (!site.scanned) site.scanProgress = 0;
  }
  logLine(scan, missionTime, `Rescue tug towed Lantern home (−${lost} cr)`);
  showToast(scan, `Rescue tug — ${lost} cr`, missionTime);
  if (audio) audio.klaxon();
}

// Docking at the Gate (press E in range): free refuel, and a hull repair
// for credits when the Lantern is damaged and the pilot can afford it.
export function dockAtGate(ship, system, scan, missionTime, audio) {
  const d = Math.hypot(ship.x - system.gate.x, ship.y - system.gate.y);
  if (d > CONFIG.dockRange) return false;
  ship.fuel = CONFIG.fuelMax;
  let msg = 'Refuelled at Wayfarer Gate';
  if (ship.hull < CONFIG.hullMax && scan.credits >= CONFIG.repairCost) {
    scan.credits -= CONFIG.repairCost;
    ship.hull = Math.min(CONFIG.hullMax, ship.hull + CONFIG.repairAmount);
    msg = `Refuelled + hull repaired 25 (−${CONFIG.repairCost} cr)`;
  }
  logLine(scan, missionTime, msg);
  showToast(scan, msg, missionTime);
  if (audio) {
    audio.clunk();
    audio.hiss();
  }
  return true;
}

// Slow refuel while holding station in Tessell's helium-3 clouds.
export function tessellRefuel(ship, system, scan, dt, missionTime) {
  const tessell = system.planets.find((p) => p.id === 'tessell');
  if (!tessell) return;
  const d = Math.hypot(ship.x - tessell.x, ship.y - tessell.y);
  if (d < tessell.radius + 140 && ship.fuel < CONFIG.fuelMax) {
    ship.fuel = Math.min(CONFIG.fuelMax, ship.fuel + CONFIG.tessellRefuel * dt);
  }
}

// Shelter check for the flare rule, in one place.
export function isSheltered(system, ship) {
  return inShadow(system, ship.x, ship.y);
}
