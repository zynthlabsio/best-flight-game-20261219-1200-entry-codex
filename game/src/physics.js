// Flight physics: one bush plane, honest numbers.
// Throttle sets a target speed; bank sets a coordinated turn rate; pitch
// sets vertical speed; below stall speed the wing stops flying and the
// plane sinks. Wind pushes the plane sideways; gusts only in the storm.

import { PLANE } from './config.js';
import { clamp, angleDiff } from './random.js';

export function createPlane(runway, headingDeg) {
  const heading = (headingDeg * Math.PI) / 180;
  return {
    x: runway.x,
    z: runway.z,
    alt: runway.alt,
    heading,
    speed: 0,
    pitch: 0,
    roll: 0,
    throttle: 0,
    fuel: PLANE.FUEL_MAX,
    damage: 0,
    flaps: false,
    mode: 'ground', // ground | air | crashed | ditched
    verticalSpeed: 0,
    turnRate: 0,
    onRunway: runway.id,
    groundSpeed: 0,
    time: 0,
    takeoffAt: -99, // last liftoff time: no touchdown may count just after it
  };
}

// Terrain height (metres) at a map point: island domes, sea is 0.
// The ground around each runway strip is flattened to the strip's altitude
// (blended out over 180 m), so a strip sits on level ground instead of on
// the island dome's slope — a plane taking off level clears its own island.
export function terrainHeightAt(x, z, islands, runways = []) {
  let h = 0;
  for (const isle of islands) {
    const dx = x - isle.x;
    const dz = z - isle.z;
    const d = Math.hypot(dx, dz);
    if (d >= isle.r) continue;
    const t = 1 - (d / isle.r) * (d / isle.r);
    h = Math.max(h, isle.height * t * t);
  }
  for (const rw of runways) {
    const hd = (rw.headingDeg * Math.PI) / 180;
    const fx = Math.sin(hd);
    const fz = Math.cos(hd);
    const dx = x - rw.x;
    const dz = z - rw.z;
    const along = dx * fx + dz * fz;
    const across = dx * Math.cos(hd) - dz * Math.sin(hd);
    const outside = Math.max(Math.abs(along) - rw.length / 2, Math.abs(across) - rw.width / 2);
    if (outside < 180) {
      const blend = clamp(1 - outside / 180, 0, 1);
      h = h * (1 - blend) + rw.alt * blend;
    }
  }
  return h;
}

// Is the point over a runway strip (within the strip rectangle)?
export function runwayAt(x, z, runways) {
  for (const rw of runways) {
    const h = (rw.headingDeg * Math.PI) / 180;
    const fx = Math.sin(h);
    const fz = Math.cos(h);
    const dx = x - rw.x;
    const dz = z - rw.z;
    const along = dx * fx + dz * fz;
    const across = dx * Math.cos(h) - dz * Math.sin(h);
    if (Math.abs(along) <= rw.length / 2 + 8 && Math.abs(across) <= rw.width / 2 + 6) {
      return { runway: rw, along, across };
    }
  }
  return null;
}

