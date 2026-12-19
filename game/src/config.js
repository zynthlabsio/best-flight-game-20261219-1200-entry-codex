// ARUNIKA COURIER — tuning, world layout, missions, palette.
// Every number here is original: the archipelago, the strips and the rings
// were laid out for this game alone.

export const VIEW = { W: 1280, H: 800, FOCAL: 720, HORIZON_Y: 352 };

export const PLANE = {
  MAX_SPEED: 96, // m/s at full throttle
  CRUISE_SPEED: 58,
  STALL_SPEED: 30,
  TAKEOFF_SPEED: 38,
  MAX_PITCH: 0.38, // radians
  MAX_ROLL: 1.05, // radians
  PITCH_RATE: 0.9, // rad/s toward target pitch
  ROLL_RATE: 2.2, // rad/s toward target roll
  THROTTLE_RATE: 0.55, // per second
  ACCEL: 7.0, // m/s^2 toward throttle target speed
  BRAKE_DECEL: 22.0,
  FLAP_DRAG: 9.0,
  FLAP_LIFT: 1.25, // stall speed multiplier with flaps
  FUEL_MAX: 100,
  FUEL_BURN_BASE: 0.16, // per second
  FUEL_BURN_THROTTLE: 0.34, // per second at full throttle
  DAMAGE_MAX: 100,
  CAMERA_DIST: 46, // metres behind the plane
  CAMERA_HEIGHT: 10, // metres above the plane
};

// Kepulauan Arunika — the original archipelago. x east, z north, metres.
// height is the peak terrain height at the island centre.
export const ISLANDS = [
  { name: 'Arunika Besar', x: 0, z: 0, r: 950, height: 26, volcano: false, palms: 26 },
  { name: 'Pulau Karang', x: 2600, z: -1500, r: 520, height: 18, volcano: false, palms: 14 },
  { name: 'Pulau Nusa', x: -2300, z: 1900, r: 680, height: 22, volcano: false, palms: 18 },
  { name: 'Pulau Merapi', x: 1900, z: 2700, r: 820, height: 120, volcano: true, palms: 10 },
  { name: 'Pulau Badai', x: -3300, z: -2700, r: 720, height: 30, volcano: false, palms: 8 },
  { name: 'Pulau Kecil', x: 4300, z: 1300, r: 320, height: 12, volcano: false, palms: 9 },
  { name: 'Pulau Pasir', x: -900, z: -3300, r: 360, height: 10, volcano: false, palms: 7 },
];

// Runway strips. headingDeg: 0 = north (+z), 90 = east (+x).
export const RUNWAYS = [
  { id: 'home', island: 'Arunika Besar', x: 0, z: 0, headingDeg: 90, length: 540, width: 46, alt: 2 },
  { id: 'karang', island: 'Pulau Karang', x: 2600, z: -1500, headingDeg: -28, length: 430, width: 38, alt: 2 },
  { id: 'nusa', island: 'Pulau Nusa', x: -2300, z: 1900, headingDeg: 12, length: 460, width: 38, alt: 2 },
  { id: 'merapi', island: 'Pulau Merapi', x: 1900, z: 2700, headingDeg: 65, length: 420, width: 36, alt: 2 },
  { id: 'badai', island: 'Pulau Badai', x: -3300, z: -2700, headingDeg: 45, length: 380, width: 34, alt: 2 },
];

// Ring Run course: 8 glowing rings threaded between the islands.
export const RINGS = [
  { x: 700, z: -500, alt: 150, r: 26 },
  { x: 1700, z: -1300, alt: 180, r: 26 },
  { x: 2900, z: -900, alt: 200, r: 24 },
  { x: 3600, z: 600, alt: 170, r: 26 },
  { x: 2600, z: 1900, alt: 220, r: 24 },
  { x: 1200, z: 2600, alt: 200, r: 26 },
  { x: -600, z: 2100, alt: 160, r: 24 },
  { x: -400, z: 700, alt: 140, r: 26 },
];

export const MISSIONS = [
  {
    id: 'rings',
    num: 1,
    name: 'RING RUN',
    tagline: 'Thread all 8 golden rings before the tanks run dry.',
    timeLimit: 300,
    startRunway: 'home',
    startHeadingDeg: 90,
  },
  {
    id: 'hop',
    num: 2,
    name: 'ISLAND HOP',
    tagline: 'Deliver cargo to Karang, Nusa and Merapi — land on every strip.',
    timeLimit: 480,
    startRunway: 'home',
    startHeadingDeg: 90,
  },
  {
    id: 'storm',
    num: 3,
    name: 'STORM LANDING',
    tagline: 'Cross the squall line and set her down on Badai’s short strip.',
    timeLimit: 360,
    startRunway: 'home',
    startHeadingDeg: 90,
  },
];

// Delivery order for Island Hop.
export const HOP_STOPS = ['karang', 'nusa', 'merapi', 'home'];

export const PALETTE = {
  skyTop: '#2f6fb4',
  skyMid: '#7fb2dd',
  skyHorizon: '#cfe8f2',
  seaDeep: '#0d4d6e',
  seaShallow: '#2fa8a0',
  seaFoam: '#bfe9e2',
  sand: '#e8d29a',
  grass: '#4d8a4a',
  jungle: '#2f6b34',
  rock: '#6b5a4e',
  volcano: '#7a4a3a',
  planeRed: '#c0392b',
  planeCream: '#f4ead2',
  gold: '#ffc93c',
  amber: '#ffb347',
  panel: 'rgba(10, 18, 30, 0.82)',
  panelEdge: '#3a5a78',
  litGreen: '#7dffb0',
  litAmber: '#ffcf5c',
  litRed: '#ff6b5e',
  white: '#f2f7fa',
};
