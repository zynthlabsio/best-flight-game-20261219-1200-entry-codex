// The world: the archipelago, its wind, and the chase-camera projection.
// World coordinates: x east, z north, alt up, all in metres. The camera sits
// behind the plane and looks along its heading; project() turns a world
// point into screen pixels, or returns null when it is behind the camera.

import { ISLANDS, RUNWAYS, RINGS, VIEW } from './config.js';
import { mulberry32, range } from './random.js';

export function createWorld(missionId) {
  const rng = mulberry32(20261219);
  const clouds = [];
  for (let i = 0; i < 16; i += 1) {
    clouds.push({
      x: range(rng, -5200, 5200),
      z: range(rng, -4200, 4200),
      alt: range(rng, 320, 520),
      r: range(rng, 90, 260),
      speed: range(rng, 2, 6),
    });
  }
  // Palms per island, placed by seed so every run draws the same trees.
  const palms = [];
  for (const isle of ISLANDS) {
    const prng = mulberry32(1000 + Math.round(isle.x) + Math.round(isle.z));
    for (let i = 0; i < isle.palms; i += 1) {
      const a = prng() * Math.PI * 2;
      const d = isle.r * (0.45 + prng() * 0.45);
      palms.push({ x: isle.x + Math.cos(a) * d, z: isle.z + Math.sin(a) * d, s: 0.7 + prng() * 0.7 });
    }
  }
  // Reef speckles in the shallows around each island.
  const reefs = [];
  for (const isle of ISLANDS) {
    const rrng = mulberry32(5000 + Math.round(isle.x));
    for (let i = 0; i < 9; i += 1) {
      const a = rrng() * Math.PI * 2;
      const d = isle.r * (1.05 + rrng() * 0.35);
      reefs.push({ x: isle.x + Math.cos(a) * d, z: isle.z + Math.sin(a) * d, r: isle.r * (0.08 + rrng() * 0.1) });
    }
  }
  return {
    islands: ISLANDS,
    runways: RUNWAYS,
    rings: RINGS,
    clouds,
    palms,
    reefs,
    missionId,
    // Wind: a light sea breeze everywhere; the storm mission adds gusts
    // that shove the plane sideways near Pulau Badai.
    windAt(x, z, t) {
      const base = { x: 2.2, z: -1.1 };
      if (missionId !== 'storm') return base;
      const dx = x - -3300;
      const dz = z - -2700;
      const d = Math.hypot(dx, dz);
      const near = Math.max(0, 1 - d / 4200);
      const gust = Math.sin(t * 0.9) * 7 + Math.sin(t * 2.3) * 4;
      return { x: base.x + gust * near, z: base.z + gust * 0.6 * near };
    },
  };
}

export function cameraFor(plane) {
  const fx = Math.sin(plane.heading);
  const fz = Math.cos(plane.heading);
  return {
    x: plane.x - fx * 46,
    z: plane.z - fz * 46,
    alt: plane.alt + 10,
    heading: plane.heading,
    fx,
    fz,
  };
}

// Project a world point to screen space. Returns {x, y, s} where s is the
// perspective scale (pixels per metre), or null if behind the camera.
export function project(cam, px, pz, palt) {
  const dx = px - cam.x;
  const dz = pz - cam.z;
  const fwd = dx * cam.fx + dz * cam.fz;
  if (fwd < 10) return null;
  const lat = dx * cam.fz - dz * cam.fx;
  const s = VIEW.FOCAL / fwd;
  return {
    x: VIEW.W / 2 + lat * s,
    y: VIEW.HORIZON_Y - (palt - cam.alt) * s,
    s,
    fwd,
  };
}

// Sort helper: farthest first, so nearer terrain paints over farther.
export function byDistanceDesc(cam, items) {
  return [...items].sort((a, b) => {
    const da = (a.x - cam.x) ** 2 + (a.z - cam.z) ** 2;
    const db = (b.x - cam.x) ** 2 + (b.z - cam.z) ** 2;
    return db - da;
  });
}
