// Ember Circuit — game loop and race state: menu, countdown, racing, finish.
// Wires input, physics, rivals, particles, sound and HUD together, and keeps
// the deterministic ?shot= scenes and the ?autodrive=1 play-test switch.

import { VIEW_W, VIEW_H, TOTAL_LAPS, RACERS, COUNTDOWN_SECONDS } from './config.js';
import { buildTrack, Progress } from './track.js';
import { RaceCar, collideCars } from './car.js';
import { RivalDriver } from './rivals.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { Smoke, SkidMarks, Sparks, drawSpeedLines } from './particles.js';
import { buildScenery, drawGrass, drawTrack, drawStartLine, drawGrandstand, drawCar } from './render.js';
import { drawHud, drawCentreMessage, drawStartLights, drawTitleScreen, drawResultsScreen } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const samples = buildTrack();
const scenery = buildScenery(samples);
const input = new Input(canvas);
const sounds = new SoundBank();
const smoke = new Smoke();
const skid = new SkidMarks();
const sparks = new Sparks();

const cars = RACERS.map((spec) => new RaceCar(spec));
const progresses = RACERS.map(() => new Progress());
const drivers = cars.map((car, i) => (i === 0 ? null : new RivalDriver(car, samples, 0.55 + i * 0.14)));
const autoDriver = new RivalDriver(cars[0], samples, 0.85);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const autodrive = params.get('autodrive') === '1';

const game = {
  state: 'menu', // menu | countdown | racing | finished
  frozen: false,
  countdownT: COUNTDOWN_SECONDS,
  countdownStep: -1,
  countdownLit: 0,
  shake: 0,
  frame: 0,
  race: {
    lap: 0, position: 4, speed: 0, elapsed: 0, bestLap: null, lapFraction: 0,
  },
  cars, progresses, smoke, skid, sparks,
};

let raceStart = 0;
let lapStart = 0;
let lastLapCount = 0;
let finishTimes = [null, null, null, null];
let lastTime = performance.now();

// Grid slots behind the start line: player last, rivals ahead of them.
function placeOnGrid() {
  const n = samples.length;
  for (let i = 0; i < cars.length; i++) {
    const slot = i; // 0 = player, back of the grid
    const idx = (n - 10 - slot * 9 + n) % n;
    const s = samples[idx];
    const nx = -Math.sin(s.angle);
    const ny = Math.cos(s.angle);
    const lateral = slot % 2 === 0 ? -20 : 20;
    cars[i].place(s.x + nx * lateral, s.y + ny * lateral, s.angle);
    progresses[i].placeAt(samples, idx);
    if (drivers[i]) drivers[i].placeAt(idx);
  }
  finishTimes = [null, null, null, null];
  lastLapCount = 0;
  game.race.lap = 0;
  game.race.position = 4;
  game.race.elapsed = 0;
  game.race.bestLap = null;
  game.race.lapFraction = 0;
  game.race.speed = 0;
}

function startRace() {
  placeOnGrid();
  game.state = 'countdown';
  game.countdownT = COUNTDOWN_SECONDS;
  game.countdownStep = -1;
  game.countdownLit = 0;
  sounds.unlock();
}

function playerScore(i) {
  if (finishTimes[i] != null) return 1e12 - finishTimes[i];
  return progresses[i].total;
}

function computePosition() {
  const mine = playerScore(0);
  let pos = 1;
  for (let i = 1; i < 4; i++) if (playerScore(i) > mine) pos++;
  return pos;
}

