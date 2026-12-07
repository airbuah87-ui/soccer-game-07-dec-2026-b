// TDD tests for Liga Senja — Kampung Cup (best-soccer-game-20261207-1600).
// Pure-logic tests: world.js / shots.js import no DOM, so they run in Node.
// Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, startMatch, step, passBall, shootBall, kickoff, controlledPlayer } from '../game/src/world.js';
import { stageShot } from '../game/src/shots.js';
import { PITCH } from '../game/src/config.js';

const NO_INPUT = { move: { x: 0, y: 0 }, pass: false, shoot: false, sprint: false, aim: null };
const STEP = 1 / 60;

function runSteps(world, input, seconds) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) step(world, input, STEP);
}

test('world is deterministic for the same seed', () => {
  const a = createWorld(7);
  const b = createWorld(7);
  assert.deepEqual(a.players.map((p) => [p.x, p.y]), b.players.map((p) => [p.x, p.y]));
  assert.equal(a.ball.x, b.ball.x);
});

test('free ball rolls and friction slows it down', () => {
  const w = createWorld(1);
  startMatch(w);
  w.ball.owner = null;
  w.ball.x = 500; w.ball.y = 300; w.ball.vx = 400; w.ball.vy = 0;
  const speed0 = Math.hypot(w.ball.vx, w.ball.vy);
  runSteps(w, NO_INPUT, 1);
  const speed1 = Math.hypot(w.ball.vx, w.ball.vy);
  assert.ok(speed1 < speed0, `speed should decay: ${speed0} -> ${speed1}`);
  assert.ok(speed1 < 200, `after 1s ball should be slow: ${speed1}`);
});

test('goal inside the mouth counts: score rises and state becomes goal', () => {
  const w = createWorld(1);
  startMatch(w);
  w.ball.owner = null;
  // Team 0 attacks right: ball crosses right line inside the mouth.
  w.ball.x = PITCH.width - 5; w.ball.y = PITCH.height / 2; w.ball.vx = 300; w.ball.vy = 0;
  step(w, NO_INPUT, STEP);
  assert.equal(w.score[0], 1);
  assert.equal(w.state, 'goal');
  assert.ok(w.crowd > 0.5, 'crowd should erupt on a goal');
});

test('ball crossing outside the mouth bounces, no goal', () => {
  const w = createWorld(1);
  startMatch(w);
  w.ball.owner = null;
  w.ball.x = PITCH.width - 5; w.ball.y = 40; w.ball.vx = 300; w.ball.vy = 0;
  step(w, NO_INPUT, STEP);
  assert.equal(w.score[0], 0);
  assert.equal(w.score[1], 0);
  assert.ok(w.ball.vx < 0, 'ball should bounce back off the wall');
});

test('kickoff after a goal resets positions and resumes play', () => {
  const w = createWorld(1);
  startMatch(w);
  w.ball.owner = null;
  w.ball.x = PITCH.width - 5; w.ball.y = PITCH.height / 2; w.ball.vx = 300; w.ball.vy = 0;
  step(w, NO_INPUT, STEP);
  assert.equal(w.state, 'goal');
  // Step until the celebration ends (at most 3s): the kickoff step itself is
  // the moment play resumes, so the ball must be at the centre then.
  let guard = 0;
  while (w.state === 'goal' && guard++ < 300) step(w, NO_INPUT, STEP);
  assert.equal(w.state, 'play');
  assert.ok(Math.abs(w.ball.x - PITCH.width / 2) < 60, `ball restarts near centre: ${w.ball.x}`);
  assert.equal(w.ball.y, PITCH.height / 2);
  assert.ok(w.ball.owner !== null, 'someone should own the ball at kickoff');
  // And play really resumes: the clock ticks again.
  const t0 = w.timeLeft;
  runSteps(w, NO_INPUT, 0.5);
  assert.ok(w.timeLeft < t0, 'clock should run after kickoff');
});

test('clock counts down and full time ends the match', () => {
  const w = createWorld(1);
  startMatch(w);
  w.timeLeft = 0.5;
  runSteps(w, NO_INPUT, 1);
  assert.equal(w.state, 'fulltime');
  assert.equal(w.timeLeft, 0);
});

