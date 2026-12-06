// The Last Light — bootstrap: canvas, input, game loop, screenshot shots.
//
// The game is plain ES modules with no build step and no network requests:
// index.html loads this file, which owns the canvas and the frame loop.

import { createState, handleClick, handleMove, update } from './game.js';
import { render } from './render.js';
import { createSfx } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Letterbox the 1280x720 stage into any desktop window, keeping 16:9, so
// the whole scene — dialogue bar and inventory strip included — is always
// on screen. Click mapping reads the canvas box, so it stays exact.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);
const sfx = createSfx();
const state = createState();

const params = new URLSearchParams(window.location.search);
if (params.has('shot')) {
  applyShot(state, sfx, params);
  // Freeze the clock a little after load so headless screenshots catch a
  // settled frame (the loop still runs; the scene is fully painted).
  state.t = 2.5;
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  return { x, y };
}

canvas.addEventListener('mousemove', (event) => {
  const { x, y } = toGameCoords(event);
  handleMove(state, x, y);
});

canvas.addEventListener('click', (event) => {
  const { x, y } = toGameCoords(event);
  handleClick(state, sfx, x, y);
});

canvas.addEventListener('contextmenu', (event) => event.preventDefault());

document.addEventListener('keydown', (event) => {
  if (event.key === 'm' || event.key === 'M') {
    state.muted = !state.muted;
    sfx.muted = state.muted;
  }
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(state, dt);
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for play-testing and screenshots: the live state, not a copy.
window.__game = { state, sfx };
