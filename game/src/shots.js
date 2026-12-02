// Ember Circuit — deterministic screenshot scenes: ?shot=start|corner|battle|
// finish sets up the exact cars, lap, speed and effects each shot shows, so
// every screenshot is reproducible and shows the game at its best.

import { TOTAL_LAPS } from './config.js';

function nearestIndexTo(samples, x, y) {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < samples.length; i++) {
    const dx = samples[i].x - x;
    const dy = samples[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

// Put a car on the centreline at sample `index`, shifted sideways by
// `lateral` px, moving at `speed` px/s along the road.
function placeOnTrack(car, progress, samples, index, lateral, speed) {
  const n = samples.length;
  const i = ((index % n) + n) % n;
  const s = samples[i];
  const nx = -Math.sin(s.angle);
  const ny = Math.cos(s.angle);
  car.place(s.x + nx * lateral, s.y + ny * lateral, s.angle);
  car.vx = Math.cos(s.angle) * speed;
  car.vy = Math.sin(s.angle) * speed;
  car.speed = speed;
  progress.placeAt(samples, i);
  progress.total = progress.lap * samples.length + i;
}

function lapTotals(game, samples, lap, index) {
  game.race.lap = lap;
  game.race.elapsed = lap * 61000 + index * 40;
  game.race.bestLap = 58230;
  game.race.lapFraction = index / samples.length;
}

// Seed a drift arc: skid marks + smoke along the corner before the shot.
function seedDriftArc(game, samples, fromIndex, toIndex) {
  const n = samples.length;
  for (let i = fromIndex; i <= toIndex; i++) {
    const a = samples[(i + n) % n];
    const b = samples[(i + 2 + n) % n];
    game.skid.add(a.x + 8, a.y + 6, b.x + 8, b.y + 6);
    game.skid.add(a.x - 8, a.y - 6, b.x - 8, b.y - 6);
  }
  const mid = samples[(((fromIndex + toIndex) / 2 | 0) % n + n) % n];
  for (let k = 0; k < 14; k++) {
    game.smoke.spawn(mid.x + (k - 7) * 9, mid.y + (k % 3) * 12 - 12, 0, 0, 1);
    game.smoke.puffs[game.smoke.puffs.length - 1].life = 0.55 + (k % 5) * 0.09;
    game.smoke.puffs[game.smoke.puffs.length - 1].r = 9 + (k % 4) * 4;
  }
}

export function applyShot(name, game, samples) {
  const n = samples.length;
  const grid = [0, 1, 2, 3]; // grid slots, player last
  game.frozen = true;
  game.race.position = 2;

  if (name === 'start') {
    // The grid on the start straight, first light about to drop.
    game.state = 'countdown';
    game.countdownStep = 0;
    game.countdownLit = 1;
    game.race.lap = 0;
    game.race.elapsed = 0;
    game.race.bestLap = null;
    game.race.position = 4;
    game.race.speed = 0;
    game.race.lapFraction = 0;
    grid.forEach((slot, i) => {
      const idx = (n - 10 - slot * 9 + n) % n;
      const lateral = slot % 2 === 0 ? -20 : 20;
      placeOnTrack(game.cars[i], game.progresses[i], samples, idx, lateral, 0);
    });
    return;
  }

  if (name === 'corner') {
    // Lap 2, the bottom-right hairpin: the player sliding through it with
    // smoke and fresh skid marks, a rival right on the bumper.
    game.state = 'racing';
    const hairpin = nearestIndexTo(samples, 1124, 566);
    lapTotals(game, samples, 1, hairpin);
    game.race.speed = 342;
    game.race.position = 2;
    placeOnTrack(game.cars[0], game.progresses[0], samples, hairpin - 6, -14, 342);
    game.cars[0].angle += 0.38; // sliding, nose pointed into the corner
    game.cars[0].drifting = true;
    game.cars[0].slip = 150;
    placeOnTrack(game.cars[1], game.progresses[1], samples, hairpin + 16, 12, 355);
    placeOnTrack(game.cars[2], game.progresses[2], samples, hairpin - 34, 16, 330);
    placeOnTrack(game.cars[3], game.progresses[3], samples, hairpin - 52, -16, 325);
    seedDriftArc(game, samples, hairpin - 46, hairpin - 2);
    return;
  }

  if (name === 'battle') {
    // Lap 2, flat out down the top straight: four cars nose to tail, the
    // player tucked behind the leader. The cover shot.
    game.state = 'racing';
    const straight = nearestIndexTo(samples, 930, 96);
    lapTotals(game, samples, 1, straight);
    game.race.speed = 498;
    game.race.position = 2;
    placeOnTrack(game.cars[0], game.progresses[0], samples, straight - 4, -18, 498);
    placeOnTrack(game.cars[1], game.progresses[1], samples, straight + 22, 16, 505);
    placeOnTrack(game.cars[2], game.progresses[2], samples, straight - 30, 18, 492);
    placeOnTrack(game.cars[3], game.progresses[3], samples, straight - 56, -16, 488);
    return;
  }

  // finish: the player takes the chequered flag on lap 3, P1.
  game.state = 'finished';
  game.race.lap = TOTAL_LAPS - 1;
  game.race.elapsed = 184200;
  game.race.bestLap = 57480;
  game.race.position = 1;
  game.race.speed = 410;
  game.race.lapFraction = 1;
  const line = 4;
  placeOnTrack(game.cars[0], game.progresses[0], samples, line, 0, 410);
  game.progresses[0].total = TOTAL_LAPS * n + line;
  placeOnTrack(game.cars[1], game.progresses[1], samples, (n - 26 + n) % n, 18, 380);
  placeOnTrack(game.cars[2], game.progresses[2], samples, (n - 52 + n) % n, -18, 375);
  placeOnTrack(game.cars[3], game.progresses[3], samples, (n - 80 + n) % n, 18, 370);
}
