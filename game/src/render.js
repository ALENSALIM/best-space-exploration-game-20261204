// render.js — everything the pilot sees, drawn on one canvas with vector
// shapes and gradients: starfield, star, planets, belt, ship, particles,
// HUD, log, star chart and the title/results screens. One job: the picture.
import { CONFIG, COLORS, STAR, SITE_COUNT } from './config.js';
import { scannedCount } from './system.js';
import { formatTime } from './scan.js';

export function createParticles() {
  return [];
}

export function spawnParticles(particles, x, y, n, color, speed, life, size) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.6);
    particles.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: life * (0.6 + Math.random() * 0.4), age: 0,
      color, size: size * (0.6 + Math.random() * 0.8),
    });
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    if (p.age >= p.life) particles.splice(i, 1);
  }
}

function drawStarfield(ctx, system, cam, time) {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, CONFIG.viewW, CONFIG.viewH);
  const depths = [0.15, 0.35, 0.6];
  system.starfield.forEach((layer, li) => {
    const depth = depths[li];
    for (const s of layer) {
      const wx = (((s.x - cam.x * depth) % 1400) + 1400) % 1400 - 60;
      const wy = (((s.y - cam.y * depth) % 800) + 800) % 800 - 40;
      if (wx < -4 || wx > CONFIG.viewW + 4 || wy < -4 || wy > CONFIG.viewH + 4) continue;
      const tw = 0.55 + 0.45 * Math.sin(time * s.twSpeed + s.tw);
      ctx.globalAlpha = tw * (0.5 + li * 0.25);
      ctx.fillStyle = '#dfe9ff';
      ctx.beginPath();
      ctx.arc(wx, wy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.globalAlpha = 1;
}

function drawStar(ctx, cam) {
  const x = STAR.x - cam.x;
  const y = STAR.y - cam.y;
  const glow = ctx.createRadialGradient(x, y, 10, x, y, STAR.radius + 150);
  glow.addColorStop(0, 'rgba(255, 190, 90, 0.55)');
  glow.addColorStop(0.5, 'rgba(255, 140, 50, 0.18)');
  glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, STAR.radius + 150, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(x - 20, y - 20, 10, x, y, STAR.radius);
  body.addColorStop(0, STAR.core);
  body.addColorStop(0.6, STAR.color);
  body.addColorStop(1, '#c95a1e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, STAR.radius, 0, Math.PI * 2);
  ctx.fill();
  // Corona ring.
  ctx.strokeStyle = 'rgba(255, 170, 80, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, STAR.radius + 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KESTREL', x, y + STAR.radius + 46);
}

function drawPlanet(ctx, p, cam, time) {
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  // Orbit path.
  ctx.strokeStyle = 'rgba(160, 190, 255, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(STAR.x - cam.x, STAR.y - cam.y, p.orbit, 0, Math.PI * 2);
  ctx.stroke();
  if (p.rings) {
    ctx.strokeStyle = 'rgba(120, 220, 200, 0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, p.radius * 1.7, p.radius * 0.5, -0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200, 240, 230, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, p.radius * 2.0, p.radius * 0.62, -0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(x - p.radius * 0.35, y - p.radius * 0.35, 2, x, y, p.radius);
  g.addColorStop(0, p.color);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface character by kind.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, p.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  if (p.kind === 'gas' || p.kind === 'swamp') {
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(x - p.radius, y + i * p.radius * 0.42 - 4, p.radius * 2, 7);
    }
  } else if (p.kind === 'moon' || p.kind === 'rock') {
    for (let i = 0; i < 6; i++) {
      const cx = x + Math.sin(i * 2.7 + p.radius) * p.radius * 0.55;
      const cy = y + Math.cos(i * 1.9) * p.radius * 0.55;
      ctx.beginPath();
      ctx.arc(cx, cy, p.radius * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.kind === 'ice') {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(x - p.radius, y - p.radius * 0.2, p.radius * 2, 5);
    ctx.fillRect(x - p.radius, y + p.radius * 0.45, p.radius * 2, 4);
  } else if (p.kind === 'desert') {
    ctx.strokeStyle = 'rgba(255, 240, 190, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x - p.radius, y + (i - 1) * 12);
      ctx.quadraticCurveTo(x, y + (i - 1) * 12 - 8, x + p.radius, y + (i - 1) * 12);
      ctx.stroke();
    }
  }
  ctx.restore();
  // Scan ring while a scan is in progress; green check once scanned.
  if (!p.scanned && p.scanProgress > 0) {
    ctx.strokeStyle = 'rgba(91, 224, 138, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, p.radius + 22, -Math.PI / 2, -Math.PI / 2 + p.scanProgress * Math.PI * 2);
    ctx.stroke();
  }
  if (!p.scanned) {
    ctx.strokeStyle = 'rgba(255, 184, 77, 0.5)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, p.radius + CONFIG.scanRange - 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = p.scanned ? COLORS.green : '#eaf2ff';
  ctx.fillText(p.scanned ? `✓ ${p.name}` : p.name, x, y - p.radius - 12);
}

function drawAnomaly(ctx, a, cam, time) {
  const x = a.x - cam.x;
  const y = a.y - cam.y;
  const pulse = 0.5 + 0.5 * Math.sin(a.pulse);
  ctx.strokeStyle = a.color;
  ctx.globalAlpha = 0.5 + pulse * 0.4;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, a.radius + 10 + pulse * 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, a.radius + 26 + pulse * 20, 0, Math.PI * 2);
  ctx.globalAlpha = 0.25;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = a.color;
  ctx.beginPath();
  ctx.arc(x, y, a.radius * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#04060f';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('?', x, y + 6);
  ctx.fillStyle = a.scanned ? COLORS.green : '#eaf2ff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(a.scanned ? `✓ ${a.name}` : a.name, x, y - a.radius - 30);
}

function drawGate(ctx, gate, cam, time) {
  const x = gate.x - cam.x;
  const y = gate.y - cam.y;
  ctx.strokeStyle = 'rgba(160, 190, 255, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(STAR.x - cam.x, STAR.y - cam.y, gate.orbit, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.15);
  ctx.strokeStyle = '#cfe0ff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, gate.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#7fa8e8';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * gate.radius, Math.sin(a) * gate.radius);
    ctx.lineTo(Math.cos(a) * (gate.radius + 16), Math.sin(a) * (gate.radius + 16));
    ctx.stroke();
  }
  ctx.fillStyle = '#0a1830';
  ctx.beginPath();
  ctx.arc(0, 0, gate.radius - 12, 0, Math.PI * 2);
  ctx.fill();
  const blink = Math.sin(time * 4) > 0;
  ctx.fillStyle = blink ? '#ff5e5e' : '#5be08a';
  ctx.beginPath();
  ctx.arc(gate.radius, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WAYFARER GATE', x, y - gate.radius - 24);
}

function drawBelt(ctx, system, cam) {
  for (const rock of system.belt) {
    const x = rock.x - cam.x;
    const y = rock.y - cam.y;
    if (x < -30 || x > CONFIG.viewW + 30 || y < -30 || y > CONFIG.viewH + 30) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = '#8d8d84';
    ctx.beginPath();
    rock.verts.forEach((v, i) => {
      const vx = Math.cos(v.a) * v.r * rock.size;
      const vy = Math.sin(v.a) * v.r * rock.size;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    });
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(-rock.size * 0.25, -rock.size * 0.25, rock.size * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawShip(ctx, ship, cam, time) {
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  // Engine flame: deterministic flicker from the clock, so a shot frame is
  // reproducible (no Math.random in the render path).
  if (ship.flame > 0.05) {
    const fl = 16 + ship.flame * 14;
    const fg = ctx.createLinearGradient(-10, 0, -10 - fl, 0);
    fg.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    fg.addColorStop(0.5, 'rgba(255, 140, 60, 0.7)');
    fg.addColorStop(1, 'rgba(255, 80, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-10 - fl, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a small white-and-teal dart.
  ctx.fillStyle = '#f2f7ff';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2fbfae';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-4, -4);
  ctx.lineTo(-4, 4);
  ctx.closePath();
  ctx.fill();
  // Cockpit window.
  ctx.fillStyle = '#12324a';
  ctx.beginPath();
  ctx.arc(7, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  // Blinking nav light, driven by the game clock so a shot frame is fixed.
  if (Math.sin(time * 3.5) > 0) {
    ctx.fillStyle = '#ff5e5e';
    ctx.beginPath();
    ctx.arc(-8, 0, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Scan ring around the ship while scanning.
  if (ship.scanTarget) {
    ctx.strokeStyle = 'rgba(91, 224, 138, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 26, -Math.PI / 2, -Math.PI / 2 + ship.scanTarget.scanProgress * Math.PI * 2);
    ctx.stroke();
  }
}

function drawParticles(ctx, particles, cam) {
  for (const p of particles) {
    const a = 1 - p.age / p.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function bar(ctx, x, y, w, h, frac, color, label, text) {
  ctx.fillStyle = 'rgba(10, 18, 38, 0.8)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
  ctx.strokeStyle = COLORS.panelBorder;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y - 5);
}

function drawHUD(ctx, state) {
  const { ship, scan, system } = state;
  const done = scannedCount(system);
  ctx.textAlign = 'left';
  // Top-left: survey, credits, fuel, hull.
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(12, 12, 300, 128);
  ctx.strokeStyle = COLORS.panelBorder;
  ctx.strokeRect(12.5, 12.5, 300, 128);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('SURVEY', 24, 34);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${done}/${SITE_COUNT}`, 24, 64);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('CREDITS', 170, 34);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(scan.credits.toLocaleString('en-US'), 170, 64);
  const fuelLow = ship.fuel < CONFIG.fuelLow;
  const fuelColor = fuelLow && Math.sin(state.time * 8) > 0 ? COLORS.red : (fuelLow ? '#ff9a3c' : COLORS.teal);
  bar(ctx, 24, 92, 126, 12, ship.fuel / CONFIG.fuelMax, fuelColor, 'FUEL', `${Math.round(ship.fuel)}%`);
  const hullColor = ship.hull < 30 ? COLORS.red : '#7fa8e8';
  bar(ctx, 174, 92, 126, 12, ship.hull / CONFIG.hullMax, hullColor, 'HULL', `${Math.round(ship.hull)}%`);
  // Cargo icons under the panel (textAlign is 'right' after bar(), reset it).
  if (scan.cargo.length) {
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`CARGO  ${scan.cargo.join(' · ')}`, 24, 132);
  }
  // Flare banner.
  if (state.events.flarePhase === 'warn') {
    ctx.fillStyle = 'rgba(60, 10, 0, 0.8)';
    const w = 420;
    ctx.fillRect((CONFIG.viewW - w) / 2, 14, w, 34);
    ctx.strokeStyle = '#ff9a3c';
    ctx.strokeRect((CONFIG.viewW - w) / 2 + 0.5, 14.5, w, 34);
    ctx.fillStyle = '#ffb84d';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ SOLAR FLARE INCOMING — TAKE COVER ⚠', CONFIG.viewW / 2, 37);
  }
  // Discovery toast (timed on the mission clock).
  if (scan.toast && state.missionTime < scan.toast.until) {
    ctx.fillStyle = COLORS.panel;
    const w = 560;
    ctx.fillRect((CONFIG.viewW - w) / 2, 96, w, 40);
    ctx.strokeStyle = COLORS.panelBorder;
    ctx.strokeRect((CONFIG.viewW - w) / 2 + 0.5, 96.5, w, 40);
    ctx.fillStyle = '#b8ffcf';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(scan.toast.text, CONFIG.viewW / 2, 122);
  }
  // Dock prompt.
  const dGate = Math.hypot(ship.x - system.gate.x, ship.y - system.gate.y);
  if (state.mode === 'playing' && dGate < CONFIG.dockRange) {
    const label = state.surveyComplete
      ? 'SURVEY COMPLETE — press E to dock and file'
      : 'Press E to dock — refuel (free)';
    ctx.fillStyle = COLORS.panel;
    ctx.fillRect(CONFIG.viewW / 2 - 240, CONFIG.viewH - 210, 480, 32);
    ctx.fillStyle = state.surveyComplete ? COLORS.green : COLORS.hudText;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, CONFIG.viewW / 2, CONFIG.viewH - 188);
  }
  // Bottom-left: discovery log, newest first.
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(12, CONFIG.viewH - 118, 420, 106);
  ctx.strokeStyle = COLORS.panelBorder;
  ctx.strokeRect(12.5, CONFIG.viewH - 117.5, 420, 106);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', 24, CONFIG.viewH - 96);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '14px system-ui, sans-serif';
  const lines = scan.log.slice(0, 4);
  lines.forEach((entry, i) => {
    ctx.fillText(`${formatTime(entry.time)} — ${entry.text}`, 24, CONFIG.viewH - 74 + i * 20);
  });
  if (!lines.length) {
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('Nothing logged yet — fly to a world and hold Space to scan.', 24, CONFIG.viewH - 74);
  }
  drawMinimap(ctx, state);
}

function drawMinimap(ctx, state) {
  const { system, ship } = state;
  const w = 230;
  const h = 150;
  const x0 = CONFIG.viewW - w - 12;
  const y0 = CONFIG.viewH - h - 12;
  // One uniform scale, centred, so no orbit spills outside the panel.
  const scale = Math.min(w / CONFIG.worldW, h / CONFIG.worldH);
  const ox = x0 + (w - CONFIG.worldW * scale) / 2;
  const oy = y0 + (h - CONFIG.worldH * scale) / 2;
  ctx.fillStyle = 'rgba(6, 12, 26, 0.82)';
  ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = COLORS.panelBorder;
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, w, h);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STAR CHART', x0 + 8, y0 + 15);
  const px = (wx) => ox + wx * scale;
  const py = (wy) => oy + wy * scale;
  // Star.
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath();
  ctx.arc(px(STAR.x), py(STAR.y), 6, 0, Math.PI * 2);
  ctx.fill();
  // Orbits.
  ctx.strokeStyle = 'rgba(160, 190, 255, 0.18)';
  for (const p of system.planets) {
    ctx.beginPath();
    ctx.arc(px(STAR.x), py(STAR.y), p.orbit * scale, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Belt.
  ctx.strokeStyle = 'rgba(150, 150, 140, 0.4)';
  ctx.beginPath();
  ctx.arc(px(STAR.x), py(STAR.y), 1270 * scale, 0, Math.PI * 2);
  ctx.stroke();
  // Sites: green scanned, amber unscanned.
  for (const p of system.planets) {
    ctx.fillStyle = p.scanned ? COLORS.green : COLORS.amber;
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), p.scanned ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const a of system.anomalies) {
    ctx.fillStyle = a.scanned ? COLORS.green : COLORS.amber;
    ctx.fillRect(px(a.x) - 3, py(a.y) - 3, 6, 6);
  }
  // Gate.
  ctx.strokeStyle = '#cfe0ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(px(system.gate.x), py(system.gate.y), 4, 0, Math.PI * 2);
  ctx.stroke();
  // The Lantern, bright and unmistakable.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px(ship.x), py(ship.y), 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.teal;
  ctx.beginPath();
  ctx.arc(px(ship.x), py(ship.y), 6.5, 0, Math.PI * 2);
  ctx.stroke();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(5, 10, 24, 0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COLORS.panelBorder;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function drawTitle(ctx, state) {
  panel(ctx, 290, 130, 700, 460);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.teal;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('KESTREL REACH', CONFIG.viewW / 2, 220);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('nine worlds, one small ship — survey them all and come home', CONFIG.viewW / 2, 258);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Fly with Arrow keys / WASD — or hold the mouse to steer toward it', CONFIG.viewW / 2, 320);
  ctx.fillText('Hold SPACE near a planet or anomaly to scan it', CONFIG.viewW / 2, 348);
  ctx.fillText('Dock at Wayfarer Gate with E when your survey is complete', CONFIG.viewW / 2, 376);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const blink = Math.sin(state.time * 3) > -0.2;
  if (blink) ctx.fillText('Press ENTER to launch', CONFIG.viewW / 2, 436);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`Best credits: ${state.bestCredits == null ? '—' : state.bestCredits.toLocaleString('en-US')}`, CONFIG.viewW / 2, 480);
  ctx.fillText('P pause · M mute · R restart', CONFIG.viewW / 2, 516);
}

function drawResults(ctx, state) {
  const { scan } = state;
  panel(ctx, 330, 90, 620, 540);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.green;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('SURVEY COMPLETE', CONFIG.viewW / 2, 160);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`SURVEY ${scannedCount(state.system)}/9`, CONFIG.viewW / 2, 210);
  ctx.fillStyle = '#ffd27a';
  ctx.fillText(`CREDITS ${scan.credits.toLocaleString('en-US')}`, CONFIG.viewW / 2, 246);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(`Mission time ${formatTime(state.missionTime)}`, CONFIG.viewW / 2, 278);
  ctx.textAlign = 'left';
  ctx.font = '17px system-ui, sans-serif';
  scan.discoveries.forEach((d, i) => {
    ctx.fillStyle = COLORS.hudText;
    // Anomalies carry their name twice (discovery == site name); show it once.
    const label = d.name === d.where ? d.name : `${d.name} — ${d.where}`;
    ctx.fillText(label, 400, 316 + i * 26);
    ctx.fillStyle = '#ffd27a';
    ctx.textAlign = 'right';
    ctx.fillText(`+${d.credits} cr`, 880, 316 + i * 26);
    ctx.textAlign = 'left';
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.teal;
  ctx.font = 'bold 20px system-ui, sans-serif';
  if (Math.sin(state.time * 3) > -0.2) ctx.fillText('Press R to fly again', CONFIG.viewW / 2, 600);
}

function drawLost(ctx, state) {
  panel(ctx, 340, 220, 600, 280);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.red;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('SHIP LOST', CONFIG.viewW / 2, 310);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`The Lantern is wrecked — survey kept as a partial score.`, CONFIG.viewW / 2, 356);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`SURVEY ${scannedCount(state.system)}/9 · CREDITS ${state.scan.credits.toLocaleString('en-US')}`, CONFIG.viewW / 2, 396);
  ctx.fillStyle = COLORS.teal;
  ctx.font = 'bold 20px system-ui, sans-serif';
  if (Math.sin(state.time * 3) > -0.2) ctx.fillText('Press R to fly again', CONFIG.viewW / 2, 448);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.55)';
  ctx.fillRect(0, 0, CONFIG.viewW, CONFIG.viewH);
  panel(ctx, 440, 280, 400, 160);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', CONFIG.viewW / 2, 350);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Press P to resume', CONFIG.viewW / 2, 392);
}

// The whole frame: world, then HUD, then the screen for the current mode.
export function drawFrame(ctx, state) {
  const cam = state.camera;
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawStarfield(ctx, state.system, cam, state.time);
  drawBelt(ctx, state.system, cam);
  drawStar(ctx, cam);
  for (const p of state.system.planets) drawPlanet(ctx, p, cam, state.time);
  for (const a of state.system.anomalies) drawAnomaly(ctx, a, cam, state.time);
  drawGate(ctx, state.system.gate, cam, state.time);
  drawParticles(ctx, state.particles, cam);
  if (state.mode !== 'title') drawShip(ctx, state.ship, cam, state.time);
  ctx.restore();

  // Solar flare wash over everything.
  if (state.events.flarePhase === 'flare') {
    const a = 0.22 + 0.08 * Math.sin(state.time * 10);
    ctx.fillStyle = `rgba(255, 200, 120, ${a})`;
    ctx.fillRect(0, 0, CONFIG.viewW, CONFIG.viewH);
  }
  if (state.mode === 'title') {
    drawTitle(ctx, state);
    return;
  }
  drawHUD(ctx, state);
  if (state.mode === 'results') drawResults(ctx, state);
  else if (state.mode === 'lost') drawLost(ctx, state);
  else if (state.mode === 'paused') drawPaused(ctx);
}
