// input.js — keyboard + mouse state. One job: know what the pilot is doing.
// Arrows/WASD thrust, Space scans, E docks, P pauses, M mutes, R restarts,
// Enter starts. The mouse steers toward the pointer while held.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // keys hit since last consume (edge-triggered)
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      // All keys are stored lower-cased so 'ArrowUp' and 'arrowup' match.
      const k = e.key.toLowerCase();
      if (!e.repeat) this.pressed.add(k);
      this.keys.add(k);
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      this.keys.delete(k);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
    });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = e.clientX - r.left;
      this.mouseY = e.clientY - r.top;
    });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = e.clientX - r.left;
      this.mouseY = e.clientY - r.top;
      this.mouseDown = true;
    });
    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
    });
  }

  down(...names) {
    return names.some((n) => this.keys.has(n));
  }

  // Edge-triggered: true once per physical press.
  wasPressed(name) {
    if (this.pressed.has(name)) {
      this.pressed.delete(name);
      return true;
    }
    return false;
  }

  endFrame() {
    this.pressed.clear();
  }

  // Thrust direction from the keyboard, as a unit vector (or null).
  keyThrust() {
    let x = 0;
    let y = 0;
    if (this.down('arrowleft', 'a')) x -= 1;
    if (this.down('arrowright', 'd')) x += 1;
    if (this.down('arrowup', 'w')) y -= 1;
    if (this.down('arrowdown', 's')) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }
}
