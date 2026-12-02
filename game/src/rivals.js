// Ember Circuit — rival drivers: AI cars that chase the racing line, brake
// for corners, and rubber-band just enough to keep the field close all race.

import { CAR } from './config.js';

function angleDiff(target, current) {
  let d = target - current;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

// Look ahead along the centreline and return the sharpest |curve| in that
// window, so the rival brakes before the corner instead of in it.
function maxCurveAhead(samples, index, count) {
  let worst = 0;
  for (let i = 0; i < count; i++) {
    const c = Math.abs(samples[(index + i) % samples.length].curve);
    if (c > worst) worst = c;
  }
  return worst;
}

export class RivalDriver {
  constructor(car, samples, skill) {
    this.car = car;
    this.samples = samples;
    this.skill = skill;           // 0..1, higher = faster + cleaner
    this.progressIndex = 0;
    this.wobble = Math.random() * Math.PI * 2;
  }

  placeAt(index) {
    this.progressIndex = index;
  }

  // playerProgress: the player's total progress, for the rubber band.
  // Returns the input object the physics step consumes.
  drive(playerProgress, myProgress, dt) {
    const samples = this.samples;
    const car = this.car;
    const n = samples.length;

    // Aim at a point ahead on the line; further ahead the faster we go.
    const lookahead = Math.round(14 + Math.abs(car.speed) * 0.045);
    const aim = samples[(this.progressIndex + lookahead) % n];
    const desired = Math.atan2(aim.y - car.y, aim.x - car.x);
    const steer = Math.max(-1, Math.min(1, angleDiff(desired, car.angle) * 2.4));

    // Brake early for corners: the sharper the bend ahead, the lower the
    // target speed. Skill softens the penalty a little.
    const bend = maxCurveAhead(samples, this.progressIndex, Math.round(20 + Math.abs(car.speed) * 0.05));
    const cornerSpeed = this.car.spec.topSpeed * Math.max(0.42, 1 - bend * 26 * (1 - this.skill * 0.25));
    let target = Math.min(this.car.spec.topSpeed, cornerSpeed);

    // Rubber band: a rival far ahead eases off, one far behind pushes on.
    // Capped at +/-6% so it never looks rigged, just close.
    const gap = myProgress - playerProgress;
    if (gap > 160) target *= 0.94;
    else if (gap < -160) target *= 1.06;

    const throttle = car.speed < target ? 1 : 0;
    const brake = car.speed > target + 30 ? 1 : 0;
    return { throttle, brake, steer, handbrake: false };
  }
}

// The same racing line, driven hands-free — used by the play-test to prove
// a lap and a finish are reachable without a human at the keyboard.
export function autopilotInput(car, samples, progressIndex) {
  const driver = new RivalDriver(car, samples, 0.9);
  driver.progressIndex = progressIndex;
  return driver.drive(0, progressIndex, 1 / 60);
}
