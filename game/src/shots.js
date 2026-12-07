// Liga Senja — Kampung Cup: staged scenes for screenshots. One job: set the scene.
// Each shot is a real render of the game's own code: the same world, placed in a
// deterministic moment (?shot=start|play|goal|end&seed=N in shots.json).
import { PITCH } from './config.js';
import { createWorld, startMatch, kickoff } from './world.js';

function resetInto(world, seed) {
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

export function stageShot(world, name, seed = 1) {
  resetInto(world, seed);
  if (name === 'start') {
    // Kickoff, title screen: both teams lined up, 0-0, 3:00 on the clock.
    world.state = 'title';
    world.message = 'LIGA SENJA — KAMPUNG CUP';
    return world;
  }
  if (name === 'play') {
    // Mid-match: 1-0, 1:24 left, the ball alive at the feet of the forward,
    // a blue defender closing in, the rest spread across the pitch.
    startMatch(world);
    world.score = [1, 0];
    world.timeLeft = 84;
    const fw = world.players.find((p) => p.team === 0 && p.role === 'FW');
    fw.x = 680;
    fw.y = 280;
    world.ball.owner = fw;
    world.ball.x = fw.x + 20;
    world.ball.y = fw.y;
    const hunter = world.players.find((p) => p.team === 1 && p.role === 'DF');
    hunter.x = 640;
    hunter.y = 300;
    return world;
  }
  if (name === 'goal') {
    // The moment: ball crossing the line, crowd on its feet, 2-1.
    startMatch(world);
    world.score = [2, 1];
    world.timeLeft = 61;
    world.state = 'goal';
    world.goalTimer = 1.8;
    world.scorer = 0;
    world.crowd = 1;
    world.message = 'GOOOL! ELANG SENJA 2-1';
    world.ball.owner = null;
    world.ball.x = PITCH.width - 6;
    world.ball.y = PITCH.height / 2;
    world.ball.vx = 220;
    world.ball.vy = 0;
    world.ball.z = 14;
    return world;
  }
  if (name === 'end') {
    // Full time: 2-1, the whistle blown, the winner's name up in lights.
    startMatch(world);
    world.score = [2, 1];
    world.timeLeft = 0;
    world.state = 'fulltime';
    world.message = 'FULL TIME — ELANG SENJA WIN 2-1';
    world.crowd = 0.6;
    kickoff(world, 0);
    world.state = 'fulltime';
    world.timeLeft = 0;
    return world;
  }
  throw new Error(`unknown shot: ${name}`);
}
