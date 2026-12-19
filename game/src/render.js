// Canvas rendering: one calm sea-sky palette, everything drawn in code.
// Chase view: the camera sits behind the plane, the horizon stays put, and
// the archipelago, rings and strips project toward the pilot.

import { VIEW, PALETTE } from './config.js';
import { project, cameraFor, byDistanceDesc } from './world.js';
import { clamp, lerp } from './random.js';

export class Renderer {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.propAngle = 0;
  }

  burst(x, y, n, color, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.3 + Math.random() * 0.7) * speed;
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.25,
        life: 0.5 + Math.random() * 0.7, age: 0,
        r: 2 + Math.random() * 5, color,
      });
    }
  }

  smoke(x, y) {
    this.particles.push({
      x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 12, vy: -18 - Math.random() * 14,
      life: 1.4, age: 0, r: 5 + Math.random() * 6, color: 'rgba(60,60,64,0.55)',
    });
  }

  stepParticles(dt) {
    for (const pt of this.particles) {
      pt.age += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy -= 6 * dt;
    }
    this.particles = this.particles.filter((pt) => pt.age < pt.life);
  }

  drawParticles() {
    const ctx = this.ctx;
    for (const pt of this.particles) {
      const a = 1 - pt.age / pt.life;
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * (1 + pt.age * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawSkySun(ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.HORIZON_Y + 40);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyHorizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.W, VIEW.HORIZON_Y + 2);
    // Low morning sun over the sea.
    const sx = VIEW.W * 0.78;
    const sy = VIEW.HORIZON_Y - 120;
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 150);
    glow.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
    glow.addColorStop(0.25, 'rgba(255, 214, 120, 0.55)');
    glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 160, sy - 160, 320, 320);
    ctx.fillStyle = '#ffedb0';
    ctx.beginPath();
    ctx.arc(sx, sy, 26, 0, Math.PI * 2);
    ctx.fill();
    void t;
  }

  drawSea(ctx, t) {
    const g = ctx.createLinearGradient(0, VIEW.HORIZON_Y, 0, VIEW.H);
    g.addColorStop(0, PALETTE.seaShallow);
    g.addColorStop(0.25, '#1a7d8f');
    g.addColorStop(1, PALETTE.seaDeep);
    ctx.fillStyle = g;
    ctx.fillRect(0, VIEW.HORIZON_Y, VIEW.W, VIEW.H - VIEW.HORIZON_Y);
    // Sun glitter on the water.
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#ffe9a8';
    for (let i = 0; i < 26; i += 1) {
      const wob = Math.sin(t * 1.3 + i * 2.7) * 14;
      const y = VIEW.HORIZON_Y + 26 + ((i * 37) % 300);
      const w = 26 + ((i * 53) % 60);
      ctx.fillRect(VIEW.W * 0.78 - w / 2 + wob, y, w, 2.5);
    }
    ctx.restore();
  }

  drawClouds(ctx, world, cam, t) {
    const items = byDistanceDesc(cam, world.clouds);
    for (const c of items) {
      const p = project(cam, c.x, c.z, c.alt);
      if (!p || p.y < -80 || p.y > VIEW.H + 80) continue;
      const r = Math.max(6, c.r * p.s);
      if (r < 4) continue;
      ctx.save();
      ctx.globalAlpha = clamp(0.85 - p.fwd / 9000, 0.12, 0.85);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r, r * 0.42, 0, 0, Math.PI * 2);
      ctx.ellipse(p.x - r * 0.55, p.y + r * 0.1, r * 0.6, r * 0.3, 0, 0, Math.PI * 2);
      ctx.ellipse(p.x + r * 0.55, p.y + r * 0.08, r * 0.65, r * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    void t;
  }

  drawReefs(ctx, world, cam) {
    for (const rf of byDistanceDesc(cam, world.reefs)) {
      const p = project(cam, rf.x, rf.z, 0);
      if (!p) continue;
      const r = rf.r * p.s;
      if (r < 2) continue;
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = PALETTE.seaFoam;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r, r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawIslands(ctx, world, cam, plane) {
    for (const isle of byDistanceDesc(cam, world.islands)) {
      const p = project(cam, isle.x, isle.z, 0);
      if (!p) continue;
      const r = isle.r * p.s;
      if (r < 3) continue;
      const cy = p.y;
      // Soft shadow on the sea.
      ctx.save();
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = '#06283d';
      ctx.beginPath();
      ctx.ellipse(p.x, cy + r * 0.06, r * 1.06, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Sand ring, then jungle, then the high ground.
      ctx.fillStyle = PALETTE.sand;
      ctx.beginPath();
      ctx.ellipse(p.x, cy, r, r * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.grass;
      ctx.beginPath();
      ctx.ellipse(p.x, cy - r * 0.05, r * 0.86, r * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.jungle;
      ctx.beginPath();
      ctx.ellipse(p.x, cy - r * 0.1, r * 0.6, r * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
      if (isle.volcano) {
        // Merapi: a cone with a smoking top, drawn in profile.
        const h = Math.max(10, isle.height * p.s * 1.6);
        ctx.fillStyle = PALETTE.volcano;
        ctx.beginPath();
        ctx.moveTo(p.x - r * 0.5, cy - r * 0.08);
        ctx.lineTo(p.x, cy - r * 0.08 - h);
        ctx.lineTo(p.x + r * 0.5, cy - r * 0.08);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#e8e2d2';
        ctx.beginPath();
        ctx.moveTo(p.x - r * 0.12, cy - r * 0.08 - h * 0.82);
        ctx.lineTo(p.x, cy - r * 0.08 - h);
        ctx.lineTo(p.x + r * 0.12, cy - r * 0.08 - h * 0.82);
        ctx.closePath();
        ctx.fill();
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = '#cfd6da';
        ctx.beginPath();
        ctx.ellipse(p.x + Math.sin(plane.time * 0.7) * 6, cy - r * 0.08 - h - 8, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Island name, readable while it is near.
      if (r > 26) {
        ctx.save();
        ctx.font = `600 ${Math.max(11, Math.min(17, r * 0.16))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.strokeStyle = 'rgba(6,40,61,0.7)';
        ctx.lineWidth = 3;
        const label = isle.name.toUpperCase();
        ctx.strokeText(label, p.x, cy - r * 0.52);
        ctx.fillText(label, p.x, cy - r * 0.52);
        ctx.restore();
      }
    }
    // Palms: small dots with a trunk tick, only when close enough to read.
    for (const palm of world.palms) {
      const p = project(cam, palm.x, palm.z, 2);
      if (!p) continue;
      const s = palm.s * p.s * 3.2;
      if (s < 2.5) continue;
      ctx.save();
      ctx.strokeStyle = '#5a3d24';
      ctx.lineWidth = Math.max(1, s * 0.16);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x, p.y - s);
      ctx.stroke();
      ctx.fillStyle = '#2f7a33';
      ctx.beginPath();
      ctx.arc(p.x, p.y - s, s * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawRunway(ctx, world, cam) {
    for (const rw of world.runways) {
      const h = (rw.headingDeg * Math.PI) / 180;
      const fx = Math.sin(h);
      const fz = Math.cos(h);
      const rx = Math.cos(h);
      const rz = -Math.sin(h);
      const corners = [];
      let ok = true;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const wx = rw.x + fx * (a * rw.length) / 2 + rx * (b * rw.width) / 2;
        const wz = rw.z + fz * (a * rw.length) / 2 + rz * (b * rw.width) / 2;
        const p = project(cam, wx, wz, rw.alt);
        if (!p) { ok = false; break; }
        corners.push(p);
      }
      if (!ok) continue;
      ctx.save();
      ctx.fillStyle = '#3d4450';
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      for (let i = 1; i < 4; i += 1) ctx.lineTo(corners[i].x, corners[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f2f7fa';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Centreline dashes.
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 12]);
      ctx.beginPath();
      const mid1 = project(cam, rw.x - fx * rw.length * 0.42, rw.z - fz * rw.length * 0.42, rw.alt);
      const mid2 = project(cam, rw.x + fx * rw.length * 0.42, rw.z + fz * rw.length * 0.42, rw.alt);
      if (mid1 && mid2) {
        ctx.moveTo(mid1.x, mid1.y);
        ctx.lineTo(mid2.x, mid2.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  drawRings(ctx, world, cam, mission) {
    world.rings.forEach((ring, i) => {
      const passed = mission.id === 'rings' && i < mission.ringsPassed;
      const next = mission.id === 'rings' && i === mission.ringOrder;
      if (mission.id !== 'rings' && passed) return;
      const p = project(cam, ring.x, ring.z, ring.alt);
      if (!p) return;
      const r = ring.r * p.s;
      if (r < 2) return;
      ctx.save();
      if (passed) {
        ctx.globalAlpha = 0.22;
      } else if (next) {
        ctx.globalAlpha = 1;
        ctx.shadowColor = PALETTE.gold;
        ctx.shadowBlur = 18 + Math.sin(performance.now() / 180) * 6;
      } else {
        ctx.globalAlpha = 0.55;
      }
      ctx.strokeStyle = next ? PALETTE.gold : '#ffdf8a';
      ctx.lineWidth = Math.max(2, r * 0.14);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r, r * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      if (next && r > 14) {
        ctx.fillStyle = '#fff3c4';
        ctx.font = `700 ${Math.max(12, r * 0.42)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(String(i + 1), p.x, p.y - r * 0.85);
      }
      ctx.restore();
    });
  }

  // The bush plane, rear chase view, banking with roll and nosing with pitch.
  drawPlane(ctx, plane, dt) {
    const cx = VIEW.W / 2;
    const cy = 560 + plane.pitch * -160;
    const bank = plane.roll;
    this.propAngle += dt * (18 + plane.throttle * 60);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(bank * 0.55);
    const s = 1.0;
    // Pontoons.
    ctx.fillStyle = '#8a6f4d';
    ctx.beginPath();
    ctx.roundRect(-64 * s, 52 * s, 34 * s, 12 * s, 6 * s);
    ctx.roundRect(30 * s, 52 * s, 34 * s, 12 * s, 6 * s);
    ctx.fill();
    ctx.fillStyle = '#6b543a';
    ctx.fillRect(-64 * s, 46 * s, 34 * s, 4 * s);
    ctx.fillRect(30 * s, 46 * s, 34 * s, 4 * s);
    // Fuselage (rear view: a tapered body with a lit cabin).
    const body = ctx.createLinearGradient(0, -46, 0, 48);
    body.addColorStop(0, PALETTE.planeCream);
    body.addColorStop(0.55, PALETTE.planeRed);
    body.addColorStop(1, '#7e2318');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-16, -46);
    ctx.quadraticCurveTo(0, -54, 16, -46);
    ctx.lineTo(20, 30);
    ctx.quadraticCurveTo(0, 48, -20, 30);
    ctx.closePath();
    ctx.fill();
    // Cabin windows, lit amber.
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.roundRect(-11, -38, 22, 16, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(20,40,60,0.35)';
    ctx.fillRect(-1.5, -38, 3, 16);
    // High wing.
    ctx.fillStyle = PALETTE.planeRed;
    ctx.beginPath();
    ctx.roundRect(-118, -34, 236, 15, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(-118, -34, 236, 4);
    // Wing tip lights.
    ctx.fillStyle = '#ff4d4d';
    ctx.beginPath();
    ctx.arc(-116, -27, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#37e08a';
    ctx.beginPath();
    ctx.arc(116, -27, 4, 0, Math.PI * 2);
    ctx.fill();
    // Tail fin.
    ctx.fillStyle = PALETTE.planeRed;
    ctx.beginPath();
    ctx.moveTo(-14, 26);
    ctx.lineTo(0, -6);
    ctx.lineTo(14, 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.planeCream;
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PK-ARK', 0, 22);
    // Spinning prop disc (front of the plane, seen edge-on from behind as
    // a bright blur above the nose).
    ctx.save();
    ctx.globalAlpha = 0.28 + plane.throttle * 0.2;
    ctx.fillStyle = '#dfe9ef';
    ctx.beginPath();
    ctx.ellipse(0, -52, 30 + Math.sin(this.propAngle) * 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  // Rain streaks for the storm mission.
  drawRain(ctx, t, intensity) {
    if (intensity <= 0) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(200,220,235,0.4)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 60 * intensity; i += 1) {
      const x = ((i * 197.3 + t * 900) % (VIEW.W + 80)) - 40;
      const y = ((i * 131.7 + t * 1400) % (VIEW.H + 60)) - 30;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 8, y + 22);
      ctx.stroke();
    }
    ctx.restore();
  }

  render(state) {
    const { ctx } = this;
    const { world, plane, mission, t } = state;
    const cam = cameraFor(plane);
    ctx.clearRect(0, 0, VIEW.W, VIEW.H);
    this.drawSkySun(ctx, t);
    this.drawSea(ctx, t);
    this.drawClouds(ctx, world, cam, t);
    this.drawReefs(ctx, world, cam);
    this.drawIslands(ctx, world, cam, plane);
    this.drawRunway(ctx, world, cam);
    this.drawRings(ctx, world, cam, mission);
    this.stepParticles(1 / 60);
    this.drawParticles();
    const crashed = plane.mode === 'crashed' || plane.mode === 'ditched';
    if (!crashed) this.drawPlane(ctx, plane, 1 / 60);
    if (mission.id === 'storm' && state.screen === 'play') this.drawRain(ctx, t, 0.8);
    void lerp;
  }
}
