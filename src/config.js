// Liga Senja — Kampung Cup: tuning constants. One job: the numbers.
export const PITCH = {
  width: 1050,
  height: 660,
  goalWidth: 170,
  goalDepth: 46,
};

export const MATCH_SECONDS = 180; // 3:00 on the clock
export const GOAL_CELEBRATION_SECONDS = 2.5;

export const PLAYER_RADIUS = 14;
export const BALL_RADIUS = 9;

export const WALK_SPEED = 195; // px per second
export const SPRINT_SPEED = 295;
export const DRIBBLE_FACTOR = 0.85; // ball carrier is slower than a free runner
export const PRESS_FACTOR = 1.25; // a pressing defender runs harder

export const STAMINA_MAX = 100;
export const STAMINA_DRAIN = 26; // per second of sprinting
export const STAMINA_REGEN = 14; // per second of rest

export const PASS_SPEED = 540;
export const SHOT_SPEED = 820;
export const SHOT_RISE = 260; // vertical pop: the shot rises
export const BALL_FRICTION = 1.15; // exponential damping per second
export const BALL_GRAVITY = 900; // for the ball's rise (z axis)
export const STEAL_SECONDS = 0.7; // a defender glued to the carrier wins it

export const ROLES = ['GK', 'DF', 'DF', 'MF', 'FW'];

// Home spots for the team attacking to the right (+x). y is relative to centre.
// The other team mirrors x.
export const HOME_SPOTS = [
  { x: 55, y: 0 },
  { x: 290, y: -150 },
  { x: 290, y: 150 },
  { x: 540, y: 0 },
  { x: 780, y: 0 },
];

export const TEAMS = [
  { id: 0, name: 'Elang Senja', short: 'SEN', color: '#f59e0b', dark: '#92400e', attackDir: 1 },
  { id: 1, name: 'Badak Biru', short: 'BIR', color: '#2563eb', dark: '#1e3a8a', attackDir: -1 },
];
