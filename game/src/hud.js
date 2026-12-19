// HUD and instruments: big labelled numerals on top, a lit instrument
// panel along the bottom, banners in the middle, and the title / win /
// lose screens. Instruments must look flown, not drawn: dials with needles,
// a working attitude ball, a compass tape.

import { VIEW, PALETTE, MISSIONS } from './config.js';
import { formatHeading, formatTime, clamp } from './random.js';
import { objectiveText, missionName } from './missions.js';

const PANEL_Y = 668;
const PANEL_H = 132;

export function drawTopBar(ctx, plane, mission, score) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 28, 0.55)';
  ctx.fillRect(0, 0, VIEW.W, 54);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.white;
  ctx.font = '700 26px system-ui, sans-serif';
  const alt = Math.max(0, Math.round(plane.alt));
  const spd = Math.round(plane.speed * 3.6);
  ctx.fillText(`ALT ${alt}m`, 18, 28);
  ctx.fillText(`SPD ${spd} km/h`, 200, 28);
  ctx.fillText(`HDG ${formatHeading(plane.heading)}°`, 430, 28);
  ctx.textAlign = 'right';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3f0';
  ctx.fillText(`${missionName(mission.id)}  •  SCORE ${score}`, VIEW.W - 18, 20);
  ctx.font = '500 15px system-ui, sans-serif';
  ctx.fillText(objectiveText(mission, mission.id), VIEW.W - 18, 42);
  ctx.restore();
}

function dial(ctx, cx, cy, r, label, valueText, frac, color, warn) {
  ctx.save();
  ctx.translate(cx, cy);
  // Lit dial face.
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
  g.addColorStop(0, '#16283c');
  g.addColorStop(1, '#0a1624');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = warn ? PALETTE.litRed : PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Ticks.
  ctx.strokeStyle = 'rgba(220,235,245,0.7)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 10; i += 1) {
    const a = -Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
    ctx.lineTo(Math.cos(a) * (r - 10), Math.sin(a) * (r - 10));
    ctx.stroke();
  }
  // Needle.
  const na = -Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(na) * (r - 12), Math.sin(na) * (r - 12));
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Label + digital value.
  ctx.fillStyle = '#9db8cc';
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, r * 0.52);
  ctx.fillStyle = color;
  ctx.font = '700 15px system-ui, monospace';
  ctx.fillText(valueText, 0, r * 0.82);
  ctx.restore();
}

function attitudeBall(ctx, cx, cy, r, roll, pitch) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.rotate(-roll);
  const py = clamp(pitch, -0.4, 0.4) * r * 2.2;
  ctx.fillStyle = '#3f8fd2';
  ctx.fillRect(-r, -r + py, r * 2, r - py);
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(-r, py, r * 2, r - py + r);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-r, py);
  ctx.lineTo(r, py);
  ctx.stroke();
  ctx.rotate(roll);
  // Fixed aircraft symbol.
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-r * 0.55, 0);
  ctx.lineTo(-r * 0.18, 0);
  ctx.moveTo(r * 0.18, 0);
  ctx.lineTo(r * 0.55, 0);
  ctx.moveTo(0, -4);
  ctx.lineTo(0, 4);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#9db8cc';
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', cx, cy + r + 13);
  ctx.restore();
}

