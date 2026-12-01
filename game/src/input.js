// input.js — keyboard + mouse state. The dart chases the cursor with a little
// lag; arrow keys steer directly. SPACE is still air, P pauses, R restarts,
// M mutes, Enter / click starts from the title screen.
export class Input {
  constructor() {
    this.keys = new Set();
    this.mouse = { x: 300, y: 360, inside: false, down: false };
    this.pressed = new Set(); // edge-triggered keys, consumed each frame
    this._onKeyDown = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(k);
      this.keys.add(k);
    };
    this._onKeyUp = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      this.keys.delete(k);
    };
    this._onMouse = (e) => {
      const r = e.target.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (1280 / r.width);
      this.mouse.y = (e.clientY - r.top) * (720 / r.height);
      this.mouse.inside = true;
    };
    // Touch steering: one finger drags the dart like a mouse.
    this._onTouch = (e) => {
      const t = e.touches[0];
      if (!t) return;
      const r = e.target.getBoundingClientRect();
      this.mouse.x = (t.clientX - r.left) * (1280 / r.width);
      this.mouse.y = (t.clientY - r.top) * (720 / r.height);
      this.mouse.inside = true;
      e.preventDefault();
    };
    this._onDown = () => { this.mouse.down = true; };
    this._onUp = () => { this.mouse.down = false; };
  }

  attach(canvas) {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouse);
    canvas.addEventListener('mousedown', this._onDown);
    canvas.addEventListener('touchmove', this._onTouch, { passive: false });
    canvas.addEventListener('touchstart', this._onTouch, { passive: false });
    window.addEventListener('mouseup', this._onUp);
    canvas.addEventListener('mouseleave', () => { this.mouse.inside = false; });
  }

  down(name) { return this.keys.has(name); }
  get slow() { return this.down(' ') || this.down('Spacebar'); }
  get up() { return this.down('ArrowUp') || this.down('w'); }
  get downKey() { return this.down('ArrowDown') || this.down('s'); }
  get left() { return this.down('ArrowLeft') || this.down('a'); }
  get right() { return this.down('ArrowRight') || this.down('d'); }

  // True once for the frame the key went down; call after reading.
  wasPressed(name) { return this.pressed.has(name); }
  endFrame() { this.pressed.clear(); }
}
