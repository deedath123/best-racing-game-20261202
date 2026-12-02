// Ember Circuit — car physics: one arcade top-down model used by the player
// and, with different inputs, by the rivals. Drift, off-track drag, walls.

import { CAR, TRACK_HALF_W } from './config.js';
import { nearestSample, lateralOffset } from './track.js';

// A car on the circuit. Velocity is a vector; heading is separate, so a car
// can slide sideways while it points somewhere else — that slide is drift.
export class RaceCar {
  constructor(spec) {
    this.spec = spec;
    this.x = 0;
    this.y = 0;
    this.angle = 0;
    this.vx = 0;
    this.vy = 0;
    this.speed = 0;        // forward speed along the heading
    this.drifting = false;
    this.offTrack = false;
    this.wallHit = 0;      // 0..1, decays; drives the shake + sparks
    this.slip = 0;         // lateral speed, for smoke + skid marks
  }

  place(x, y, angle) {
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.vx = 0;
    this.vy = 0;
    this.speed = 0;
    this.drifting = false;
    this.offTrack = false;
    this.wallHit = 0;
    this.slip = 0;
  }

  // One physics step. input: { throttle 0..1, brake 0..1, steer -1..1,
  // handbrake bool }. samples: track centreline. Returns { offTrack, wall }.
  step(input, samples, dt) {
    const fx = Math.cos(this.angle);
    const fy = Math.sin(this.angle);
    const px = -fy;
    const py = fx;
    const vForward = this.vx * fx + this.vy * fy;
    const vLateral = this.vx * px + this.vy * py;

    // Steering: sharper at low speed, calmer at the top end. Hard steering
    // at speed breaks the rear loose and starts a drift.
    const speedRatio = Math.min(1, Math.abs(vForward) / this.spec.topSpeed);
    const steerRate = CAR.steerRate + (CAR.steerHigh - CAR.steerRate) * speedRatio;
    const steerAuthority = Math.min(1, Math.abs(vForward) / 60);
    this.angle += input.steer * steerRate * steerAuthority * dt * Math.sign(vForward || 1);

    const wantDrift = input.handbrake || (Math.abs(input.steer) > 0.82 && Math.abs(vForward) > 300);
    const grip = wantDrift ? CAR.driftGrip : this.spec.grip;
    this.drifting = wantDrift && Math.abs(vLateral) > 40;

    // Engine, brakes, drag — all along the (new) heading.
    let accel = 0;
    if (input.throttle > 0) accel += this.spec.accel * input.throttle;
    if (input.brake > 0) {
      accel -= vForward > 20 ? CAR.brake * input.brake : -CAR.reverseAccel * input.brake;
    }
    const top = this.spec.topSpeed;
    const dragK = CAR.drag + (this.offTrack ? CAR.offTrackDrag : 0);
    let newForward = vForward + accel * dt;
    newForward -= newForward * dragK * dt;
    if (this.offTrack) newForward = Math.max(-80, Math.min(newForward, CAR.offTrackTop));
    else newForward = Math.max(-140, Math.min(newForward, top));

    // Lateral velocity bleeds away at the grip rate; drift keeps it alive.
    const newLateral = vLateral * Math.exp(-grip * dt);
    this.slip = newLateral;

    const nfx = Math.cos(this.angle);
    const nfy = Math.sin(this.angle);
    const npx = -nfy;
    const npy = nfx;
    this.vx = nfx * newForward + npx * newLateral;
    this.vy = nfy * newForward + npy * newLateral;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.speed = newForward;

    // Track limits: distance from the centreline decides off-track and walls.
    const near = nearestSample(samples, this.x, this.y, this._hint ?? 0);
    this._hint = near.index;
    const off = lateralOffset(samples, near.index, this.x, this.y);
    this.offTrack = Math.abs(off) > TRACK_HALF_W - 4;
    let wall = false;
    const limit = TRACK_HALF_W + 8;
    if (Math.abs(off) > limit) {
      // Push the car back inside and kill the outward velocity.
      const s = samples[near.index];
      const over = Math.abs(off) - limit;
      const sign = Math.sign(off);
      this.x -= -Math.sin(s.angle) * sign * over;
      this.y -= Math.cos(s.angle) * sign * over;
      const outward = this.vx * (-Math.sin(s.angle)) * sign + this.vy * Math.cos(s.angle) * sign;
      if (outward > 0) {
        this.vx -= -Math.sin(s.angle) * sign * outward * 1.4;
        this.vy -= Math.cos(s.angle) * sign * outward * 1.4;
      }
      this.speed *= CAR.wallBounce;
      this.wallHit = 1;
      wall = true;
    }
    this.wallHit = Math.max(0, this.wallHit - dt * 2.5);
    return { offTrack: this.offTrack, wall };
  }

  // Rear-wheel world position (left/right) — where smoke and skid marks start.
  rearWheel(side) {
    const bx = Math.cos(this.angle);
    const by = Math.sin(this.angle);
    const px = -by;
    const py = bx;
    return {
      x: this.x - bx * (CAR.length / 2 - 4) + px * side * (CAR.width / 2 - 2),
      y: this.y - by * (CAR.length / 2 - 4) + py * side * (CAR.width / 2 - 2),
    };
  }
}

// Soft car-to-car bump: push the pair apart and scrub a little speed.
export function collideCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = 26;
  if (d <= 0.01 || d >= min) return false;
  const push = (min - d) / 2;
  const nx = dx / d;
  const ny = dy / d;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  a.speed *= 0.97;
  b.speed *= 0.97;
  a.wallHit = Math.max(a.wallHit, 0.5);
  b.wallHit = Math.max(b.wallHit, 0.5);
  return true;
}
