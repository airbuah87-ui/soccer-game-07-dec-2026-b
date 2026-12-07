// Liga Senja — Kampung Cup: match logic. One job: the rules of the game.
// Pure: no DOM, no canvas, no network. Importable from Node for tests.
// State machine: 'title' -> 'play' -> 'goal' (celebration) -> 'play' ... -> 'fulltime'.
import {
  PITCH,
  MATCH_SECONDS,
  GOAL_CELEBRATION_SECONDS,
  PLAYER_RADIUS,
  BALL_RADIUS,
  WALK_SPEED,
  SPRINT_SPEED,
  DRIBBLE_FACTOR,
  PRESS_FACTOR,
  STAMINA_MAX,
  STAMINA_DRAIN,
  STAMINA_REGEN,
  PASS_SPEED,
  SHOT_SPEED,
  SHOT_RISE,
  BALL_FRICTION,
  BALL_GRAVITY,
  STEAL_SECONDS,
  ROLES,
  HOME_SPOTS,
  TEAMS,
} from './config.js';
import { mulberry32 } from './random.js';

const CENTER_Y = PITCH.height / 2;
const GOAL_HALF = PITCH.goalWidth / 2;

export function homeSpot(team, idx) {
  const s = HOME_SPOTS[idx];
  return {
    x: team === 0 ? s.x : PITCH.width - s.x,
    y: CENTER_Y + s.y,
  };
}

export function createWorld(seed = 1) {
  const players = [];
  for (let t = 0; t < 2; t++) {
    for (let i = 0; i < ROLES.length; i++) {
      const spot = homeSpot(t, i);
      players.push({
        team: t,
        idx: i,
        role: ROLES[i],
        x: spot.x,
        y: spot.y,
        vx: 0,
        vy: 0,
        fx: TEAMS[t].attackDir, // facing x
        fy: 0,
        stamina: STAMINA_MAX,
        sprinting: false,
        home: spot,
      });
    }
  }
  return {
    seed,
    rng: mulberry32(seed),
    state: 'title',
    timeLeft: MATCH_SECONDS,
    score: [0, 0],
    goalTimer: 0,
    scorer: -1,
    message: '',
    crowd: 0,
    stealTimer: 0,
    ball: {
      x: PITCH.width / 2,
      y: CENTER_Y,
      vx: 0,
      vy: 0,
      z: 0,
      vz: 0,
      owner: null,
    },
    players,
    kickoffTeam: 0,
  };
}

// Put everyone on their home spot, ball in the middle, owned by the kicking
// team's forward. The conceding team kicks off after a goal.
export function kickoff(world, team) {
  for (const p of world.players) {
    p.x = p.home.x;
    p.y = p.home.y;
    p.vx = 0;
    p.vy = 0;
    p.fx = TEAMS[p.team].attackDir;
    p.fy = 0;
  }
  const kicker = world.players.find((p) => p.team === team && p.role === 'FW');
  kicker.x = PITCH.width / 2 - TEAMS[team].attackDir * 26;
  kicker.y = CENTER_Y;
  // Nobody from the other team crowds the kickoff: push anyone inside the
  // centre circle out to its edge so the ball is not stolen on the whistle.
  for (const p of world.players) {
    if (p.team === team) continue;
    const dx = p.x - PITCH.width / 2;
    const dy = p.y - CENTER_Y;
    const d = Math.hypot(dx, dy);
    if (d < 70 && d > 0.01) {
      p.x = PITCH.width / 2 + (dx / d) * 70;
      p.y = CENTER_Y + (dy / d) * 70;
    } else if (d <= 0.01) {
      p.x = PITCH.width / 2 + 70;
    }
  }
  world.ball.x = PITCH.width / 2;
  world.ball.y = CENTER_Y;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.z = 0;
  world.ball.vz = 0;
  world.ball.owner = kicker;
  world.stealTimer = 0;
  world.goalTimer = 0;
  world.state = 'play';
  world.kickoffTeam = team;
}

