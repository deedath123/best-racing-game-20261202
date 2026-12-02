// Ember Circuit — game tuning, track shape, car specs and colours.
// One job: every number the rest of the game reads, in one place.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TRACK_HALF_W = 46;
export const TOTAL_LAPS = 3;

// Closed-loop centreline control points (clockwise, y grows downwards).
// A paperclip with a hairpin bottom-right, a sweeper along the bottom and a
// tight left-hander: memorable from one screenshot, with corners that reward
// braking early.
export const TRACK_POINTS = [
  [640, 92], [930, 96], [1108, 168], [1152, 330], [1080, 452], [1124, 566],
  [940, 632], [660, 600], [470, 648], [230, 622], [118, 500], [150, 330],
  [118, 200], [330, 108],
];

export const TRACK_SAMPLES = 720;

// Car physics, shared by the player and the rivals.
export const CAR = {
  length: 34,
  width: 18,
  accel: 430,        // px/s^2 at full throttle
  brake: 720,        // px/s^2 braking
  reverseAccel: 200,
  topSpeed: 560,     // px/s  (~200 km/h on the HUD)
  drag: 0.22,        // 1/s aerodynamic drag
  offTrackDrag: 1.15,
  offTrackTop: 300,  // px/s cap on grass
  grip: 8.0,         // 1/s lateral-velocity damping on tarmac
  driftGrip: 2.1,    // 1/s while sliding
  steerRate: 2.9,    // rad/s at low speed
  steerHigh: 1.75,   // rad/s at top speed
  wallBounce: 0.55,  // speed kept after a wall scrape
};

// km/h shown on the HUD for a given px/s speed.
export function speedToKmh(pxPerSec) {
  return Math.round(pxPerSec * 0.36);
}

// The four cars on the grid. The player is Ember (orange); the rivals are
// three distinct colours and silhouettes so the judge can tell them apart.
export const RACERS = [
  { name: 'Ember',  colour: '#ff5a1f', dark: '#b2320a', accent: '#ffd23f', isPlayer: true,
    topSpeed: 560, accel: 430, grip: 8.0, spoiler: true },
  { name: 'Azure', colour: '#2f7bff', dark: '#174a9e', accent: '#bfe0ff', isPlayer: false,
    topSpeed: 548, accel: 420, grip: 7.6, spoiler: true },
  { name: 'Jade',   colour: '#22c55e', dark: '#0f7a33', accent: '#d8ffe6', isPlayer: false,
    topSpeed: 542, accel: 415, grip: 7.8, spoiler: false },
  { name: 'Violet', colour: '#a855f7', dark: '#6b21a8', accent: '#f3d8ff', isPlayer: false,
    topSpeed: 552, accel: 425, grip: 7.4, spoiler: true },
];

export const COUNTDOWN_SECONDS = 3;
