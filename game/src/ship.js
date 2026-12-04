// ship.js — the survey skiff Lantern: thrust, drift, gravity, fuel burn,
// collisions and hull damage. One job: how the ship flies and what hurts it.
import { CONFIG, STAR } from './config.js';

export function createShip(system) {
  const ship = {
    // Start docked beside Wayfarer Gate.
    x: system.gate.x + 70,
    y: system.gate.y + 40,
    vx: 0,
    vy: 0,
    angle: -0.6, // nose direction, radians
    fuel: CONFIG.fuelMax,
    hull: CONFIG.hullMax,
    thrusting: false,
    thrustDir: { x: 0, y: -1 },
    flame: 0, // engine flame size 0..1, eases in/out
    invuln: 0, // seconds of post-hit grace
    rescueTimer: 0, // seconds adrift on empty fuel
    coronaTimer: 0, // throttle for repeated corona damage
  };
  // The Lantern starts in a slow circular orbit around Kestrel, so it holds
  // station by the Gate instead of falling straight into the star.
  const v = orbitalVelocity(ship.x, ship.y);
  ship.vx = v.vx;
  ship.vy = v.vy;
  ship.angle = Math.atan2(v.vy, v.vx);
  return ship;
}

// Circular-orbit velocity around Kestrel at (x, y): fast enough that the
// star's pull bends the path into a circle instead of a fall.
export function orbitalVelocity(x, y) {
  const dx = x - STAR.x;
  const dy = y - STAR.y;
  const d = Math.hypot(dx, dy) || 1;
  const pull = STAR.gravity / (d * d + 9000);
  const speed = Math.sqrt(pull * d);
  // Tangential, in the same rotational sense as the planets.
  return { vx: (-dy / d) * speed, vy: (dx / d) * speed };
}

// Gravity pull from the star and every planet at (x, y).
function gravityAt(system, x, y) {
  let gx = 0;
  let gy = 0;
  const bodies = [{ x: STAR.x, y: STAR.y, gravity: STAR.gravity }, ...system.planets];
  for (const b of bodies) {
    const dx = b.x - x;
    const dy = b.y - y;
    const d2 = dx * dx + dy * dy + 9000; // softening keeps the pull finite
    const d = Math.sqrt(d2);
    const pull = b.gravity / d2;
    gx += (dx / d) * pull;
    gy += (dy / d) * pull;
  }
  return { x: gx, y: gy };
}

// One physics step. `thrust` is a unit vector or null; `steer` is the
// mouse-steer direction (world space) or null. Returns hit events.
export function updateShip(ship, system, dt, thrust, steer, audio) {
  const events = [];
  ship.invuln = Math.max(0, ship.invuln - dt);
  ship.coronaTimer = Math.max(0, ship.coronaTimer - dt);

  const dir = thrust || steer;
  ship.thrusting = !!dir && ship.fuel > 0;
  if (ship.thrusting) {
    ship.thrustDir = dir;
    ship.vx += dir.x * CONFIG.shipAccel * dt;
    ship.vy += dir.y * CONFIG.shipAccel * dt;
    ship.fuel = Math.max(0, ship.fuel - CONFIG.fuelBurn * dt);
    ship.flame = Math.min(1, ship.flame + dt * 8);
  } else {
    ship.flame = Math.max(0, ship.flame - dt * 6);
  }

  const g = gravityAt(system, ship.x, ship.y);
  ship.vx += g.x * dt;
  ship.vy += g.y * dt;

  // Gentle drag keeps speeds sane without killing the drift feel.
  const drag = Math.exp(-CONFIG.shipDrag * dt);
  ship.vx *= drag;
  ship.vy *= drag;

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.shipMaxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.shipMaxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.shipMaxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft world edge: bounce back in instead of leaving the Reach.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > CONFIG.worldW - 40) { ship.x = CONFIG.worldW - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > CONFIG.worldH - 40) { ship.y = CONFIG.worldH - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // The nose always points along the velocity once moving.
  if (speed > 24) ship.angle = Math.atan2(ship.vy, ship.vx);

  // Star corona: hot, bright, and it shoves you away.
  const dStar = Math.hypot(ship.x - STAR.x, ship.y - STAR.y);
  if (dStar < STAR.radius + CONFIG.coronaRadius) {
    const push = 420;
    ship.vx += ((ship.x - STAR.x) / dStar) * push * dt;
    ship.vy += ((ship.y - STAR.y) / dStar) * push * dt;
    if (ship.coronaTimer <= 0) {
      ship.coronaTimer = 1.0;
      events.push({ type: 'corona' });
    }
  }

  // Asteroid impacts.
  if (ship.invuln <= 0) {
    for (const rock of system.belt) {
      const d = Math.hypot(ship.x - rock.x, ship.y - rock.y);
      if (d < rock.size + CONFIG.shipRadius) {
        ship.invuln = 0.8;
        // Bounce off the rock.
        const nx = (ship.x - rock.x) / (d || 1);
        const ny = (ship.y - rock.y) / (d || 1);
        ship.vx = nx * 260;
        ship.vy = ny * 260;
        ship.x = rock.x + nx * (rock.size + CONFIG.shipRadius + 2);
        ship.y = rock.y + ny * (rock.size + CONFIG.shipRadius + 2);
        events.push({ type: 'asteroid', x: ship.x, y: ship.y });
        break;
      }
    }
  }

  // Gentle planet contact: a soft bounce, no damage — planets are for
  // scanning, not crashing into.
  for (const p of system.planets) {
    const d = Math.hypot(ship.x - p.x, ship.y - p.y);
    if (d < p.radius + CONFIG.shipRadius) {
      const nx = (ship.x - p.x) / (d || 1);
      const ny = (ship.y - p.y) / (d || 1);
      ship.x = p.x + nx * (p.radius + CONFIG.shipRadius + 1);
      ship.y = p.y + ny * (p.radius + CONFIG.shipRadius + 1);
      const vn = ship.vx * nx + ship.vy * ny;
      if (vn < 0) {
        ship.vx -= 1.6 * vn * nx;
        ship.vy -= 1.6 * vn * ny;
      }
    }
  }

  // Out of fuel: the ship drifts until the rescue tug comes.
  if (ship.fuel <= 0) {
    ship.rescueTimer += dt;
    if (ship.rescueTimer >= CONFIG.rescueDelay) {
      ship.rescueTimer = 0;
      events.push({ type: 'rescue' });
    }
  } else {
    ship.rescueTimer = 0;
  }

  if (audio) audio.setThrust(ship.thrusting ? 1 : 0);
  return events;
}

export function damageShip(ship, amount) {
  ship.hull = Math.max(0, ship.hull - amount);
  return ship.hull <= 0;
}