export function startMatch(world) {
  world.score = [0, 0];
  world.timeLeft = MATCH_SECONDS;
  world.scorer = -1;
  world.message = '';
  world.crowd = 0;
  kickoff(world, 0);
}

// The human drives one player: the ball carrier when their team has it,
// otherwise the outfield player nearest the ball.
export function controlledPlayer(world) {
  if (world.ball.owner && world.ball.owner.team === 0) return world.ball.owner;
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.team !== 0 || p.role === 'GK') continue;
    const d = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function clampPlayer(p) {
  p.x = Math.max(PLAYER_RADIUS, Math.min(PITCH.width - PLAYER_RADIUS, p.x));
  p.y = Math.max(PLAYER_RADIUS, Math.min(PITCH.height - PLAYER_RADIUS, p.y));
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  const s = Math.min(speed, d / dt);
  p.vx = (dx / d) * s;
  p.vy = (dy / d) * s;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.fx = dx / d;
  p.fy = dy / d;
  clampPlayer(p);
}

function separatePlayers(world) {
  const ps = world.players;
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i];
      const b = ps[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_RADIUS * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        clampPlayer(a);
        clampPlayer(b);
      }
    }
  }
}

function nearestOpponentToBall(world, team, exclude) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.team === team || p.role === 'GK' || p === exclude) continue;
    const d = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function goalkeeperSpot(world, team) {
  // Own goal line x, tracking the ball's height, clamped to the mouth.
  const gx = team === 0 ? 30 : PITCH.width - 30;
  const gy = Math.max(
    CENTER_Y - GOAL_HALF - 20,
    Math.min(CENTER_Y + GOAL_HALF + 20, world.ball.y),
  );
  return { x: gx, y: gy };
}

function aiMove(world, p, dt, ctrl) {
  const ball = world.ball;
  const ownGoalX = p.team === 0 ? 0 : PITCH.width;
  if (p.role === 'GK') {
    const spot = goalkeeperSpot(world, p.team);
    moveToward(p, spot.x, spot.y, WALK_SPEED * 0.9, dt);
    return;
  }
  if (ball.owner && ball.owner.team === p.team) {
    if (ball.owner === p) {
      // The carrier dribbles at the opponent's goal, not to a support spot.
      const goalX = TEAMS[p.team].attackDir === 1 ? PITCH.width : 0;
      const goalY = CENTER_Y + (p.idx - 2) * 18;
      moveToward(p, goalX, goalY, WALK_SPEED * DRIBBLE_FACTOR, dt);
      return;
    }
    // Our team has it: spread to a support spot, shifted toward the attack.
    const shift = (ball.x - PITCH.width / 2) * 0.25;
    const tx = Math.max(60, Math.min(PITCH.width - 60, p.home.x + shift * TEAMS[p.team].attackDir));
    const ty = p.home.y + (ball.y - CENTER_Y) * 0.2;
    moveToward(p, tx, ty, WALK_SPEED, dt);
    return;
  }
  if (ball.owner) {
    // They have it: the nearest AI outfield presses the carrier, the rest hold.
    // (The human-controlled player never auto-presses.)
    const presser = nearestOpponentToBall(world, ball.owner.team, ctrl);
    if (presser === p) {
      moveToward(p, ball.owner.x, ball.owner.y, WALK_SPEED * PRESS_FACTOR, dt);
    } else {
      moveToward(p, p.home.x, p.home.y, WALK_SPEED, dt);
    }
    return;
  }
  // Loose ball: nearest AI chases, the rest hold.
  let chase = null;
  let bestD = Infinity;
  for (const q of world.players) {
    if (q.team !== p.team || q.role === 'GK' || q === ctrl) continue;
    const d = Math.hypot(q.x - ball.x, q.y - ball.y);
    if (d < bestD) {
      bestD = d;
      chase = q;
    }
  }
  if (chase === p) moveToward(p, ball.x, ball.y, WALK_SPEED, dt);
  else moveToward(p, p.home.x, p.home.y, WALK_SPEED, dt);
}

