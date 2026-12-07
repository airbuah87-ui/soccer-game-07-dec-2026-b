// Liga Senja — Kampung Cup: everything you see. One job: draw the match.
// Canvas 1280x720. The scoreboard, the marked pitch, the crowd and the banners
// are all drawn here, so a screenshot shows the whole game at a glance.
import { PITCH, TEAMS, PLAYER_RADIUS, BALL_RADIUS } from './config.js';
import { VIEW, toScreen } from './view.js';

const S = VIEW.scale;
const CROWD_COLORS = ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#f472b6', '#e5e7eb'];
const trail = [];

function clockText(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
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

function drawScoreboard(ctx, world) {
  ctx.fillStyle = '#111827';
  roundRect(ctx, 16, 10, VIEW.width - 32, 48, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Left team.
  ctx.fillStyle = TEAMS[0].color;
  roundRect(ctx, 34, 22, 46, 24, 5);
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(TEAMS[0].short, 57, 35);
  ctx.fillStyle = '#f9fafb';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(TEAMS[0].name, 92, 35);
  // Score in the middle.
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${world.score[0]} - ${world.score[1]}`, VIEW.width / 2 - 70, 35);
  // Clock beside the score.
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(clockText(world.timeLeft), VIEW.width / 2 + 70, 35);
  // Right team.
  ctx.fillStyle = TEAMS[1].color;
  roundRect(ctx, VIEW.width - 80, 22, 46, 24, 5);
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(TEAMS[1].short, VIEW.width - 57, 35);
  ctx.fillStyle = '#f9fafb';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(TEAMS[1].name, VIEW.width - 92, 35);
  // Small caption under the clock.
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LIGA SENJA • KAMPUNG CUP', VIEW.width / 2, 52);
}

function drawPitch(ctx) {
  const [x0, y0] = [VIEW.ox, VIEW.oy];
  const w = VIEW.pitchW;
  const h = VIEW.pitchH;
  // Mowing stripes.
  const stripes = 7;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2e9e4f' : '#2a8f47';
    ctx.fillRect(x0 + (w / stripes) * i, y0, w / stripes + 1, h);
  }
  // Goals sit outside the lines: draw the net boxes first.
  const goalW = PITCH.goalWidth * S;
  const goalD = PITCH.goalDepth * S;
  const gy0 = y0 + (h - goalW) / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? x0 - goalD : x0 + w;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(gx, gy0, goalD, goalW);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.strokeRect(gx, gy0, goalD, goalW);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (goalD / 4) * i, gy0);
      ctx.lineTo(gx + (goalD / 4) * i, gy0 + goalW);
      ctx.stroke();
    }
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, gy0 + (goalW / 5) * i);
      ctx.lineTo(gx + goalD, gy0 + (goalW / 5) * i);
      ctx.stroke();
    }
  }
  // Lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x0, y0, w, h);
  // Halfway line + centre circle.
  ctx.beginPath();
  ctx.moveTo(x0 + w / 2, y0);
  ctx.lineTo(x0 + w / 2, y0 + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x0 + w / 2, y0 + h / 2, 82 * S, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(x0 + w / 2, y0 + h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty + goal boxes, both ends.
  for (const side of [0, 1]) {
    const bx = side === 0 ? x0 : x0 + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(bx, bx + dir * 130 * S), y0 + (h - 320 * S) / 2, 130 * S, 320 * S);
    ctx.strokeRect(Math.min(bx, bx + dir * 58 * S), y0 + (h - 180 * S) / 2, 58 * S, 180 * S);
    ctx.beginPath();
    ctx.arc(bx + dir * 92 * S, y0 + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy] of [[x0, y0], [x0 + w, y0], [x0, y0 + h], [x0 + w, y0 + h]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawCrowd(ctx, world, now) {
  const jump = world.crowd;
  for (const rowY of [70, 694]) {
    for (let i = 0; i < 74; i++) {
      const x = 58 + i * 16.5;
      const lift = jump * Math.abs(Math.sin(now * 0.011 + i * 0.7)) * 12;
      ctx.fillStyle = CROWD_COLORS[i % CROWD_COLORS.length];
      ctx.beginPath();
      ctx.arc(x, rowY - lift, 5.5 + jump * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPlayers(ctx, world, controlled) {
  for (const p of world.players) {
    const [sx, sy] = toScreen(p.x, p.y);
    const r = PLAYER_RADIUS * S;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + r * 0.7, r * 0.9, r * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled player: white ring + marker.
    if (p === controlled) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, r + 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(sx, sy - r - 14);
      ctx.lineTo(sx - 6, sy - r - 4);
      ctx.lineTo(sx + 6, sy - r - 4);
      ctx.closePath();
      ctx.fill();
    }
    // Kit.
    ctx.fillStyle = TEAMS[p.team].color;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = TEAMS[p.team].dark;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Shirt number.
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(r)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.idx + 1), sx, sy + 0.5);
    // Stamina bar under the boots.
    const bw = 28;
    const bx = sx - bw / 2;
    const by = sy + r + 5;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(bx, by, bw, 4);
    ctx.fillStyle = p.stamina > 50 ? '#4ade80' : p.stamina > 25 ? '#fbbf24' : '#ef4444';
    ctx.fillRect(bx, by, bw * (p.stamina / 100), 4);
  }
}

function drawBall(ctx, world) {
  const b = world.ball;
  const [sx, sy] = toScreen(b.x, b.y);
  const lift = b.z * S * 0.9;
  const r = BALL_RADIUS * S * (1 + b.z * 0.0012);
  // Trail: the ball must read at speed.
  trail.push([sx, sy - lift]);
  if (trail.length > 9) trail.shift();
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > 120) {
    for (let i = 0; i < trail.length; i++) {
      const a = (i / trail.length) * 0.25;
      ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(trail[i][0], trail[i][1], r * (0.4 + 0.6 * (i / trail.length)), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Shadow on the grass (shrinks as the ball rises).
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 4, r * (1 - Math.min(0.5, b.z * 0.001)), r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself: white with black patches.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx, sy - lift, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#111827';
  for (const [dx, dy, pr] of [[0, 0, 0.32], [-0.45, -0.35, 0.22], [0.45, 0.3, 0.22]]) {
    ctx.beginPath();
    ctx.arc(sx + dx * r, sy - lift + dy * r, r * pr, 0, Math.PI * 2);
    ctx.fill();
  }
}

function banner(ctx, lines, sub) {
  ctx.fillStyle = 'rgba(10,15,30,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let y = VIEW.height / 2 - (lines.length - 1) * 34;
  for (const [text, size, color] of lines) {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px system-ui, sans-serif`;
    ctx.fillText(text, VIEW.width / 2, y);
    y += 68;
  }
  if (sub) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(sub, VIEW.width / 2, y + 8);
  }
}

export function drawWorld(ctx, world, controlled, now) {
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawScoreboard(ctx, world);
  drawPitch(ctx);
  drawCrowd(ctx, world, now);
  drawPlayers(ctx, world, controlled);
  drawBall(ctx, world);
  if (world.state === 'title') {
    banner(
      ctx,
      [
        ['LIGA SENJA', 64, '#fbbf24'],
        ['KAMPUNG CUP', 30, '#f9fafb'],
      ],
      'WASD / arrows move  •  X pass  •  SPACE shoot  •  SHIFT sprint  •  Click to pass  •  Press ENTER to kick off',
    );
  } else if (world.state === 'goal') {
    banner(ctx, [[world.message, 52, '#fbbf24']], 'The crowd is on its feet');
  } else if (world.state === 'fulltime') {
    banner(
      ctx,
      [
        ['FULL TIME', 56, '#f9fafb'],
        [world.message.replace('FULL TIME — ', ''), 30, '#fbbf24'],
      ],
      'Press R to play again',
    );
  }
}
