// Liga Senja — Kampung Cup: boot + game loop. One job: run the match.
// Opens ?shot=start|play|goal|end&seed=N for staged screenshots (shots.json):
// the same world, placed in a deterministic moment. Otherwise a live match.
import { createWorld, startMatch, step, controlledPlayer } from './world.js';
import { stageShot } from './shots.js';
import { drawWorld } from './render.js';
import { Input } from './input.js';
import { toWorld } from './view.js';
import { ensureAudio, kickSound, passSound, whistleSound, cheerSound } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || (Date.now() % 100000));

const world = createWorld(seed);
const input = new Input(canvas);
let last = performance.now();
let prevState = world.state;
let prevScore = [...world.score];

if (params.get('shot')) {
  stageShot(world, params.get('shot'), seed);
} else {
  world.state = 'title';
}

// Debug handle for the play-test driver (and curious players): read-only state.
window.__game = { world, version: 'liga-senja-1' };

function frame(now) {
  const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
  last = now;
  const inp = input.poll();
  if (inp.start || inp.restart) ensureAudio();

  if (world.state === 'title' && inp.start) {
    startMatch(world);
    whistleSound();
  } else if (world.state === 'fulltime' && inp.restart) {
    startMatch(world);
    whistleSound();
  }

  if (world.state === 'play') {
    // Aim passes and shots at the mouse when it is over the pitch.
    const ctrl = controlledPlayer(world);
    if (inp.mouse.inside && ctrl) {
      const [wx, wy] = toWorld(inp.mouse.x, inp.mouse.y);
      const dx = wx - ctrl.x;
      const dy = wy - ctrl.y;
      const d = Math.hypot(dx, dy);
      if (d > 30) world.aim = { x: dx / d, y: dy / d };
    }
    if (inp.pass) passSound();
    if (inp.shoot) kickSound();
    step(world, inp, dt);
  } else {
    step(world, { move: { x: 0, y: 0 }, pass: false, shoot: false, sprint: false }, dt);
  }

  // Sound the moments that matter.
  if (world.state === 'goal' && prevState !== 'goal') cheerSound();
  if (world.state === 'fulltime' && prevState !== 'fulltime') whistleSound(true);
  if (world.score[0] !== prevScore[0] || world.score[1] !== prevScore[1]) {
    prevScore = [...world.score];
  }
  prevState = world.state;

  drawWorld(ctx, world, world.state === 'play' ? controlledPlayer(world) : null, now);
  requestAnimationFrame(frame);
}

drawWorld(ctx, world, null, performance.now());
requestAnimationFrame(frame);
