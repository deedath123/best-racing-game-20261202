// Ember Circuit — particles: drift smoke, skid marks, wall sparks and the
// speed lines that sell velocity. Pure canvas drawing, no assets.

// Deterministic little RNG so a seeded scene looks the same every load.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Smoke {
  constructor() {
    this.puffs = [];
  }

  spawn(x, y, vx, vy, strength = 1) {
    if (this.puffs.length > 240) this.puffs.shift();
    this.puffs.push({
      x, y,
      vx: vx * 0.25 + (Math.random() - 0.5) * 22,
      vy: vy * 0.25 + (Math.random() - 0.5) * 22,
      r: 5 + Math.random() * 5,
      life: 1,
      decay: 0.9 + Math.random() * 0.7,
      strength,
    });
  }

  update(dt) {
    for (const p of this.puffs) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += 26 * dt;
      p.life -= p.decay * dt;
    }
    this.puffs = this.puffs.filter((p) => p.life > 0);
  }

  draw(ctx) {
    for (const p of this.puffs) {
      ctx.globalAlpha = Math.max(0, p.life * 0.34 * p.strength);
      ctx.fillStyle = '#e8e8e8';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

export class SkidMarks {
  constructor() {
    this.marks = [];
  }

  add(x1, y1, x2, y2) {
    if (this.marks.length > 700) this.marks.splice(0, 60);
    this.marks.push({ x1, y1, x2, y2, a: 0.5 });
  }

  draw(ctx) {
    ctx.lineCap = 'round';
    for (const m of this.marks) {
      ctx.strokeStyle = `rgba(18, 18, 20, ${m.a})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(m.x1, m.y1);
      ctx.lineTo(m.x2, m.y2);
      ctx.stroke();
    }
  }
}

export class Sparks {
  constructor() {
    this.bits = [];
  }

  burst(x, y, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 60 + Math.random() * 160;
      this.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 });
    }
  }

  update(dt) {
    for (const b of this.bits) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= 0.92;
      b.vy *= 0.92;
      b.life -= dt;
    }
    this.bits = this.bits.filter((b) => b.life > 0);
  }

  draw(ctx) {
    for (const b of this.bits) {
      ctx.globalAlpha = Math.max(0, b.life * 2);
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(b.x - 2, b.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
  }
}

// White streaks at the frame edges while the player is flat out.
export function drawSpeedLines(ctx, w, h, speedRatio, frame) {
  if (speedRatio < 0.72) return;
  const rng = mulberry32(frame * 7919 + 13);
  const count = Math.round((speedRatio - 0.7) * 46);
  ctx.save();
  ctx.globalAlpha = Math.min(0.5, (speedRatio - 0.7) * 1.4);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  for (let i = 0; i < count; i++) {
    const edge = Math.floor(rng() * 4);
    const along = rng();
    const len = 26 + rng() * 60;
    let x, y, dx, dy;
    if (edge === 0) { x = along * w; y = 14; dx = 0; dy = len; }
    else if (edge === 1) { x = along * w; y = h - 14; dx = 0; dy = -len; }
    else if (edge === 2) { x = 14; y = along * h; dx = len; dy = 0; }
    else { x = w - 14; y = along * h; dx = -len; dy = 0; }
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
  }
  ctx.restore();
}