function humanMove(world, p, input, dt) {
  const mx = input.move?.x ?? 0;
  const my = input.move?.y ?? 0;
  const mag = Math.hypot(mx, my);
  const wantSprint = !!input.sprint && p.stamina > 0 && mag > 0.1;
  p.sprinting = wantSprint;
  if (mag < 0.1) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  const hasBall = world.ball.owner === p;
  let speed = wantSprint ? SPRINT_SPEED : WALK_SPEED;
  if (hasBall) speed *= DRIBBLE_FACTOR;
  // Tired legs are slower.
  speed *= 0.7 + 0.3 * (p.stamina / STAMINA_MAX);
  const nx = mx / mag;
  const ny = my / mag;
  p.vx = nx * speed;
  p.vy = ny * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.fx = nx;
  p.fy = ny;
  clampPlayer(p);
}

function updateStamina(world, dt) {
  for (const p of world.players) {
    if (p.sprinting) p.stamina = Math.max(0, p.stamina - STAMINA_DRAIN * dt);
    else p.stamina = Math.min(STAMINA_MAX, p.stamina + STAMINA_REGEN * dt);
  }
}

function tryPickup(world) {
  const ball = world.ball;
  if (ball.owner) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 260) return; // too hot to trap
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best && bestD < 26) {
    ball.owner = best;
    ball.vx = 0;
    ball.vy = 0;
    ball.z = 0;
    ball.vz = 0;
  }
}

function trySteal(world, dt) {
  const ball = world.ball;
  if (!ball.owner) return;
  const carrier = ball.owner;
  let thief = null;
  for (const p of world.players) {
    if (p.team === carrier.team) continue;
    if (Math.hypot(p.x - carrier.x, p.y - carrier.y) < 20) {
      thief = p;
      break;
    }
  }
  if (!thief) {
    world.stealTimer = 0;
    return;
  }
  world.stealTimer += dt;
  if (world.stealTimer >= STEAL_SECONDS) {
    ball.owner = thief;
    world.stealTimer = 0;
  }
}

