// Keyboard and mouse state. Movement keys are held state; action keys are
// queued as one-shot presses the main loop drains each frame.

export const keys = new Set();
export const pressed = new Set();
export const mouse = { x: 640, y: 360, down: false, clicked: false };

const GAME_KEYS = new Set([
  "arrowup", "arrowdown", "arrowleft", "arrowright", " ",
  "w", "a", "s", "d", "e", "f", "m", "h", "p", "q", "i", "shift", "enter", "escape",
]);

export function attachInput(canvas, onFirstGesture) {
  window.addEventListener("keydown", (ev) => {
    const k = ev.key.toLowerCase();
    if (GAME_KEYS.has(k)) ev.preventDefault();
    if (!ev.repeat) pressed.add(k);
    keys.add(k);
    onFirstGesture();
  });
  window.addEventListener("keyup", (ev) => {
    keys.delete(ev.key.toLowerCase());
  });
  window.addEventListener("blur", () => {
    keys.clear();
    mouse.down = false;
  });

  function toCanvas(ev) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((ev.clientY - rect.top) / rect.height) * canvas.height;
  }
  canvas.addEventListener("mousemove", toCanvas);
  canvas.addEventListener("mousedown", (ev) => {
    toCanvas(ev);
    mouse.down = true;
    mouse.clicked = true;
    onFirstGesture();
  });
  window.addEventListener("mouseup", () => {
    mouse.down = false;
  });
  canvas.addEventListener("contextmenu", (ev) => ev.preventDefault());
}

export function moveAxis() {
  let x = 0;
  let y = 0;
  if (keys.has("a") || keys.has("arrowleft")) x -= 1;
  if (keys.has("d") || keys.has("arrowright")) x += 1;
  if (keys.has("w") || keys.has("arrowup")) y -= 1;
  if (keys.has("s") || keys.has("arrowdown")) y += 1;
  if (x !== 0 && y !== 0) {
    const inv = 1 / Math.SQRT2;
    x *= inv;
    y *= inv;
  }
  return { x, y };
}

export function wasPressed(...names) {
  for (const n of names) {
    if (pressed.has(n)) return true;
  }
  return false;
}

export function endFrameInput() {
  pressed.clear();
  mouse.clicked = false;
}
