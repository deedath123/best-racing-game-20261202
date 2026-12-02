// Ember Circuit — HUD: lap, speed, position, times and race messages.
// Drawn big and high-contrast on dark pills, so it stays legible when the
// screenshot is shrunk to a contact-sheet cell.

import { VIEW_W, VIEW_H, TOTAL_LAPS, speedToKmh } from './config.js';

function pill(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10, 12, 18, 0.72)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function formatTime(ms) {
  if (ms == null || !Number.isFinite(ms)) return '--:--.---';
  const total = Math.floor(ms);
  const m = Math.floor(total / 60000);
  const s = Math.floor((total % 60000) / 1000);
  const frac = total % 1000;
  return `${m}:${String(s).padStart(2, '0')}.${String(frac).padStart(3, '0')}`;
}

export function drawHud(ctx, race) {
  ctx.save();
  ctx.textBaseline = 'middle';

  // Lap, top-left.
  pill(ctx, 16, 14, 168, 62);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LAP', 30, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Arial, sans-serif';
  const lapShown = Math.min(race.lap + 1, TOTAL_LAPS);
  ctx.fillText(`${lapShown}/${TOTAL_LAPS}`, 30, 56);

  // Position, top-right.
  pill(ctx, VIEW_W - 184, 14, 168, 62);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('POSITION', VIEW_W - 170, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText(`${race.position}/4`, VIEW_W - 170, 56);

  // Speed, bottom-right — the biggest number on the screen.
  pill(ctx, VIEW_W - 216, VIEW_H - 84, 200, 68);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(speedToKmh(race.speed)), VIEW_W - 76, VIEW_H - 52);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('km/h', VIEW_W - 68, VIEW_H - 50);

  // Times, bottom-left.
  pill(ctx, 16, VIEW_H - 84, 250, 68);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BEST LAP', 30, VIEW_H - 66);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px Arial, sans-serif';
  ctx.fillText(formatTime(race.bestLap), 30, VIEW_H - 40);
  ctx.fillStyle = '#9fb3c8';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillText(`TIME ${formatTime(race.elapsed)}`, 150, VIEW_H - 66);

  // Lap progress bar, bottom-centre.
  const bw = 320;
  const bx = (VIEW_W - bw) / 2;
  const by = VIEW_H - 34;
  ctx.fillStyle = 'rgba(10,12,18,0.6)';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#ff5a1f';
  ctx.beginPath();
  ctx.roundRect(bx, by, Math.max(10, bw * race.lapFraction), 10, 5);
  ctx.fill();

  ctx.restore();
}

// Big centre message (countdown numbers, FINAL LAP, FINISH).
export function drawCentreMessage(ctx, text, sub, colour = '#ffffff') {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = colour;
  ctx.font = 'bold 84px Arial, sans-serif';
  ctx.fillText(text, VIEW_W / 2, VIEW_H / 2 - 18);
  if (sub) {
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(sub, VIEW_W / 2, VIEW_H / 2 + 46);
  }
  ctx.restore();
}

// The three start lights over the track, plus GO.
export function drawStartLights(ctx, lit) {
  const cx = VIEW_W / 2;
  const cy = 172;
  ctx.save();
  ctx.fillStyle = 'rgba(10,12,18,0.78)';
  ctx.beginPath();
  ctx.roundRect(cx - 96, cy - 26, 192, 52, 12);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const x = cx - 58 + i * 58;
    ctx.beginPath();
    ctx.arc(x, cy, 17, 0, Math.PI * 2);
    ctx.fillStyle = i < lit ? '#ff2d2d' : '#3a1212';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

// Title screen + results screen, drawn over the track.
export function drawTitleScreen(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 10, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5a1f';
  ctx.font = 'bold 92px Arial, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 24;
  ctx.fillText('EMBER CIRCUIT', VIEW_W / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText('3 laps · 4 cars · one hairpin that bites', VIEW_W / 2, 312);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO RACE', VIEW_W / 2, 380);
  ctx.fillStyle = '#c8d3de';
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText('Arrows / WASD to drive · Space to drift · brake early, win the corner', VIEW_W / 2, 424);
  ctx.fillText('R to restart · M to mute', VIEW_W / 2, 456);
  ctx.restore();
}

export function drawResultsScreen(ctx, race) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 10, 16, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = race.position === 1 ? '#ffd23f' : '#ffffff';
  ctx.font = 'bold 72px Arial, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 20;
  const headline = race.position === 1 ? 'YOU WIN!' : `P${race.position} — FINISH`;
  ctx.fillText(headline, VIEW_W / 2, 240);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillText(`Total ${formatTime(race.elapsed)}   ·   Best lap ${formatTime(race.bestLap)}`, VIEW_W / 2, 312);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText('CLICK OR PRESS R TO RACE AGAIN', VIEW_W / 2, 372);
  ctx.restore();
}