test('pass sends the ball toward a teammate', () => {
  const w = createWorld(1);
  startMatch(w);
  const carrier = w.players.find((p) => p.team === 0 && p.role === 'FW');
  w.ball.owner = carrier;
  w.ball.x = carrier.x; w.ball.y = carrier.y;
  passBall(w, 0);
  assert.equal(w.ball.owner, null);
  const speed = Math.hypot(w.ball.vx, w.ball.vy);
  assert.ok(speed > 300, `pass should be firm: ${speed}`);
  // Ball must travel toward some teammate (not backwards to own goal).
  const mates = w.players.filter((p) => p.team === 0 && p !== carrier);
  const toward = mates.some((m) => {
    const dx = m.x - w.ball.x, dy = m.y - w.ball.y;
    return (dx * w.ball.vx + dy * w.ball.vy) > 0;
  });
  assert.ok(toward, 'pass direction should aim at a teammate');
});

test('shoot drives the ball fast toward the opponent goal', () => {
  const w = createWorld(1);
  startMatch(w);
  const carrier = w.players.find((p) => p.team === 0 && p.role === 'FW');
  w.ball.owner = carrier;
  w.ball.x = carrier.x; w.ball.y = carrier.y;
  shootBall(w, 0);
  assert.equal(w.ball.owner, null);
  assert.ok(w.ball.vx > 500, `shot should fly at the goal: vx=${w.ball.vx}`);
  assert.ok(w.ball.vz > 0, 'shot should rise');
});

test('sprint drains stamina, resting restores it', () => {
  const w = createWorld(1);
  startMatch(w);
  const p = w.players.find((pl) => pl.team === 0 && pl.role === 'FW');
  const s0 = p.stamina;
  runSteps(w, { ...NO_INPUT, move: { x: 1, y: 0 }, sprint: true }, 2);
  assert.ok(p.stamina < s0 - 20, `sprint should drain stamina: ${s0} -> ${p.stamina}`);
  const s1 = p.stamina;
  runSteps(w, NO_INPUT, 2);
  assert.ok(p.stamina > s1, `rest should restore stamina: ${s1} -> ${p.stamina}`);
});

test('players cannot leave the pitch', () => {
  const w = createWorld(1);
  startMatch(w);
  const p = w.players[0];
  p.x = -80; p.y = -80;
  step(w, NO_INPUT, STEP);
  assert.ok(p.x >= 0 && p.y >= 0, `player clamped inside: ${p.x}, ${p.y}`);
  p.x = PITCH.width + 80; p.y = PITCH.height + 80;
  step(w, NO_INPUT, STEP);
  assert.ok(p.x <= PITCH.width && p.y <= PITCH.height, `player clamped inside: ${p.x}, ${p.y}`);
});

test('AI presser closes down the ball carrier', () => {
  const w = createWorld(1);
  startMatch(w);
  // The blue keeper holds the ball on his own line and stays there, so the
  // run isolates pressing: the orange outfield must close the distance.
  const keeper = w.players.find((p) => p.team === 1 && p.role === 'GK');
  w.ball.owner = keeper;
  w.ball.x = keeper.x;
  w.ball.y = keeper.y;
  // The human-controlled player never auto-presses: measure the AI pressers.
  const nearest0 = () => Math.min(...w.players
    .filter((p) => p.team === 0 && p.role !== 'GK' && p !== controlledPlayer(w))
    .map((p) => Math.hypot(p.x - w.ball.x, p.y - w.ball.y)));
  const d0 = nearest0();
  assert.ok(d0 > 200, `presser should start far: ${d0}`);
  runSteps(w, NO_INPUT, 1.5);
  assert.ok(nearest0() < d0 - 100, `presser should close in: ${d0} -> ${nearest0()}`);
});

test('staged shots produce the expected score and clock', () => {
  const w = createWorld(1);
  stageShot(w, 'start', 1);
  assert.equal(w.state, 'title');
  assert.deepEqual(w.score, [0, 0]);
  assert.equal(w.timeLeft, 180);
  stageShot(w, 'play', 1);
  assert.equal(w.state, 'play');
  assert.deepEqual(w.score, [1, 0]);
  assert.equal(w.timeLeft, 84);
  stageShot(w, 'goal', 1);
  assert.equal(w.state, 'goal');
  assert.deepEqual(w.score, [2, 1]);
  assert.ok(w.crowd > 0.5);
  stageShot(w, 'end', 1);
  assert.equal(w.state, 'fulltime');
  assert.deepEqual(w.score, [2, 1]);
  assert.equal(w.timeLeft, 0);
});