function compassTape(ctx, cx, y, w, heading) {
  ctx.save();
  ctx.fillStyle = '#0a1624';
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, y, w, 34, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.rect(cx - w / 2, y, w, 34);
  ctx.clip();
  const deg = ((heading * 180) / Math.PI % 360 + 360) % 360;
  const pxPerDeg = w / 120;
  for (let d = -60; d <= 60; d += 5) {
    const hd = Math.round((deg + d) / 5) * 5;
    const off = (hd - deg) * pxPerDeg;
    const x = cx + off;
    const major = hd % 30 === 0;
    ctx.strokeStyle = major ? '#e8f2f8' : 'rgba(180,200,215,0.5)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x, y + (major ? 16 : 11));
    ctx.stroke();
    if (major) {
      const names = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
      const label = names[((hd % 360) + 360) % 360] || String(((hd % 360) + 360) % 360).padStart(3, '0');
      ctx.fillStyle = '#e8f2f8';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, y + 28);
    }
  }
  ctx.restore();
  ctx.save();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(cx - 6, y - 2);
  ctx.lineTo(cx + 6, y - 2);
  ctx.lineTo(cx, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawInstruments(ctx, plane, mission) {
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, PANEL_Y, VIEW.W, PANEL_H);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, PANEL_Y);
  ctx.lineTo(VIEW.W, PANEL_Y);
  ctx.stroke();
  const cy = PANEL_Y + 58;
  // Attitude ball.
  attitudeBall(ctx, 90, cy, 46, plane.roll, plane.pitch);
  // Altimeter (0–600 m), airspeed (0–360 km/h).
  dial(ctx, 235, cy, 46, 'ALTITUDE m', String(Math.max(0, Math.round(plane.alt))), clamp(plane.alt / 600, 0, 1), PALETTE.litGreen, plane.alt < 40 && plane.mode === 'air');
  dial(ctx, 360, cy, 46, 'AIRSPEED km/h', String(Math.round(plane.speed * 3.6)), clamp((plane.speed * 3.6) / 360, 0, 1), PALETTE.litAmber, plane.speed * 3.6 < 110 && plane.mode === 'air');
  // Compass tape.
  compassTape(ctx, 560, PANEL_Y + 34, 260, plane.heading);
  ctx.fillStyle = '#9db8cc';
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HEADING', 560, PANEL_Y + 84);
  // Fuel + damage gauges.
  const fuelX = 760;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9db8cc';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('FUEL', fuelX, PANEL_Y + 22);
  ctx.fillStyle = '#0a1624';
  ctx.fillRect(fuelX, PANEL_Y + 30, 150, 14);
  const fuelFrac = clamp(plane.fuel / 100, 0, 1);
  ctx.fillStyle = fuelFrac < 0.25 ? PALETTE.litRed : PALETTE.litGreen;
  ctx.fillRect(fuelX, PANEL_Y + 30, 150 * fuelFrac, 14);
  ctx.fillStyle = PALETTE.white;
  ctx.font = '700 12px system-ui, monospace';
  ctx.fillText(`${Math.round(plane.fuel)}%`, fuelX + 158, PANEL_Y + 42);
  ctx.fillStyle = '#9db8cc';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('DAMAGE', fuelX, PANEL_Y + 66);
  ctx.fillStyle = '#0a1624';
  ctx.fillRect(fuelX, PANEL_Y + 74, 150, 14);
  ctx.fillStyle = plane.damage > 60 ? PALETTE.litRed : PALETTE.litAmber;
  ctx.fillRect(fuelX, PANEL_Y + 74, 150 * clamp(plane.damage / 100, 0, 1), 14);
  ctx.fillStyle = PALETTE.white;
  ctx.font = '700 12px system-ui, monospace';
  ctx.fillText(`${Math.round(plane.damage)}%`, fuelX + 158, PANEL_Y + 86);
  // Throttle + flaps + time.
  const tx = 980;
  ctx.fillStyle = '#9db8cc';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('THROTTLE', tx, PANEL_Y + 22);
  ctx.fillStyle = '#0a1624';
  ctx.fillRect(tx, PANEL_Y + 30, 150, 14);
  ctx.fillStyle = PALETTE.litAmber;
  ctx.fillRect(tx, PANEL_Y + 30, 150 * plane.throttle, 14);
  ctx.fillStyle = PALETTE.white;
  ctx.font = '700 12px system-ui, monospace';
  ctx.fillText(`${Math.round(plane.throttle * 100)}%`, tx + 158, PANEL_Y + 42);
  ctx.fillStyle = '#9db8cc';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText(`FLAPS ${plane.flaps ? 'DOWN' : 'UP'}  •  TIME ${formatTime(mission.timeLeft)}`, tx, PANEL_Y + 66);
  ctx.fillStyle = '#cfe3f0';
  ctx.font = '500 12px system-ui, sans-serif';
  ctx.fillText('W/S throttle  •  arrows fly  •  Space brake  •  F flaps', tx, PANEL_Y + 88);
  ctx.restore();
}