function update(dt) {
  const now = performance.now();
  if (game.state === 'racing') {
    game.race.elapsed = now - raceStart;
    // Player: keyboard, or the autopilot when ?autodrive=1.
    const driveInput = autodrive
      ? autoDriver.drive(progresses[0].total, progresses[0].total, dt)
      : input.drive();
    if (autodrive) autoDriver.progressIndex = progresses[0].index;
    cars[0].step(driveInput, samples, dt);
    progresses[0].update(samples, cars[0].x, cars[0].y);

    // Lap timing for the player.
    if (progresses[0].lap !== lastLapCount) {
      const lapTime = now - lapStart;
      if (lastLapCount > 0 || progresses[0].lap > 0) {
        if (game.race.bestLap == null || lapTime < game.race.bestLap) game.race.bestLap = lapTime;
      }
      lapStart = now;
      lastLapCount = progresses[0].lap;
      game.race.lap = progresses[0].lap;
      if (progresses[0].lap >= TOTAL_LAPS && finishTimes[0] == null) {
        finishTimes[0] = game.race.elapsed;
        game.state = 'finished';
        sounds.finishFanfare();
      }
    }

    // Rivals chase the line.
    for (let i = 1; i < 4; i++) {
      const d = drivers[i];
      d.progressIndex = progresses[i].index;
      const inp = d.drive(progresses[0].total, progresses[i].total, dt);
      cars[i].step(inp, samples, dt);
      progresses[i].update(samples, cars[i].x, cars[i].y);
      if (progresses[i].lap >= TOTAL_LAPS && finishTimes[i] == null) {
        finishTimes[i] = game.race.elapsed;
      }
    }

    // Bumps between cars.
    for (let i = 0; i < 4; i++) {
      for (let j = i + 1; j < 4; j++) {
        if (collideCars(cars[i], cars[j])) game.shake = Math.max(game.shake, 0.6);
      }
    }

    // Smoke + skid marks while the player slides or runs off the road.
    const player = cars[0];
    if (player.drifting || (player.offTrack && Math.abs(player.speed) > 120)) {
      for (const side of [-1, 1]) {
        const w = player.rearWheel(side);
        smoke.spawn(w.x, w.y, player.vx, player.vy, player.drifting ? 1 : 0.5);
      }
    }
    if (player.drifting && Math.abs(player.slip) > 60) {
      for (const side of [-1, 1]) {
        const w = player.rearWheel(side);
        const prev = player._prevWheel?.[side];
        if (prev) skid.add(prev.x, prev.y, w.x, w.y);
        player._prevWheel = player._prevWheel || {};
        player._prevWheel[side] = { x: w.x, y: w.y };
      }
    } else {
      player._prevWheel = null;
    }
    if (player.wallHit > 0.7) {
      sparks.burst(player.x, player.y, 6);
      game.shake = Math.max(game.shake, 0.8);
    }

    game.race.position = computePosition();
    game.race.speed = Math.abs(player.speed);
    game.race.lapFraction = progresses[0].lapFraction(samples);
    const speedRatio = Math.min(1, Math.abs(player.speed) / cars[0].spec.topSpeed);
    sounds.engine(speedRatio, player.drifting, true);
  } else if (game.state === 'countdown') {
    game.countdownT -= dt;
    const step = Math.min(2, Math.floor((COUNTDOWN_SECONDS - game.countdownT) / 1));
    if (step !== game.countdownStep) {
      game.countdownStep = step;
      game.countdownLit = step + 1;
      sounds.countdownTick(false);
    }
    if (game.countdownT <= 0) {
      game.state = 'racing';
      raceStart = performance.now();
      lapStart = raceStart;
      lastLapCount = 0;
      sounds.countdownTick(true);
    }
    sounds.engine(0, false, false);
  } else {
    sounds.engine(0, false, false);
  }

  smoke.update(dt);
  sparks.update(dt);
  game.shake = Math.max(0, game.shake - dt * 2.2);
  game.frame++;
}

function render() {
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (game.shake > 0.02) {
    const m = game.shake * 7;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  drawGrass(ctx, scenery, game.frame);
  drawTrack(ctx, samples);
  drawStartLine(ctx, samples);
  drawGrandstand(ctx);
  skid.draw(ctx);
  // Draw the cars furthest up the screen first so overlaps read correctly.
  const order = [...cars].sort((a, b) => a.y - b.y);
  for (const car of order) drawCar(ctx, car);
  smoke.draw(ctx);
  sparks.draw(ctx);
  const speedRatio = Math.min(1, Math.abs(cars[0].speed) / cars[0].spec.topSpeed);
  if (game.state === 'racing') drawSpeedLines(ctx, VIEW_W, VIEW_H, speedRatio, game.frame);

  if (game.state === 'menu') {
    drawTitleScreen(ctx);
  } else {
    drawHud(ctx, game.race);
    if (game.state === 'countdown') {
      drawStartLights(ctx, game.countdownLit);
      const n = String(Math.max(1, Math.ceil(game.countdownT)));
      drawCentreMessage(ctx, n, 'GET READY');
    } else if (game.state === 'racing' && game.race.lap === TOTAL_LAPS - 1 && progresses[0].lapFraction(samples) > 0.82) {
      drawCentreMessage(ctx, 'FINAL LAP', '', '#ffd23f');
    } else if (game.state === 'finished') {
      drawResultsScreen(ctx, game.race);
    }
  }
  ctx.restore();
}

function loop(now) {
  const dt = Math.min(1 / 30, Math.max(0.0001, (now - lastTime) / 1000));
  lastTime = now;

  // Menu / results buttons.
  const click = input.takeClick();
  if (click) {
    sounds.unlock();
    if (game.state === 'menu' || game.state === 'finished') startRace();
  }
  if (input.pressed('enter') && (game.state === 'menu' || game.state === 'finished')) startRace();
  if (input.pressed('r') && game.state !== 'menu') startRace();
  if (input.pressed('m')) sounds.toggleMute();

  if (!game.frozen) update(dt);
  render();
  requestAnimationFrame(loop);
}

// Test hook: the headless play-test reads race state through this.
window.__ember = {
  get state() { return game.state; },
  get lap() { return progresses[0].lap; },
  get position() { return game.race.position; },
  get speed() { return Math.abs(cars[0].speed); },
  get elapsed() { return game.race.elapsed; },
  get bestLap() { return game.race.bestLap; },
  get progress() { return progresses[0].total; },
  get finished() { return game.state === 'finished'; },
  get errors() { return window.__emberErrors || []; },
  startRace,
};
window.addEventListener('error', (e) => {
  (window.__emberErrors = window.__emberErrors || []).push(String(e.message));
});

placeOnGrid();
if (shotName && ['start', 'corner', 'battle', 'finish'].includes(shotName)) {
  applyShot(shotName, game, samples);
} else if (autodrive) {
  startRace();
}
requestAnimationFrame(loop);
