// ARUNIKA COURIER — game loop, screens, and wiring.
// Title → fly the sortie → win/lose → fly again. Keyboard + mouse.
// Exposes window.__game for the maker's playtest harness (snapshot()).

import { VIEW, MISSIONS, RUNWAYS } from './config.js';
import { createWorld } from './world.js';
import { createPlane, stepPlane, toggleFlapsOnKey } from './physics.js';
import { createMission, stepMission } from './missions.js';
import { Renderer } from './render.js';
import { drawTopBar, drawInstruments, drawBanner, drawWarnings, drawTitleScreen, drawEndScreen, drawPaused } from './hud.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { autopilotSteer, nextTarget, applyShot, shotReady } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  canvas.width = VIEW.W;
  canvas.height = VIEW.H;
}

class Game {
  constructor() {
    fitCanvas();
    this.input = new Input(canvas);
    this.audio = new AudioEngine();
    this.renderer = new Renderer(canvas);
    this.screen = 'title'; // title | play | paused | end
    this.selected = 0;
    this.missionDef = MISSIONS[0];
    this.world = createWorld('rings');
    this.plane = null;
    this.mission = null;
    this.t = 0;
    this.last = performance.now();
    this.best = 0;
    try {
      this.best = Number(window.localStorage.getItem('arunika-best') || 0) || 0;
    } catch {
      this.best = 0;
    }
    this.autopilot = null; // 'fly' | 'idle' | null
    this.shot = new URLSearchParams(window.location.search).get('shot');
    this.shotMode = null;
    this.crashFxDone = false;
    this.particlesDone = false;
    if (this.shot) {
      this.shotMode = applyShot(this, this.shot);
      if (this.shot === 'title') this.screen = 'title';
      else this.screen = 'play';
      if (this.shotMode === 'fly') this.autopilot = 'fly';
      if (this.shotMode === 'idle') this.autopilot = 'idle';
    }
    this.raf = this.raf.bind(this);
    requestAnimationFrame(this.raf);
  }

  startMission(num) {
    const def = MISSIONS[num - 1];
    this.missionDef = def;
    this.world = createWorld(def.id);
    const rw = RUNWAYS.find((r) => r.id === def.startRunway);
    this.plane = createPlane(rw, def.startHeadingDeg);
    this.mission = createMission(def.id);
    this.screen = 'play';
    this.crashFxDone = false;
    this.audio.ensure();
  }

  endMission() {
    this.screen = 'end';
    const score = this.mission.score;
    if (score > this.best) {
      this.best = score;
      try {
        window.localStorage.setItem('arunika-best', String(score));
      } catch {
        /* storage unavailable: best score is session-only */
      }
    }
    if (this.mission.state === 'won') this.audio.winJingle();
  }

  snapshot() {
    if (!this.plane || !this.mission) {
      return { screen: this.screen, over: this.screen === 'end' };
    }
    return {
      screen: this.screen,
      mission: this.mission.id,
      alt: Math.round(this.plane.alt),
      speed: Math.round(this.plane.speed * 3.6),
      heading: Math.round(((this.plane.heading * 180) / Math.PI % 360 + 360) % 360),
      fuel: Math.round(this.plane.fuel),
      damage: Math.round(this.plane.damage),
      mode: this.plane.mode,
      rings: this.mission.ringsPassed,
      hop: this.mission.hopIndex,
      score: this.mission.score,
      timeLeft: Math.round(this.mission.timeLeft),
      state: this.mission.state,
      over: this.screen === 'end',
    };
  }

