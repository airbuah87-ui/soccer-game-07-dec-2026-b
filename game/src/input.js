// Liga Senja — Kampung Cup: keyboard + mouse. One job: read the player's hands.
// WASD/arrows move, X pass, Space shoot, Shift sprint, mouse click passes
// toward the click, R restarts, Enter starts the match.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, inside: false };
    this.passQueued = false;
    this.shootQueued = false;
    this.restartQueued = false;
    this.startQueued = false;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'KeyX') this.passQueued = true;
      if (e.code === 'Space') this.shootQueued = true;
      if (e.code === 'KeyR') this.restartQueued = true;
      if (e.code === 'Enter') this.startQueued = true;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
      this.mouse.inside = true;
    });
    canvas.addEventListener('mouseleave', () => {
      this.mouse.inside = false;
    });
    canvas.addEventListener('mousedown', (e) => {
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
      this.mouse.inside = true;
      this.passQueued = true;
    });
  }

  // Fresh input for one frame; pass/shoot/restart/start are edges, consumed here.
  poll() {
    const k = this.keys;
    let mx = 0;
    let my = 0;
    if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;
    if (k.has('KeyW') || k.has('ArrowUp')) my -= 1;
    if (k.has('KeyS') || k.has('ArrowDown')) my += 1;
    const out = {
      move: { x: mx, y: my },
      pass: this.passQueued,
      shoot: this.shootQueued,
      sprint: k.has('ShiftLeft') || k.has('ShiftRight'),
      restart: this.restartQueued,
      start: this.startQueued || this.shootQueued,
      mouse: { ...this.mouse },
    };
    this.passQueued = false;
    this.shootQueued = false;
    this.restartQueued = false;
    this.startQueued = false;
    return out;
  }
}
