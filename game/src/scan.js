// scan.js — scanning, discoveries, credits, cargo and the discovery log.
// One job: turning "hold Space near a world" into a logged find.
import { CONFIG, SITE_COUNT, CARGO } from './config.js';
import { allSites, scannedCount } from './system.js';

export function createScanState() {
  return {
    credits: 0,
    cargo: [], // cargo icons carried, e.g. ['Ti', 'He-3']
    log: [], // newest first, { time, text }
    toast: null, // { text, until } centred announcement
    discoveries: [], // { name, credits } in scan order, for the results screen
  };
}

export function formatTime(seconds) {
  // Round to whole milliseconds first, so 372.455 prints as 6:12.455 and
  // never as 6:12.454 through floating-point dust.
  const totalMs = Math.round(seconds * 1000);
  const m = Math.floor(totalMs / 60000);
  const s = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${m}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function logLine(scan, missionTime, text) {
  scan.log.unshift({ time: missionTime, text });
  if (scan.log.length > 8) scan.log.length = 8;
}

export function showToast(scan, text, now) {
  scan.toast = { text, until: now + 2.6 };
}

// The nearest unscanned site whose scan ring the ship is inside, or null.
export function siteInRange(system, ship) {
  let best = null;
  let bestD = Infinity;
  for (const site of allSites(system)) {
    if (site.scanned) continue;
    const reach = site.radius + CONFIG.scanRange;
    const d = Math.hypot(ship.x - site.x, ship.y - site.y);
    if (d < reach && d < bestD) {
      best = site;
      bestD = d;
    }
  }
  return best;
}

// One scan step. Holding Space near a site fills its ring; a full ring logs
// the discovery, pays credits and flashes a toast. During a flare the scan
// freezes unless the ship is sheltered in a planet's shadow.
export function updateScan(scan, system, ship, dt, holdingSpace, flareActive, sheltered, missionTime, audio) {
  const site = siteInRange(system, ship);
  if (!site || !holdingSpace) {
    // The ring eases back when the pilot lets go or drifts away.
    for (const s of allSites(system)) {
      if (!s.scanned && s.scanProgress > 0) s.scanProgress = Math.max(0, s.scanProgress - dt * 0.4);
    }
    return null;
  }
  if (flareActive && !sheltered) return { site, blocked: true };
  site.scanProgress += dt / CONFIG.scanTime;
  if (audio && Math.floor(site.scanProgress * 12) !== Math.floor((site.scanProgress - dt / CONFIG.scanTime) * 12)) {
    audio.ping(site.scanProgress);
  }
  if (site.scanProgress >= 1) {
    site.scanProgress = 1;
    site.scanned = true;
    scan.credits += site.credits;
    scan.discoveries.push({ name: site.discovery, credits: site.credits, where: site.name });
    const cargo = CARGO[site.id];
    if (cargo && !scan.cargo.includes(cargo.icon)) scan.cargo.push(cargo.icon);
    const line = `${site.blurb} (+${site.credits} cr)`;
    logLine(scan, missionTime, line);
    showToast(scan, `${site.discovery} found on ${site.name}! +${site.credits} cr`, missionTime);
    if (audio) audio.chime();
    return { site, completed: true };
  }
  return { site };
}

export function surveyDone(system) {
  return scannedCount(system) >= SITE_COUNT;
}
