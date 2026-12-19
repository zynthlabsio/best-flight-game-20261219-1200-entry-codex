// Keyboard + mouse input. Keys are tracked by code; `pressed` fires once
// per key-down so menus and restarts respond to a single tap.

const GAME_KEYS = [
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight',
  'KeyF', 'KeyR', 'KeyM', 'KeyP', 'Escape', 'Enter',
  'Digit1', 'Digit2', 'Digit3', 'Numpad1', 'Numpad2', 'Numpad3',
];

export class Input {
  constructor(canvas) {
    this.down = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.mouseClicked = false;
    this.canvas = canvas;
    this.onKey = (e) => {
      if (GAME_KEYS.includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
    };
    this.onKeyUp = (e) => this.down.delete(e.code);
    this.onMouseMove = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
    };
    this.onMouseDown = (e) => {
      this.onMouseMove(e);
      this.mouseDown = true;
      this.mouseClicked = true;
    };
    this.onMouseUp = () => { this.mouseDown = false; };
    this.onBlur = () => { this.down.clear(); this.mouseDown = false; };
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('blur', this.onBlur);
  }

  held(...codes) {
    return codes.some((c) => this.down.has(c));
  }

  wasPressed(...codes) {
    return codes.some((c) => this.pressed.has(c));
  }

  // Steering intent from keyboard, -1..1 (left..right), and pitch -1..1.
  steer() {
    let bank = 0;
    if (this.held('ArrowLeft', 'KeyA')) bank -= 1;
    if (this.held('ArrowRight', 'KeyD')) bank += 1;
    let pitch = 0;
    if (this.held('ArrowUp')) pitch += 1; // climb
    if (this.held('ArrowDown')) pitch -= 1; // descend
    let throttle = 0;
    if (this.held('KeyW')) throttle += 1;
    if (this.held('KeyS')) throttle -= 1;
    const brake = this.held('Space');
    // Mouse steer: hold the button and the plane banks toward the cursor.
    let mouseBank = 0;
    if (this.mouseDown) {
      mouseBank = (this.mouseX / this.canvas.width - 0.5) * 2;
    }
    return { bank, pitch, throttle, brake, mouseBank };
  }

  // Consume the one-frame pressed/clicked edges after the frame reads them.
  endFrame() {
    this.pressed.clear();
    this.mouseClicked = false;
  }
}