export function drawBanner(ctx, mission) {
  if (mission.bannerT <= 0 || !mission.banner) return;
  ctx.save();
  ctx.globalAlpha = clamp(mission.bannerT, 0, 1);
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(mission.banner).width + 48;
  ctx.fillStyle = 'rgba(8,16,28,0.72)';
  ctx.beginPath();
  ctx.roundRect(VIEW.W / 2 - w / 2, 84, w, 52, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(mission.banner, VIEW.W / 2, 118);
  ctx.restore();
}

export function drawWarnings(ctx, plane, mission) {
  const warns = [];
  if (plane.fuel > 0 && plane.fuel < 25 && plane.mode === 'air') warns.push('LOW FUEL');
  if (plane.mode === 'air' && plane.speed * 3.6 < 110) warns.push('STALL — NOSE DOWN, ADD POWER');
  if (plane.mode === 'air' && plane.alt < 45 && plane.verticalSpeed < -3) warns.push('PULL UP');
  if (plane.damage > 60) warns.push('AIRFRAME CRITICAL');
  if (warns.length === 0) return;
  ctx.save();
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const text = warns.join('   •   ');
  ctx.fillStyle = Math.floor(performance.now() / 350) % 2 === 0 ? PALETTE.litRed : '#ffb0a8';
  ctx.fillText(text, VIEW.W / 2, 168);
  ctx.restore();
}

export function drawTitleScreen(ctx, selected, best) {
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.H);
  g.addColorStop(0, 'rgba(10, 30, 55, 0.88)');
  g.addColorStop(1, 'rgba(6, 18, 32, 0.94)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('M A K E . F U N   •   B E S T   F L I G H T   G A M E', VIEW.W / 2, 92);
  ctx.fillStyle = PALETTE.white;
  ctx.font = '800 84px system-ui, sans-serif';
  ctx.fillText('ARUNIKA', VIEW.W / 2, 180);
  ctx.font = '800 84px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('COURIER', VIEW.W / 2, 262);
  ctx.fillStyle = '#cfe3f0';
  ctx.font = '500 21px system-ui, sans-serif';
  ctx.fillText('A bush-plane courier over the coral archipelago of Kepulauan Arunika.', VIEW.W / 2, 306);
  ctx.font = '500 17px system-ui, sans-serif';
  ctx.fillText('Bank through golden rings, nurse your fuel, and set her down on short island strips.', VIEW.W / 2, 334);
  MISSIONS.forEach((m, i) => {
    const y = 400 + i * 74;
    const sel = i === selected;
    ctx.fillStyle = sel ? 'rgba(255, 201, 60, 0.16)' : 'rgba(255,255,255,0.04)';
    ctx.strokeStyle = sel ? PALETTE.gold : 'rgba(160,190,210,0.35)';
    ctx.lineWidth = sel ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(VIEW.W / 2 - 330, y - 28, 660, 58, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = sel ? PALETTE.gold : '#9db8cc';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}  ${m.name}`, VIEW.W / 2 - 306, y + 1);
    ctx.fillStyle = '#cfe3f0';
    ctx.font = '500 15px system-ui, sans-serif';
    ctx.fillText(m.tagline, VIEW.W / 2 - 306, y + 22);
    if (sel) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('ENTER ▸', VIEW.W / 2 + 306, y + 8);
    }
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9db8cc';
  ctx.font = '500 15px system-ui, sans-serif';
  ctx.fillText('W/S throttle  •  ↑↓ pitch  •  ←→ bank  •  Space airbrake  •  F flaps  •  M mute  •  click a mission or press 1–3', VIEW.W / 2, 652);
  if (best > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE ${best}`, VIEW.W / 2, 690);
  }
  ctx.restore();
}

export function drawEndScreen(ctx, mission, score, best, won) {
  ctx.save();
  ctx.fillStyle = won ? 'rgba(8, 40, 26, 0.82)' : 'rgba(48, 12, 10, 0.82)';
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? PALETTE.litGreen : PALETTE.litRed;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText(won ? 'SORTIE COMPLETE' : 'SORTIE LOST', VIEW.W / 2, 250);
  ctx.fillStyle = PALETTE.white;
  ctx.font = '500 22px system-ui, sans-serif';
  const lines = mission.endReason.split(' — ');
  ctx.fillText(lines[0] || mission.endReason, VIEW.W / 2, 310);
  if (lines[1]) ctx.fillText(lines[1], VIEW.W / 2, 342);
  ctx.font = '700 34px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`SCORE ${score}`, VIEW.W / 2, 420);
  ctx.fillStyle = '#cfe3f0';
  ctx.font = '500 18px system-ui, sans-serif';
  ctx.fillText(`Best ${best}  •  ${missionName(mission.id)}`, VIEW.W / 2, 462);
  ctx.fillStyle = '#9db8cc';
  ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillText('Press R to fly again  •  Enter for the mission list', VIEW.W / 2, 540);
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 16, 28, 0.7)';
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.white;
  ctx.font = '800 56px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.W / 2, 380);
  ctx.fillStyle = '#9db8cc';
  ctx.font = '500 18px system-ui, sans-serif';
  ctx.fillText('Press P to keep flying', VIEW.W / 2, 424);
  ctx.restore();
}
