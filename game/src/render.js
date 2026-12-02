// Ember Circuit — rendering: the whole circuit, the cars, the scenery.
// Everything is drawn with canvas paths, so the game needs no image files.

import { VIEW_W, VIEW_H, TRACK_HALF_W } from './config.js';
import { CAR } from './config.js';
import { mulberry32 } from './particles.js';

// Scenery placed once, deterministically: trees that sit clear of the road
// and a grandstand block beside the start straight.
export function buildScenery(samples) {
  const rng = mulberry32(20261202);
  const trees = [];
  let guard = 0;
  while (trees.length < 46 && guard++ < 600) {
    const x = 30 + rng() * (VIEW_W - 60);
    const y = 30 + rng() * (VIEW_H - 60);
    let clear = true;
    for (let i = 0; i < samples.length; i += 6) {
      const dx = samples[i].x - x;
      const dy = samples[i].y - y;
      if (dx * dx + dy * dy < (TRACK_HALF_W + 34) * (TRACK_HALF_W + 34)) { clear = false; break; }
    }
    if (clear) trees.push({ x, y, r: 9 + rng() * 9, shade: rng() });
  }
  return { trees };
}

function trackPath(ctx, samples) {
  ctx.beginPath();
  ctx.moveTo(samples[0].x, samples[0].y);
  for (let i = 1; i < samples.length; i++) ctx.lineTo(samples[i].x, samples[i].y);
  ctx.closePath();
}

export function drawGrass(ctx, scenery, frame) {
  ctx.fillStyle = '#2e7d32';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Mowed stripes, subtle so the road stays the star.
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let x = 0; x < VIEW_W; x += 96) ctx.fillRect(x, 0, 48, VIEW_H);
  // Trees with a soft shadow.
  for (const t of scenery.trees) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(t.x + 4, t.y + 5, t.r, t.r * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = t.shade > 0.5 ? '#1b5e20' : '#2e7d32';
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#43a047';
    ctx.beginPath();
    ctx.arc(t.x - t.r * 0.25, t.y - t.r * 0.25, t.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  void frame;
}

export function drawTrack(ctx, samples) {
  // Asphalt: a wide dark stroke, then a slightly narrower one for depth.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  trackPath(ctx, samples);
  ctx.strokeStyle = '#3a3f46';
  ctx.lineWidth = TRACK_HALF_W * 2 + 10;
  ctx.stroke();
  trackPath(ctx, samples);
  ctx.strokeStyle = '#454b54';
  ctx.lineWidth = TRACK_HALF_W * 2;
  ctx.stroke();

  // Centre dashed line.
  ctx.setLineDash([18, 26]);
  trackPath(ctx, samples);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([]);

  // Red/white rumble strips on both edges: short dashes along the loop.
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < samples.length; i += 2) {
      const s = samples[i];
      const nx = -Math.sin(s.angle);
      const ny = Math.cos(s.angle);
      const edge = TRACK_HALF_W + 2;
      const x1 = s.x + nx * side * edge;
      const y1 = s.y + ny * side * edge;
      const x2 = s.x + nx * side * (edge + 7);
      const y2 = s.y + ny * side * (edge + 7);
      ctx.strokeStyle = (Math.floor(i / 8) % 2 === 0) ? '#e53935' : '#fafafa';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }
}

// Checkered start/finish line across the road at sample 0.
export function drawStartLine(ctx, samples) {
  const s = samples[0];
  const nx = -Math.sin(s.angle);
  const ny = Math.cos(s.angle);
  const half = TRACK_HALF_W;
  const rows = 2;
  const cols = 8;
  const cellW = (half * 2) / cols;
  const cellH = 7;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const across = -half + c * cellW;
      const along = r * cellH - 2;
      const cx = s.x + nx * across + Math.cos(s.angle) * along;
      const cy = s.y + ny * across + Math.sin(s.angle) * along;
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#f5f5f5';
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(s.angle);
      ctx.fillRect(-cellH / 2, -cellW / 2, cellH, cellW);
      ctx.restore();
    }
  }
}

// Grandstand blocks beside the start straight, for a race-day feel.
export function drawGrandstand(ctx) {
  ctx.save();
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(430, 8, 420, 34);
  ctx.fillStyle = '#8d6e63';
  for (let i = 0; i < 14; i++) ctx.fillRect(438 + i * 29, 14, 20, 22);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBER CIRCUIT', 640, 30);
  ctx.restore();
}

// One car: rounded body, windshield, roof stripe, spoiler, number plate.
// Silhouettes differ by the spoiler and the roof stripe each spec carries.
export function drawCar(ctx, car) {
  const spec = car.spec;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(2, 4, CAR.length / 2 + 2, CAR.width / 2 + 3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = spec.colour;
  roundRect(ctx, -CAR.length / 2, -CAR.width / 2, CAR.length, CAR.width, 7);
  ctx.fill();
  // Nose stripe.
  ctx.fillStyle = spec.accent;
  ctx.fillRect(CAR.length / 2 - 8, -CAR.width / 2 + 3, 5, CAR.width - 6);
  // Windshield + rear window.
  ctx.fillStyle = '#101826';
  roundRect(ctx, 2, -CAR.width / 2 + 2.5, 9, CAR.width - 5, 3);
  ctx.fill();
  roundRect(ctx, -CAR.length / 2 + 5, -CAR.width / 2 + 2.5, 6, CAR.width - 5, 3);
  ctx.fill();
  // Roof: a stripe for some cars, a plain roof for others.
  if (spec.spoiler) {
    ctx.fillStyle = spec.dark;
    ctx.fillRect(-6, -CAR.width / 2 + 3, 8, CAR.width - 6);
  } else {
    ctx.fillStyle = spec.dark;
    ctx.beginPath();
    ctx.arc(-2, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Spoiler.
  if (spec.spoiler) {
    ctx.fillStyle = spec.dark;
    ctx.fillRect(-CAR.length / 2 - 2, -CAR.width / 2 - 2, 4, CAR.width + 4);
  }
  // Wheels.
  ctx.fillStyle = '#0c0c0c';
  const wy = CAR.width / 2 - 1;
  ctx.fillRect(-11, -wy - 2, 8, 4);
  ctx.fillRect(6, -wy - 2, 8, 4);
  ctx.fillRect(-11, wy - 2, 8, 4);
  ctx.fillRect(6, wy - 2, 8, 4);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
