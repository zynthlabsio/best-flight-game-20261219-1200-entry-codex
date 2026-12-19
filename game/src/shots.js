// Autopilot + screenshot staging (maker tooling, shipped with the game so
// the shots are reproducible, but never used during human play).
//
// STAGING HONESTY: shots are real renders of real rules. The autopilot flies
// the real physics with synthetic key input; it never teleports the plane or
// edits the score. Two shots start from staged states and say so:
//  - ?shot=win starts Ring Run with 7 of 8 rings already threaded, then the
//    autopilot flies the last ring for real and the win screen is a real
//    outcome of that flight.
//  - ?shot=loss starts Storm Landing with the throttle cut and the nose
//    down; the plane ditches in the sea under the real physics and the loss
//    screen is a real outcome.
//  - ?shot=play flies Ring Run from the runway with the autopilot and the
//    frame is taken mid-course, rings ahead, instruments lit.
//  - ?shot=title shows the title screen.

import { angleDiff, clamp } from './random.js';
import { RINGS, RUNWAYS, HOP_STOPS } from './config.js';

// Steer the plane toward a target point: returns synthetic {bank, pitch,
// throttle} in the same shape as Input.steer().
export function autopilotSteer(plane, target, dt) {
  const dx = target.x - plane.x;
  const dz = target.z - plane.z;
  const wantHeading = Math.atan2(dx, dz);
  const dh = angleDiff(wantHeading, plane.heading);
  let bank = clamp(dh * 1.6, -1, 1);
  const dist = Math.hypot(dx, dz);
  const wantAlt = target.alt ?? 160;
  const dAlt = wantAlt - plane.alt;
  // Climb out straight before turning: banking low over the island dome
  // flies the plane into the hill it just left. Full pitch until 70 m.
  let pitch;
  if (plane.alt < 70) {
    bank *= 0.25;
    pitch = 1;
  } else {
    pitch = clamp(dAlt / 120, -1, 1) * 0.8;
  }
  const wantSpeed = dist > 500 ? 62 : 48;
  const throttle = plane.speed < wantSpeed ? 1 : plane.speed > wantSpeed + 12 ? -1 : 0;
  void dt;
  return { bank, pitch, throttle, brake: false, mouseBank: 0 };
}

export function nextTarget(plane, mission) {
  if (mission.id === 'rings') {
    const ring = RINGS[mission.ringOrder];
    if (ring) return { x: ring.x, z: ring.z, alt: ring.alt };
  }
  if (mission.id === 'hop') {
    const next = HOP_STOPS[mission.hopIndex];
    const rw = RUNWAYS.find((r) => r.id === next);
    if (rw) {
      // Aim at the strip threshold, descending to strip altitude.
      const h = (rw.headingDeg * Math.PI) / 180;
      const dist = Math.hypot(rw.x - plane.x, rw.z - plane.z);
      return {
        x: rw.x - Math.sin(h) * Math.min(900, dist * 0.5),
        z: rw.z - Math.cos(h) * Math.min(900, dist * 0.5),
        alt: dist > 900 ? 220 : 60,
      };
    }
  }
  if (mission.id === 'storm') {
    const rw = RUNWAYS.find((r) => r.id === 'badai');
    const h = (rw.headingDeg * Math.PI) / 180;
    const dist = Math.hypot(rw.x - plane.x, rw.z - plane.z);
    return {
      x: rw.x - Math.sin(h) * Math.min(900, dist * 0.5),
      z: rw.z - Math.cos(h) * Math.min(900, dist * 0.5),
      alt: dist > 900 ? 240 : 60,
    };
  }
  return { x: 0, z: 0, alt: 160 };
}

// Apply a shot staging to a fresh game. Returns the autopilot mode:
// 'fly' (autopilot flies), 'idle' (no input — plane glides as staged).
export function applyShot(game, shot) {
  if (shot === 'title') return 'none';
  if (shot === 'play') {
    game.startMission(1); // Ring Run, from the runway, autopilot flies.
    return 'fly';
  }
  if (shot === 'win') {
    // STAGED START (disclosed above): 7/8 rings threaded already.
    game.startMission(1);
    game.mission.ringsPassed = 7;
    game.mission.ringOrder = 7;
    game.mission.score = 760;
    const ring = RINGS[7];
    game.plane.x = ring.x - Math.sin(game.plane.heading) * 900;
    game.plane.z = ring.z - Math.cos(game.plane.heading) * 900;
    game.plane.alt = ring.alt;
    game.plane.speed = 58;
    game.plane.mode = 'air';
    game.plane.heading = Math.atan2(ring.x - game.plane.x, ring.z - game.plane.z);
    return 'fly';
  }
  if (shot === 'loss') {
    // STAGED START (disclosed above): Storm Landing, throttle cut, nose down.
    game.startMission(3);
    game.plane.x = -1400;
    game.plane.z = -1400;
    game.plane.alt = 130;
    game.plane.speed = 52;
    game.plane.mode = 'air';
    game.plane.heading = Math.atan2(-3300 - game.plane.x, -2700 - game.plane.z);
    game.plane.throttle = 0;
    game.plane.fuel = 40;
    return 'idle';
  }
  return 'none';
}

// Has the staged shot reached a frame worth capturing?
export function shotReady(game, shot) {
  if (shot === 'title') return game.screen === 'title';
  if (shot === 'play') {
    // Mid-course: past ring 2, the next ring close enough to read big in
    // frame, instruments lit.
    if (game.screen !== 'play' || game.mission.ringsPassed < 2 || game.plane.alt <= 80) return false;
    const ring = RINGS[game.mission.ringOrder];
    if (!ring) return false;
    const d = Math.hypot(ring.x - game.plane.x, ring.z - game.plane.z);
    return d < 550;
  }
  if (shot === 'win') return game.screen === 'end' && game.mission.state === 'won';
  if (shot === 'loss') return game.screen === 'end' && game.mission.state === 'lost';
  return false;
}
