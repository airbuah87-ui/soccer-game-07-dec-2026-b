// Liga Senja — Kampung Cup: pitch <-> screen mapping. One job: the camera.
// Canvas is 1280x720. The scoreboard lives in the top bar; the pitch fills the
// rest with the crowd strips above and below it.
import { PITCH } from './config.js';

export const VIEW = {
  width: 1280,
  height: 720,
  barHeight: 64,
  scale: Math.min(1200 / PITCH.width, 600 / PITCH.height),
};
VIEW.pitchW = PITCH.width * VIEW.scale;
VIEW.pitchH = PITCH.height * VIEW.scale;
VIEW.ox = (VIEW.width - VIEW.pitchW) / 2;
VIEW.oy = VIEW.barHeight + 12;

export function toScreen(x, y) {
  return [VIEW.ox + x * VIEW.scale, VIEW.oy + y * VIEW.scale];
}

export function toWorld(sx, sy) {
  return [(sx - VIEW.ox) / VIEW.scale, (sy - VIEW.oy) / VIEW.scale];
}
