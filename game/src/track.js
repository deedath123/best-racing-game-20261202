// Ember Circuit — track geometry: centreline sampling, nearest-point lookup,
// progress / lap bookkeeping and off-track queries.

import { TRACK_POINTS, TRACK_SAMPLES, TRACK_HALF_W } from './config.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (
    (2 * p1)
    + (-p0 + p2) * t
    + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2
    + (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

// Sample the closed Catmull-Rom loop. samples[i] = { x, y, angle, curve }.
// angle is the driving direction at that sample; curve is the signed turn
// rate (radians per sample), positive on left-handers.
export function buildTrack() {
  const pts = TRACK_POINTS;
  const n = pts.length;
  const samples = [];
  const perSeg = TRACK_SAMPLES / n;
  for (let s = 0; s < n; s++) {
    const p0 = pts[(s - 1 + n) % n];
    const p1 = pts[s];
    const p2 = pts[(s + 1) % n];
    const p3 = pts[(s + 2) % n];
    for (let k = 0; k < perSeg; k++) {
      const t = k / perSeg;
      samples.push({ x: catmullRom(p0[0], p1[0], p2[0], p3[0], t), y: catmullRom(p0[1], p1[1], p2[1], p3[1], t), angle: 0, curve: 0 });
    }
  }
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i];
    const b = samples[(i + 1) % samples.length];
    a.angle = Math.atan2(b.y - a.y, b.x - a.x);
  }
  for (let i = 0; i < samples.length; i++) {
    const prev = samples[(i - 1 + samples.length) % samples.length];
    const next = samples[(i + 1) % samples.length];
    let d = next.angle - prev.angle;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    samples[i].curve = d;
  }
  return samples;
}

// Nearest sample index to (x, y), searched in a window around `hint` so a
// car can never teleport its progress by cutting across the infield.
export function nearestSample(samples, x, y, hint) {
  const n = samples.length;
  const W = 48;
  let best = hint;
  let bestD = Infinity;
  for (let o = -W; o <= W; o++) {
    const i = (hint + o + n) % n;
    const s = samples[i];
    const dx = s.x - x;
    const dy = s.y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

// Signed lateral offset from the centreline at sample i: positive = left.
export function lateralOffset(samples, i, x, y) {
  const s = samples[i];
  const dx = x - s.x;
  const dy = y - s.y;
  const nx = -Math.sin(s.angle);
  const ny = Math.cos(s.angle);
  return dx * nx + dy * ny;
}

// How far along the loop a car is, as a continuous count of samples that
// only ever moves forward. Lap = floor(progress / N). Cutting a corner
// cannot jump this: the nearest-sample window keeps progress honest.
export class Progress {
  constructor() {
    this.index = 0;      // nearest sample right now
    this.total = 0;      // samples travelled since the start line
    this.lap = 0;        // laps completed
    this.lapStartTotal = 0;
  }

  placeAt(samples, index) {
    this.index = index;
    this.total = 0;
    this.lap = 0;
    this.lapStartTotal = 0;
  }

  update(samples, x, y) {
    const found = nearestSample(samples, x, y, this.index);
    let delta = found.index - this.index;
    if (delta < -samples.length / 2) delta += samples.length;
    if (delta > samples.length / 2) delta -= samples.length;
    // A jump bigger than the window is a cut or a teleport: ignore it.
    if (delta > -8 && delta < 48) {
      this.total += delta;
      this.index = found.index;
    }
    const lap = Math.floor(this.total / samples.length);
    if (lap !== this.lap) {
      this.lapStartTotal = this.lap * samples.length;
      this.lap = lap;
    }
    return found.dist;
  }

  // 0..1 around the current lap, for the mini progress bar.
  lapFraction(samples) {
    return (this.total - this.lap * samples.length) / samples.length;
  }
}

export { TRACK_HALF_W };