export function stepPlane(p, input, dt, world) {
  p.time += dt;
  const st = input.steer();
  // --- throttle ---
  p.throttle = clamp(p.throttle + st.throttle * PLANE.THROTTLE_RATE * dt, 0, 1);
  // --- roll toward the commanded bank (keyboard, or mouse while held) ---
  let targetRoll = st.bank * PLANE.MAX_ROLL;
  if (st.mouseBank !== 0 && st.bank === 0) targetRoll = clamp(st.mouseBank, -1, 1) * PLANE.MAX_ROLL;
  const rollRate = PLANE.ROLL_RATE * dt;
  p.roll += clamp(targetRoll - p.roll, -rollRate, rollRate);
  if (Math.abs(st.bank) < 1 && st.mouseBank === 0) {
    // No bank input: ease back toward level wings.
    p.roll += clamp(0 - p.roll, -rollRate * 0.6, rollRate * 0.6);
  }
  // --- pitch toward the commanded climb/descent ---
  const targetPitch = st.pitch * PLANE.MAX_PITCH;
  const pitchRate = PLANE.PITCH_RATE * dt;
  p.pitch += clamp(targetPitch - p.pitch, -pitchRate, pitchRate);
  if (st.pitch === 0) p.pitch += clamp(0 - p.pitch, -pitchRate * 0.5, pitchRate * 0.5);
  // Flaps toggle on the F key edge (handled by toggleFlapsOnKey, called by main).
  // --- speed ---
  const stall = PLANE.STALL_SPEED * (p.flaps ? PLANE.FLAP_LIFT : 1);
  let targetSpeed = p.throttle * PLANE.MAX_SPEED;
  if (p.mode === 'ground') targetSpeed = Math.min(targetSpeed, PLANE.MAX_SPEED);
  let accel = PLANE.ACCEL;
  if (st.brake) {
    targetSpeed = 0;
    accel = PLANE.BRAKE_DECEL;
  }
  if (p.flaps && p.mode === 'air') targetSpeed -= PLANE.FLAP_DRAG;
  if (p.speed < targetSpeed) p.speed = Math.min(targetSpeed, p.speed + accel * dt);
  else p.speed = Math.max(targetSpeed, p.speed - accel * 1.4 * dt);
  // --- turn: coordinated, faster bank = faster turn, slower at low speed ---
  const speedFactor = clamp(p.speed / PLANE.CRUISE_SPEED, 0.25, 1.4);
  p.turnRate = (9.81 * Math.tan(p.roll) / Math.max(20, p.speed)) * speedFactor;
  p.heading += p.turnRate * dt;
  // --- wind: steady drift plus storm gusts ---
  const wind = world.windAt(p.x, p.z, p.time);
  const wx = wind.x * dt;
  const wz = wind.z * dt;
  // --- vertical ---
  if (p.mode === 'air') {
    let vs = p.speed * Math.sin(p.pitch);
    if (p.speed < stall) vs -= (stall - p.speed) * 0.55; // the wing quits
    p.verticalSpeed = vs;
    p.alt += vs * dt;
  } else {
    p.verticalSpeed = 0;
  }
  // --- horizontal motion ---
  const fx = Math.sin(p.heading);
  const fz = Math.cos(p.heading);
  p.x += fx * p.speed * dt + wx;
  p.z += fz * p.speed * dt + wz;
  // --- fuel ---
  if (p.mode !== 'crashed' && p.mode !== 'ditched') {
    p.fuel -= (PLANE.FUEL_BURN_BASE + PLANE.FUEL_BURN_THROTTLE * p.throttle) * dt;
    if (p.fuel <= 0) {
      p.fuel = 0;
      p.throttle = 0; // tanks dry: the engine quits, the plane glides down
    }
  }
  // --- take-off / landing ---
  // Ground level is the strip altitude while over a runway (the strips are
  // flattened into the island domes), otherwise the island/sea height.
  const rwNow = runwayAt(p.x, p.z, world.runways);
  const ground = rwNow ? rwNow.runway.alt : terrainHeightAt(p.x, p.z, world.islands, world.runways);
  const rw = rwNow;
  if (p.mode === 'ground') {
    p.alt = rwNow ? rwNow.runway.alt : p.alt;
    if (p.speed > PLANE.TAKEOFF_SPEED && (st.pitch > 0 || p.speed > PLANE.TAKEOFF_SPEED + 12)) {
      p.mode = 'air';
      p.alt = (rwNow ? rwNow.runway.alt : ground) + 0.5;
      p.takeoffAt = p.time;
    }
  }
  return { stall, ground, runway: rw, wind };
}

export function toggleFlapsOnKey(p, input) {
  if (input.wasPressed('KeyF')) p.flaps = !p.flaps;
}
