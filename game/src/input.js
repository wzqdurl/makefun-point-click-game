// The Clockwork Lighthouse — mouse and keyboard.
// The canvas is scaled to fit the window, so every pointer event is mapped
// back into the 1280x720 view before anything is hit-tested. Clicks are
// resolved top-down: overlay buttons, then the screen button, then the
// dialogue box, then the top bar, then the inventory, then the scene.
// Hover only ever highlights; it never acts.

import { INV_H, INV_Y, VIEW_H, VIEW_W } from './config.js';
import { closeOverlay, clickHotspot, clickInventory, nextDiaryPage, prevDiaryPage, restartGame, setTrunkDigit, startGame, tryTrunkCode } from './state.js';
import { layout } from './render.js';

function toView(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / VIEW_W, rect.height / VIEW_H);
  const ox = (rect.width - VIEW_W * scale) / 2;
  const oy = (rect.height - VIEW_H * scale) / 2;
  return {
    x: (clientX - rect.left - ox) / scale,
    y: (clientY - rect.top - oy) / scale,
  };
}

function inside(p, r) {
  return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
}

export function attachInput(canvas, game, audio) {
  const state = { game };

  function onMove(event) {
    const p = toView(canvas, event.clientX, event.clientY);
    state.game.hoverX = p.x;
    state.game.hoverY = p.y;
    if (state.game.screen !== 'play' || state.game.overlay) {
      state.game.hover = null;
      return;
    }
    const lay = layout(state.game);
    const spot = lay.hotspots.find((h) => inside(p, h));
    state.game.hover = spot ? spot.id : null;
  }

  function onClick(event) {
    const g = state.game;
    const p = toView(canvas, event.clientX, event.clientY);
    const lay = layout(g);

    // Overlay buttons first — they sit above everything.
    if (g.overlay) {
      for (const b of lay.overlayButtons) {
        if (inside(p, b)) {
          audio.blip();
          if (b.id === 'overlay_close') closeOverlay(g);
          else if (b.id === 'diary_prev') prevDiaryPage(g);
          else if (b.id === 'diary_next') nextDiaryPage(g);
          else if (b.id === 'trunk_open') {
            if (tryTrunkCode(g)) audio.success(); else audio.error();
          } else if (b.id.startsWith('digit_up_')) setTrunkDigit(g, Number(b.id.slice(9)), (g.overlay.digits[Number(b.id.slice(9))] + 1));
          else if (b.id.startsWith('digit_down_')) setTrunkDigit(g, Number(b.id.slice(11)), (g.overlay.digits[Number(b.id.slice(11))] - 1));
          return;
        }
      }
      return; // clicks outside the panel do nothing while an overlay is open
    }

    // Title / win / lose screens: one big button.
    if (lay.screenButton && inside(p, lay.screenButton)) {
      audio.success();
      if (g.screen === 'title') startGame(g);
      else state.game = restartGame(g);
      return;
    }
    if (g.screen !== 'play') return;

    // The dialogue box dismisses itself.
    if (lay.dialogue && inside(p, lay.dialogue)) {
      g.dialogue = null;
      return;
    }

    // Top bar.
    for (const b of lay.topButtons) {
      if (inside(p, b)) {
        audio.blip();
        if (b.id === 'look') {
          g.examine = !g.examine;
          g.selected = null;
        } else if (b.id === 'help') g.overlay = { type: 'help' };
        else if (b.id === 'sound') { g.muted = !g.muted; audio.setMuted(g.muted); }
        else if (b.id === 'restart') state.game = restartGame(g);
        return;
      }
    }

    // Inventory.
    if (p.y >= INV_Y && p.y < INV_Y + INV_H) {
      const slot = lay.invSlots.find((s) => inside(p, s));
      if (slot) {
        audio.blip();
        clickInventory(g, slot.id);
      } else if (g.selected) {
        g.selected = null;
      }
      return;
    }

    // The scene itself, topmost hotspot wins.
    const spot = [...lay.hotspots].reverse().find((h) => inside(p, h));
    if (spot) {
      audio.blip();
      const before = g.screen;
      clickHotspot(g, spot.id);
      if (g.screen === 'won' && before !== 'won') audio.win();
      else if (g.screen === 'lost' && before !== 'lost') audio.error();
    } else if (g.selected) {
      g.selected = null;
    }
  }

  function onKey(event) {
    const g = state.game;
    if (event.key === 'Escape') {
      if (g.overlay) closeOverlay(g);
      else if (g.dialogue) g.dialogue = null;
      else if (g.selected) g.selected = null;
      else if (g.examine) g.examine = false;
    } else if (event.key === 'm' || event.key === 'M') {
      g.muted = !g.muted;
      audio.setMuted(g.muted);
    } else if (event.key === 'l' || event.key === 'L') {
      if (g.screen === 'play') { g.examine = !g.examine; g.selected = null; }
    } else if (event.key === 'Enter') {
      if (g.screen === 'title') startGame(g);
      else if (g.screen === 'won' || g.screen === 'lost') state.game = restartGame(g);
    }
  }

  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);

  return {
    get game() { return state.game; },
    set game(g) { state.game = g; },
  };
}
