// The Clockwork Lighthouse — bootstrap and the frame loop.
// The page is a canvas scaled to fit the window; the game underneath is
// always 1280x720. `?shot=start|play|lamp|end&seed=N` freezes the game in
// one of the screenshot scenes instead of starting the loop, so a screenshot
// is the same frame every time. `?seed=` re-seeds the island's scenery.
//
// For automated play-throughs the page also exposes window.__game: the live
// state object and the same functions the input layer calls, so a test can
// drive the real rules instead of guessing at pixels.

import { VIEW_H, VIEW_W } from './config.js';
import { clickHotspot, clickInventory, closeOverlay, createGame, restartGame, setTrunkDigit, startGame, tick, tryTrunkCode, useItemOn } from './state.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '1') || 1;
const shot = params.get('shot');

let game = createGame(seed);
const audio = createAudio();
const input = attachInput(canvas, game, audio);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function announce() {
  if (!status) return;
  const g = input.game;
  if (g.screen === 'won') status.textContent = 'The light is lit. The ship is safe. You win.';
  else if (g.screen === 'lost') status.textContent = 'The storm won. The ship struck the rocks. Try again.';
  else if (g.screen === 'title') status.textContent = 'The Clockwork Lighthouse. A point and click adventure. Press Begin to play.';
  else if (g.dialogue) status.textContent = g.dialogue.text;
}

if (shot) {
  // A screenshot scene: stage it, paint it once, and hold still.
  stageShot(shot, game);
  input.game = game;
  render(ctx, game);
  announce();
  document.title = `The Clockwork Lighthouse — ${shot}`;
} else {
  let last = performance.now();
  let lastScreen = game.screen;
  let lastDialogue = null;
  function frame(now) {
    const dt = Math.min(now - last, 100);
    last = now;
    const g = input.game;
    tick(g, dt);
    if (g.screen !== lastScreen || g.dialogue !== lastDialogue) {
      lastScreen = g.screen;
      lastDialogue = g.dialogue;
      announce();
      if (g.screen === 'play') audio.startWind();
    }
    render(ctx, g);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Test hooks: the real state and the real actions, nothing simulated.
window.__game = {
  get state() { return input.game; },
  restart() { input.game = restartGame(input.game); return input.game; },
  stage(name) { const g = createGame(seed); stageShot(name, g); input.game = g; render(ctx, g); return g; },
  start() { startGame(input.game); return input.game; },
  click(id) { clickHotspot(input.game, id); render(ctx, input.game); return input.game; },
  use(item, id) { useItemOn(input.game, item, id); render(ctx, input.game); return input.game; },
  pick(item) { clickInventory(input.game, item); render(ctx, input.game); return input.game; },
  trunkDigit(i, v) { setTrunkDigit(input.game, i, v); render(ctx, input.game); return input.game; },
  trunkTry() { return tryTrunkCode(input.game); },
  close() { closeOverlay(input.game); render(ctx, input.game); return input.game; },
  setTimer(s) { input.game.timer = s; return input.game; },
};