function stepBall(world, dt) {
  const ball = world.ball;
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + o.fx * (PLAYER_RADIUS + BALL_RADIUS + 2);
    ball.y = o.y + o.fy * (PLAYER_RADIUS + BALL_RADIUS + 2);
    ball.z = Math.max(0, ball.z - 320 * dt);
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const damp = Math.exp(-BALL_FRICTION * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (Math.hypot(ball.vx, ball.vy) < 8) {
    ball.vx = 0;
    ball.vy = 0;
  }
  // The shot rises, then falls back.
  ball.z += ball.vz * dt;
  ball.vz -= BALL_GRAVITY * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    ball.vz = Math.abs(ball.vz) > 60 ? -ball.vz * 0.45 : 0;
  }
  // Top and bottom walls always bounce.
  if (ball.y < BALL_RADIUS) {
    ball.y = BALL_RADIUS;
    ball.vy = Math.abs(ball.vy) * 0.55;
  } else if (ball.y > PITCH.height - BALL_RADIUS) {
    ball.y = PITCH.height - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  // Goal lines: inside the mouth is a goal, outside it bounces.
  // Only while play is live: during the celebration the ball rests in the
  // net and must not score again every step.
  const inMouth = Math.abs(ball.y - CENTER_Y) < GOAL_HALF;
  if (world.state !== 'play') {
    ball.x = Math.max(BALL_RADIUS, Math.min(PITCH.width - BALL_RADIUS, ball.x));
  } else if (ball.x <= 0) {
    if (inMouth) scoreGoal(world, 1);
    else {
      ball.x = BALL_RADIUS;
      ball.vx = Math.abs(ball.vx) * 0.55;
    }
  } else if (ball.x >= PITCH.width) {
    if (inMouth) scoreGoal(world, 0);
    else {
      ball.x = PITCH.width - BALL_RADIUS;
      ball.vx = -Math.abs(ball.vx) * 0.55;
    }
  }
}

function scoreGoal(world, team) {
  world.score[team] += 1;
  world.state = 'goal';
  world.goalTimer = GOAL_CELEBRATION_SECONDS;
  world.scorer = team;
  world.crowd = 1;
  const name = TEAMS[team].name.toUpperCase();
  world.message = `GOOOL! ${name} ${world.score[0]}-${world.score[1]}`;
  world.ball.vx = 0;
  world.ball.vy = 0;
}

function finishMatch(world) {
  world.timeLeft = 0;
  world.state = 'fulltime';
  const [a, b] = world.score;
  if (a > b) world.message = `FULL TIME — ${TEAMS[0].name} WIN ${a}-${b}`;
  else if (b > a) world.message = `FULL TIME — ${TEAMS[1].name} WIN ${a}-${b}`;
  else world.message = `FULL TIME — DRAW ${a}-${a}`;
  world.crowd = 0.6;
}

// Pass to the teammate best aligned with the aim (or the attack direction).
export function passBall(world, team) {
  const ball = world.ball;
  const carrier = ball.owner;
  if (!carrier || carrier.team !== team) return false;
  const aimX = world.aim?.x ?? TEAMS[team].attackDir;
  const aimY = world.aim?.y ?? 0;
  const aimLen = Math.hypot(aimX, aimY) || 1;
  const ax = aimX / aimLen;
  const ay = aimY / aimLen;
  let best = null;
  let bestScore = -Infinity;
  for (const p of world.players) {
    if (p.team !== team || p === carrier) continue;
    const dx = p.x - ball.x;
    const dy = p.y - ball.y;
    const d = Math.hypot(dx, dy);
    if (d < 1) continue;
    const align = (dx * ax + dy * ay) / d;
    const score = align * 2 - d / 600 + (p.role === 'GK' ? -1 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }
  if (!best) return false;
  // Lead the receiver a touch so the pass travels to meet them.
  const tx = best.x + best.vx * 0.25;
  const ty = best.y + best.vy * 0.25;
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * PASS_SPEED;
  ball.vy = (dy / d) * PASS_SPEED;
  ball.vz = 40;
  ball.owner = null;
  return true;
}

// Shoot at the opponent's goal. The ball rises as it flies.
export function shootBall(world, team) {
  const ball = world.ball;
  const carrier = ball.owner;
  if (!carrier || carrier.team !== team) return false;
  const dir = TEAMS[team].attackDir;
  const goalX = dir === 1 ? PITCH.width : 0;
  const aimY = Math.max(-GOAL_HALF + 15, Math.min(GOAL_HALF - 15, (world.aim?.y ?? 0) * 40));
  const dx = goalX - ball.x;
  const dy = CENTER_Y + aimY - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * SHOT_SPEED;
  ball.vy = (dy / d) * SHOT_SPEED;
  ball.vz = SHOT_RISE;
  ball.owner = null;
  return true;
}

export function step(world, input, dt) {
  world.crowd = Math.max(0, world.crowd - dt * 0.25);
  if (world.state === 'title' || world.state === 'fulltime') {
    for (const p of world.players) moveToward(p, p.home.x, p.home.y, WALK_SPEED * 0.5, dt);
    return;
  }
  if (world.state === 'goal') {
    world.goalTimer -= dt;
    stepBall(world, dt);
    if (world.goalTimer <= 0) kickoff(world, 1 - world.scorer);
    return;
  }
  // state === 'play'
  world.timeLeft -= dt;
  if (world.timeLeft <= 0) {
    finishMatch(world);
    return;
  }
  const ctrl = controlledPlayer(world);
  if (ctrl) humanMove(world, ctrl, input ?? {}, dt);
  for (const p of world.players) {
    if (p === ctrl) continue;
    aiMove(world, p, dt, ctrl);
  }
  if (input?.pass) passBall(world, 0);
  if (input?.shoot) shootBall(world, 0);
  separatePlayers(world);
  updateStamina(world, dt);
  stepBall(world, dt);
  trySteal(world, dt);
  tryPickup(world);
}
