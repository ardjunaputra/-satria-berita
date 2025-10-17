export class KeyInput {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.gamepadIndex = null;
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.down.add(e.code);
      this.pressed.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.down.delete(e.code);
    });
    window.addEventListener('gamepadconnected', (e) => { this.gamepadIndex = e.gamepad.index; });
    window.addEventListener('gamepaddisconnected', () => { this.gamepadIndex = null; });
  }
  key(code) { return this.down.has(code); }
  keyPressed(code) { const had = this.pressed.has(code); this.pressed.delete(code); return had; }

  // returns [-1..1] for axes: pitch (up is +1), yaw (-1 left, +1 right), roll (-1 left, +1 right), throttleDelta (-1..1)
  gamepadAxes() {
    if (this.gamepadIndex == null) return null;
    const gp = navigator.getGamepads()[this.gamepadIndex];
    if (!gp) return null;
    const lx = gp.axes[0] || 0; // yaw
    const ly = gp.axes[1] || 0; // pitch
    const rx = gp.axes[2] || 0; // roll
    let throttleDelta = 0;
    if (gp.buttons[6]) throttleDelta -= gp.buttons[6].value || 0; // LT
    if (gp.buttons[7]) throttleDelta += gp.buttons[7].value || 0; // RT
    return { pitch: -ly, yaw: lx, roll: rx, throttleDelta };
  }
}
