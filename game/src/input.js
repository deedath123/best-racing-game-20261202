// Ember Circuit — keyboard and mouse input: arrows/WASD to drive, click or
// Enter to start, R to restart, M to mute. One job: turn raw events into a
// plain input state the game loop reads.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.clicked = null;      // { x, y } in canvas pixels, consumed by the loop
    this.pressedKeys = new Set(); // edge-triggered keys, consumed by the loop
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.pressedKeys.add(e.key.toLowerCase());
      this.keys.add(e.key.toLowerCase());
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      this.clicked = {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      };
    });
  }

  down(key) {
    return this.keys.has(key);
  }

  // True once for a key pressed since the last call, then cleared.
  pressed(key) {
    const hit = this.pressedKeys.has(key);
    if (hit) this.pressedKeys.delete(key);
    return hit;
  }

  takeClick() {
    const c = this.clicked;
    this.clicked = null;
    return c;
  }

  // Driving input for the player car, from arrows or WASD.
  drive() {
    const up = this.down('arrowup') || this.down('w');
    const down = this.down('arrowdown') || this.down('s');
    const left = this.down('arrowleft') || this.down('a');
    const right = this.down('arrowright') || this.down('d');
    return {
      throttle: up ? 1 : 0,
      brake: down ? 1 : 0,
      steer: (left ? -1 : 0) + (right ? 1 : 0),
      handbrake: this.down(' ') || this.down('shift'),
    };
  }
}