  step(dt) {
    this.t += dt;
    if (this.screen === 'title') {
      const input = this.input;
      if (input.wasPressed('Digit1', 'Numpad1')) this.selected = 0;
      if (input.wasPressed('Digit2', 'Numpad2')) this.selected = 1;
      if (input.wasPressed('Digit3', 'Numpad3')) this.selected = 2;
      if (input.wasPressed('ArrowUp', 'KeyW')) this.selected = (this.selected + 2) % 3;
      if (input.wasPressed('ArrowDown', 'KeyS')) this.selected = (this.selected + 1) % 3;
      if (input.mouseClicked) {
        const my = this.input.mouseY;
        for (let i = 0; i < 3; i += 1) {
          const y = 400 + i * 74;
          if (my >= y - 28 && my <= y + 30) {
            this.selected = i;
            this.startMission(i + 1);
            return;
          }
        }
      }
      if (input.wasPressed('Enter', 'Space')) this.startMission(this.selected + 1);
      return;
    }
    if (this.screen === 'end') {
      if (this.input.wasPressed('KeyR')) this.startMission(this.missionDef.num);
      if (this.input.wasPressed('Enter')) this.screen = 'title';
      return;
    }
    if (this.screen !== 'play') return;
    if (this.input.wasPressed('KeyP', 'Escape')) {
      this.screen = 'paused';
      return;
    }
    const p = this.plane;
    const m = this.mission;
    toggleFlapsOnKey(p, this.input);
    if (this.input.wasPressed('KeyM')) this.audio.setMuted(!this.audio.muted);
    // Autopilot (shot tooling only) replaces the human input.
    let steerInput = this.input;
    if (this.autopilot === 'fly') {
      const s = autopilotSteer(p, nextTarget(p, m), dt);
      steerInput = { steer: () => s, held: () => false, wasPressed: () => false };
    } else if (this.autopilot === 'idle') {
      // Staged loss: nose down, throttle held near 0.35 so she keeps flying
      // speed and hits the sea under power — a real crash, not a stall.
      steerInput = { steer: () => ({ bank: 0, pitch: -0.7, throttle: p.speed > 42 ? -1 : 1, brake: false, mouseBank: 0 }), held: () => false, wasPressed: () => false };
    }
    const events = {};
    const phys = stepPlane(p, steerInput, dt, this.world);
    stepMission(m, p, dt, this.world, events);
    if (events.ring) {
      this.audio.ringChime();
      this.renderer.burst(VIEW.W / 2, 420, 26, '#ffc93c', 130);
    }
    if (events.touchdown) {
      if (events.touchdown === 'clean') this.audio.thud();
      else {
        this.audio.thud();
        this.audio.warnBeep();
      }
    }
    if (events.crash && !this.crashFxDone) {
      this.crashFxDone = true;
      if (events.crash === 'crash') {
        this.audio.crashBoom();
        this.renderer.burst(VIEW.W / 2, 520, 60, '#ff7a3c', 260);
        this.renderer.burst(VIEW.W / 2, 520, 30, '#3a3a3a', 160);
      } else {
        this.audio.splash();
        this.renderer.burst(VIEW.W / 2, 560, 40, '#bfe9e2', 180);
      }
    }
    if (p.damage > 55 && Math.random() < dt * 6) {
      this.renderer.smoke(VIEW.W / 2 + (Math.random() - 0.5) * 30, 500);
    }
    this.audio.update(p.throttle, p.speed, p.mode === 'ground');
    if (p.mode === 'ground' && p.speed < 2 && this.autopilot === 'fly' && m.id !== 'hop') {
      // Autopilot stalled on the strip (should not happen): give it power.
      p.throttle = 1;
    }
    if (m.state !== 'flying') this.endMission();
    void phys;
  }

  draw() {
    const { screen } = this;
    if (screen === 'title') {
      // Title over a slow scenic flyover: reuse the renderer's sky/sea with
      // a dummy plane parked on the home strip.
      const dummy = this.plane || createPlane(RUNWAYS[0], 90);
      const state = { world: this.world, plane: dummy, mission: createMission('rings'), t: this.t, screen };
      this.renderer.render(state);
      drawTitleScreen(ctx, this.selected, this.best);
      return;
    }
    const state = { world: this.world, plane: this.plane, mission: this.mission, t: this.t, screen };
    this.renderer.render(state);
    if (screen === 'play' || screen === 'paused') {
      drawTopBar(ctx, this.plane, this.mission, this.mission.score);
      drawInstruments(ctx, this.plane, this.mission);
      drawBanner(ctx, this.mission);
      drawWarnings(ctx, this.plane, this.mission);
      if (screen === 'paused') drawPaused(ctx);
    } else if (screen === 'end') {
      drawTopBar(ctx, this.plane, this.mission, this.mission.score);
      drawInstruments(ctx, this.plane, this.mission);
      drawEndScreen(ctx, this.mission, this.mission.score, this.best, this.mission.state === 'won');
    }
    if (statusEl) {
      statusEl.textContent = `Arunika Courier — ${this.mission ? this.mission.id : 'title'} — altitude ${this.plane ? Math.round(this.plane.alt) : 0} metres, speed ${this.plane ? Math.round(this.plane.speed * 3.6) : 0} km/h`;
    }
  }

  raf(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016);
    this.last = now;
    this.step(dt);
    this.draw();
    this.input.endFrame();
    if (this.shot && shotReady(this, this.shot)) window.__shotReady = true;
    requestAnimationFrame(this.raf);
  }
}

const game = new Game();
window.__game = game;
window.__shotReady = false;
