// The Clockwork Lighthouse — the painter.
// Everything the player sees is drawn here, in code, on one canvas: the
// island, the cottage, the clockwork, the lamp room, the inventory bar, the
// dialogue box and the screens. No images, no fonts from anywhere else —
// just the canvas and the palette from config.js.
//
// `layout(game)` returns every clickable rect the input layer needs, in the
// same coordinates the painter uses, so a click never lands somewhere the
// eye did not see a button.

import { INV_GAP, INV_H, INV_SLOT, INV_X0, INV_Y, PALETTE, RAIN_START_SECONDS, STORM_WARNING_SECONDS, TOP_H, VIEW_H, VIEW_W } from './config.js';
import { ITEMS, SCENES } from './data.js';
import { diaryPage, puzzlesSolved, score } from './state.js';
import { mulberry32 } from './random.js';

// ---- small drawing helpers ----

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', bold = false, font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function wrapText(ctx, s, x, y, maxW, lineH, size, color, font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const words = s.split(' ');
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = w;
      cy += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, cy);
  return cy;
}

function button(ctx, r, label, active = false, solid = false) {
  ctx.fillStyle = solid ? '#f2e7c9' : active ? PALETTE.accent : 'rgba(242, 231, 201, 0.14)';
  rr(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  ctx.strokeStyle = solid ? '#8a7a5c' : active ? '#3a2c10' : PALETTE.uiLine;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, 15, solid || active ? '#1d1a16' : '#f2e7c9', 'center', true, 'Verdana, sans-serif');
}

// ---- layout: every clickable rect, in view space ----

export function layout(game) {
  const topButtons = [
    { id: 'look', x: 896, y: 6, w: 92, h: 34, label: game.examine ? 'LOOK ✓' : 'LOOK' },
    { id: 'help', x: 996, y: 6, w: 56, h: 34, label: 'HELP' },
    { id: 'sound', x: 1060, y: 6, w: 92, h: 34, label: game.muted ? 'MUTED' : 'SOUND' },
    { id: 'restart', x: 1160, y: 6, w: 104, h: 34, label: 'RESTART' },
  ];
  const invSlots = game.inv.map((id, i) => ({
    id, kind: 'inv', x: INV_X0 + i * (INV_SLOT + INV_GAP), y: INV_Y, w: INV_SLOT, h: INV_H,
  }));
  const out = { topButtons, invSlots, overlayButtons: [], hotspots: [], screenButton: null, dialogue: null };

  if (game.screen === 'play') {
    out.hotspots = SCENES[game.scene].hotspots
      .filter((h) => hotspotVisible(game, h))
      .map((h) => ({ id: h.id, kind: 'hotspot', x: h.x, y: h.y, w: h.w, h: h.h }));
    if (game.dialogue) out.dialogue = { x: 150, y: 54, w: 980, h: 86 };
  }
  if (game.overlay?.type === 'diary') {
    out.overlayButtons = [
      { id: 'diary_prev', x: 330, y: 520, w: 120, h: 40, label: '← Earlier' },
      { id: 'diary_next', x: 830, y: 520, w: 120, h: 40, label: 'Later →' },
      { id: 'overlay_close', x: 580, y: 520, w: 120, h: 40, label: 'Close' },
    ];
  } else if (game.overlay?.type === 'trunk') {
    const btns = [{ id: 'overlay_close', x: 580, y: 520, w: 120, h: 40, label: 'Close' }];
    for (let i = 0; i < 3; i += 1) {
      const cx = 520 + i * 110;
      btns.push({ id: `digit_up_${i}`, x: cx, y: 330, w: 70, h: 36, label: '▲' });
      btns.push({ id: `digit_down_${i}`, x: cx, y: 430, w: 70, h: 36, label: '▼' });
    }
    btns.push({ id: 'trunk_open', x: 540, y: 480, w: 200, h: 40, label: 'Try the code' });
    out.overlayButtons = btns;
  } else if (game.overlay) {
    out.overlayButtons = [{ id: 'overlay_close', x: 580, y: 520, w: 120, h: 40, label: 'Close' }];
  }
  if (game.screen === 'title') out.screenButton = { id: 'begin', x: 540, y: 540, w: 200, h: 52, label: 'Begin the night' };
  if (game.screen === 'won') out.screenButton = { id: 'again', x: 540, y: 656, w: 200, h: 52, label: 'Play again' };
  if (game.screen === 'lost') out.screenButton = { id: 'again', x: 540, y: 560, w: 200, h: 52, label: 'Try again' };
  return out;
}

function hotspotVisible(game, h) {
  const f = game.flags;
  if (h.id === 'stone' && f.stoneMoved) return false;
  if (h.id === 'rope' && f.ropeTaken) return false;
  if (h.id === 'oilcan' && (game.inv.includes('oil_can_empty') || game.inv.includes('oil_can_full') || f.oilFilled)) return false;
  if (h.id === 'hook' && (game.inv.includes('iron_hook') || game.inv.includes('hooked_rope'))) return false;
  if (h.id === 'rag' && game.inv.includes('rag')) return false;
  if (h.id === 'candle' && (f.candleShelfTaken || game.inv.includes('candle') || game.inv.includes('lit_candle'))) return false;
  return true;
}

// ---- item icons (drawn, 64x64 box centred at cx, cy) ----

function drawGear(ctx, cx, cy, r, color, rot) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.rect(Math.cos(a) * r - 3, Math.sin(a) * r - 3, 6, 6);
  }
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c2f38';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawItemIcon(ctx, id, cx, cy, s = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#2c2f38';
  switch (id) {
    case 'brass_key':
    case 'lamp_key': {
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath(); ctx.arc(-12, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillRect(-4, -3, 26, 6);
      ctx.fillRect(14, 3, 5, 9); ctx.fillRect(22, 3, 5, 9);
      break;
    }
    case 'rope': {
      ctx.strokeStyle = '#c9b183'; ctx.lineWidth = 5;
      for (const r of [16, 11, 6]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
      break;
    }
    case 'iron_hook': {
      ctx.strokeStyle = '#6a7078'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 6); ctx.arc(0, 10, 10, Math.PI * 1.5, Math.PI * 0.5, false); ctx.stroke();
      break;
    }
    case 'hooked_rope': {
      ctx.strokeStyle = '#c9b183'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, -6, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#6a7078'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, 16); ctx.arc(0, 18, 7, Math.PI * 1.5, Math.PI * 0.5, false); ctx.stroke();
      break;
    }
    case 'spyglass': {
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(-22, -7, 34, 14); ctx.fill();
      ctx.fillStyle = PALETTE.brassDark; ctx.fillRect(12, -5, 14, 10);
      ctx.fillStyle = PALETTE.glass; ctx.fillRect(26, -5, 4, 10);
      ctx.strokeRect(-22, -7, 34, 14);
      break;
    }
    case 'diary': {
      ctx.fillStyle = '#7a4a2b'; ctx.fillRect(-16, -20, 32, 40); ctx.strokeRect(-16, -20, 32, 40);
      ctx.fillStyle = PALETTE.parchment; ctx.fillRect(-12, -16, 24, 32);
      ctx.strokeStyle = '#8a7a5c'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i += 1) { ctx.beginPath(); ctx.moveTo(-8, -10 + i * 7); ctx.lineTo(8, -10 + i * 7); ctx.stroke(); }
      break;
    }
    case 'candle': {
      ctx.fillStyle = '#f2e7c9'; ctx.fillRect(-6, -4, 12, 24); ctx.strokeRect(-6, -4, 12, 24);
      ctx.strokeStyle = '#2c2f38'; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, -10); ctx.stroke();
      break;
    }
    case 'lit_candle': {
      ctx.fillStyle = '#f2e7c9'; ctx.fillRect(-6, -4, 12, 24); ctx.strokeRect(-6, -4, 12, 24);
      ctx.fillStyle = '#ffcf5c';
      ctx.beginPath(); ctx.ellipse(0, -16, 6, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath(); ctx.ellipse(0, -14, 3, 6, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'matches': {
      ctx.fillStyle = '#a33b32'; ctx.fillRect(-16, -12, 32, 24); ctx.strokeRect(-16, -12, 32, 24);
      ctx.strokeStyle = '#f2e7c9'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.moveTo(-10 + i * 10, -6); ctx.lineTo(-10 + i * 10, 8); ctx.stroke(); }
      break;
    }
    case 'rag': {
      ctx.fillStyle = '#e8e0cc';
      ctx.beginPath(); ctx.moveTo(-18, -10); ctx.lineTo(16, -14); ctx.lineTo(20, 12); ctx.lineTo(-14, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#8a7a5c'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, -2); ctx.stroke();
      break;
    }
    case 'gear': drawGear(ctx, 0, 0, 16, PALETTE.brass, 0.4); break;
    case 'oil_can_empty':
    case 'oil_can_full': {
      ctx.fillStyle = id === 'oil_can_full' ? '#3a3f46' : '#8a8578';
      ctx.fillRect(-14, -8, 26, 26); ctx.strokeRect(-14, -8, 26, 26);
      ctx.beginPath(); ctx.moveTo(12, -4); ctx.lineTo(24, -14); ctx.lineTo(26, -8); ctx.lineTo(14, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2c2f38'; ctx.fillRect(-18, -12, 8, 6);
      break;
    }
    default: break;
  }
  ctx.restore();
}

// ---- scene painters ----

function paintSkySea(ctx, game, dark) {
  const g = ctx.createLinearGradient(0, 0, 0, 460);
  g.addColorStop(0, dark ? '#1a2233' : PALETTE.skyTop);
  g.addColorStop(0.55, dark ? '#3a3348' : PALETTE.skyMid);
  g.addColorStop(1, dark ? '#6b4a3a' : PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, 460);
  // Low sun, sinking.
  ctx.fillStyle = dark ? '#c98a4a' : '#ffd9a0';
  ctx.beginPath(); ctx.arc(1050, 380, dark ? 26 : 34, 0, Math.PI * 2); ctx.fill();
  // Sea.
  ctx.fillStyle = PALETTE.sea;
  ctx.fillRect(0, 460, VIEW_W, 150);
  ctx.fillStyle = PALETTE.seaDark;
  const rng = mulberry32(game.seed * 7 + 3);
  for (let i = 0; i < 26; i += 1) {
    const wx = rng() * VIEW_W;
    const wy = 470 + rng() * 130;
    const wl = 30 + rng() * 70;
    ctx.globalAlpha = 0.25 + rng() * 0.3;
    ctx.fillRect(wx, wy + Math.sin(game.clock * 0.7 + i) * 3, wl, 3);
  }
  ctx.globalAlpha = 1;
}

function paintLighthouse(ctx, x, baseY, h, lit) {
  // Tower body with red bands.
  ctx.fillStyle = PALETTE.tower;
  ctx.fillRect(x - 42, baseY - h, 84, h);
  ctx.fillStyle = PALETTE.towerStripe;
  ctx.fillRect(x - 42, baseY - h * 0.62, 84, h * 0.14);
  ctx.fillRect(x - 42, baseY - h * 0.3, 84, h * 0.14);
  ctx.fillStyle = PALETTE.towerTop;
  ctx.fillRect(x - 52, baseY - h - 26, 104, 26);
  // Lamp glass.
  ctx.fillStyle = lit ? PALETTE.lampGlow : '#4a4a52';
  ctx.fillRect(x - 34, baseY - h - 58, 68, 32);
  ctx.strokeStyle = '#1d1a16'; ctx.lineWidth = 3;
  ctx.strokeRect(x - 34, baseY - h - 58, 68, 32);
  ctx.fillStyle = PALETTE.towerTop;
  ctx.beginPath(); ctx.moveTo(x - 40, baseY - h - 58); ctx.lineTo(x, baseY - h - 84); ctx.lineTo(x + 40, baseY - h - 58); ctx.closePath(); ctx.fill();
  if (lit) {
    const glow = ctx.createRadialGradient(x, baseY - h - 42, 10, x, baseY - h - 42, 260);
    glow.addColorStop(0, 'rgba(255, 217, 122, 0.55)');
    glow.addColorStop(1, 'rgba(255, 217, 122, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 260, baseY - h - 300, 520, 520);
  }
}

function paintShore(ctx, game) {
  const dark = game.timer <= RAIN_START_SECONDS;
  paintSkySea(ctx, game, dark);
  // Distant ship, small and dark.
  const shipX = 180 + (1 - game.timer / 720) * 500;
  ctx.fillStyle = '#1d1a16';
  ctx.fillRect(shipX, 440, 90, 12);
  ctx.fillRect(shipX + 30, 420, 6, 22);
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(shipX + 18, 444, 4, 4);
  ctx.fillRect(shipX + 60, 444, 4, 4);
  // Sand and rocks.
  ctx.fillStyle = PALETTE.sand;
  ctx.fillRect(0, 560, VIEW_W, 160);
  ctx.fillStyle = PALETTE.sandDark;
  ctx.fillRect(0, 560, VIEW_W, 8);
  // The cliff outcrop, rising from the sea, with the gull's nest on its ledge.
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.moveTo(856, 460);
  ctx.lineTo(870, 220);
  ctx.quadraticCurveTo(900, 148, 960, 148);
  ctx.quadraticCurveTo(1032, 148, 1054, 220);
  ctx.lineTo(1078, 460);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.rockDark;
  ctx.fillRect(908, 188, 100, 12);
  // Cottage (left) and lighthouse (right).
  ctx.fillStyle = PALETTE.plaster;
  ctx.fillRect(30, 330, 150, 230);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.beginPath(); ctx.moveTo(16, 330); ctx.lineTo(105, 260); ctx.lineTo(194, 330); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(66, 420, 78, 140);
  paintLighthouse(ctx, 1190, 560, 300, false);
  // Lighthouse door, open to the ground floor.
  ctx.fillStyle = '#241a12';
  ctx.beginPath(); ctx.moveTo(1150, 560); ctx.lineTo(1150, 470); ctx.quadraticCurveTo(1180, 440, 1210, 470); ctx.lineTo(1210, 560); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; ctx.stroke();
  // Rowboat.
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath();
  ctx.moveTo(96, 566);
  ctx.quadraticCurveTo(180, 602, 264, 566);
  ctx.lineTo(248, 566);
  ctx.quadraticCurveTo(180, 590, 112, 566);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a5a35';
  ctx.fillRect(150, 564, 60, 6);
  ctx.strokeStyle = '#4e3320'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(232, 560); ctx.lineTo(282, 538); ctx.stroke();
  // Loose stone, rope, oil can, spyglass post, cat, nest.
  const f = game.flags;
  if (!f.stoneMoved) {
    ctx.fillStyle = '#8a8578';
    ctx.beginPath(); ctx.ellipse(344, 578, 48, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5c564e'; ctx.stroke();
  } else {
    ctx.fillStyle = '#3a2f24';
    ctx.beginPath(); ctx.ellipse(344, 580, 40, 11, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (!f.ropeTaken) {
    ctx.strokeStyle = '#c9b183'; ctx.lineWidth = 5;
    for (const r of [13, 9, 5]) { ctx.beginPath(); ctx.arc(300, 600, r, 0, Math.PI * 2); ctx.stroke(); }
  }
  if (!game.inv.includes('oil_can_empty') && !game.inv.includes('oil_can_full') && !f.oilFilled) {
    drawItemIcon(ctx, 'oil_can_empty', 406, 596, 0.8);
  }
  if (!f.spyglassTaken) {
    ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(622, 460, 8, 60);
    drawItemIcon(ctx, 'spyglass', 626, 440, 0.9);
  }
  // Miso the cat, sitting.
  const bob = Math.sin(game.clock * 1.4) * 2;
  ctx.fillStyle = '#3a3f46';
  ctx.beginPath(); ctx.ellipse(544, 592, 34, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(566, 566 + bob, 16, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(554, 554 + bob); ctx.lineTo(558, 540 + bob); ctx.lineTo(564, 554 + bob); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(570, 554 + bob); ctx.lineTo(576, 540 + bob); ctx.lineTo(580, 554 + bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.arc(560, 564 + bob, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(572, 564 + bob, 2, 0, Math.PI * 2); ctx.fill();
  // Tail.
  ctx.strokeStyle = '#3a3f46'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(512, 592); ctx.quadraticCurveTo(494, 586, 498, 568 + bob); ctx.stroke();
  // Gull's nest on the cliff.
  ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(957, 196, 52, 14, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#8a6742';
  ctx.beginPath(); ctx.ellipse(957, 192, 46, 10, 0, 0, Math.PI * 2); ctx.fill();
  if (!f.nestDone) {
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath(); ctx.arc(950, 186, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(948, 184, 2, 0, Math.PI * 2); ctx.fill();
  }
  // A gull circling.
  const gx = 700 + Math.cos(game.clock * 0.5) * 160;
  const gy = 130 + Math.sin(game.clock * 0.9) * 18;
  ctx.strokeStyle = '#1d1a16'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(gx - 14, gy); ctx.quadraticCurveTo(gx - 4, gy - 8 - Math.sin(game.clock * 6) * 3, gx, gy); ctx.quadraticCurveTo(gx + 4, gy - 8 - Math.sin(game.clock * 6) * 3, gx + 14, gy); ctx.stroke();
}

function paintCottage(ctx, game) {
  ctx.fillStyle = PALETTE.plaster;
  ctx.fillRect(0, 0, VIEW_W, 612);
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(0, 0, VIEW_W, 26);
  ctx.fillRect(0, 586, VIEW_W, 26);
  // Floor.
  ctx.fillStyle = '#8a6742';
  ctx.fillRect(0, 520, VIEW_W, 92);
  ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 2;
  for (let x = 0; x < VIEW_W; x += 90) { ctx.beginPath(); ctx.moveTo(x, 520); ctx.lineTo(x, 612); ctx.stroke(); }
  // Window.
  ctx.fillStyle = PALETTE.glass;
  ctx.fillRect(300, 200, 140, 130);
  ctx.strokeStyle = PALETTE.woodDark; ctx.lineWidth = 6; ctx.strokeRect(300, 200, 140, 130);
  ctx.beginPath(); ctx.moveTo(370, 200); ctx.lineTo(370, 330); ctx.moveTo(300, 265); ctx.lineTo(440, 265); ctx.stroke();
  ctx.fillStyle = '#274b63';
  ctx.fillRect(310, 300, 120, 22);
  // Desk with diary.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(450, 400, 220, 16);
  ctx.fillRect(460, 416, 12, 100);
  ctx.fillRect(648, 416, 12, 100);
  drawItemIcon(ctx, 'diary', 530, 382, 1.1);
  // Trunk.
  const open = game.flags.trunkOpen;
  ctx.fillStyle = '#5c3a22';
  ctx.fillRect(660, 500, 170, 100);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(660, open ? 470 : 480, 170, 30);
  ctx.strokeStyle = '#2c2f38'; ctx.lineWidth = 3; ctx.strokeRect(660, 500, 170, 100);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(735, 505, 20, 18);
  if (open) { ctx.fillStyle = '#2c2f38'; ctx.fillRect(700, 520, 90, 60); }
  // Wall hook.
  ctx.strokeStyle = '#6a7078'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(215, 260); ctx.lineTo(215, 300); ctx.arc(215, 306, 10, Math.PI * 1.5, Math.PI * 0.5, false); ctx.stroke();
  if (!game.inv.includes('iron_hook') && !game.inv.includes('hooked_rope')) {
    ctx.strokeStyle = '#8a8578'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(215, 250); ctx.lineTo(215, 300); ctx.stroke();
  }
  // Side table with rag.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(860, 490, 130, 12);
  ctx.fillRect(870, 502, 10, 60);
  ctx.fillRect(970, 502, 10, 60);
  if (!game.inv.includes('rag')) drawItemIcon(ctx, 'rag', 925, 478, 0.9);
  // Shelf with candle.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(1020, 330, 110, 10);
  if (!game.flags.candleShelfTaken && !game.inv.includes('candle') && !game.inv.includes('lit_candle')) {
    drawItemIcon(ctx, 'candle', 1070, 312, 1);
  }
  // Door (exit).
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(36, 300, 120, 250);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(140, 430, 6, 0, Math.PI * 2); ctx.fill();
  // Hanging lamp.
  ctx.strokeStyle = '#2c2f38'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(640, 26); ctx.lineTo(640, 70); ctx.stroke();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.arc(640, 84, 12, 0, Math.PI * 2); ctx.fill();
}

function paintGround(ctx, game) {
  ctx.fillStyle = '#4a4640';
  ctx.fillRect(0, 0, VIEW_W, 612);
  ctx.fillStyle = '#3a3630';
  ctx.fillRect(0, 0, VIEW_W, 30);
  ctx.fillStyle = '#5c564e';
  ctx.fillRect(0, 520, VIEW_W, 92);
  // Stone block lines.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
  for (let y = 90; y < 520; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke(); }
  // Clockwork mechanism.
  ctx.fillStyle = PALETTE.iron;
  ctx.fillRect(560, 250, 200, 260);
  ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = 4; ctx.strokeRect(560, 250, 200, 260);
  const spin = game.flags.gearFitted ? game.clock * 0.6 : 0;
  drawGear(ctx, 620, 330, 34, PALETTE.brass, spin);
  drawGear(ctx, 700, 390, 26, PALETTE.brassDark, -spin * 1.3);
  drawGear(ctx, 620, 450, 22, PALETTE.brass, spin * 1.6);
  if (!game.flags.gearFitted) {
    ctx.strokeStyle = PALETTE.danger; ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(700, 330, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, '?', 700, 332, 28, PALETTE.danger, 'center', true);
  }
  // Oil barrel.
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath(); ctx.ellipse(255, 480, 62, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(193, 480, 124, 110);
  ctx.beginPath(); ctx.ellipse(255, 590, 62, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2c2f38'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(255, 510, 62, 14, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(255, 560, 62, 14, 0, 0, Math.PI * 2); ctx.stroke();
  // Dark stairwell.
  ctx.fillStyle = '#14100c';
  ctx.beginPath(); ctx.moveTo(1050, 560); ctx.lineTo(1050, 340); ctx.quadraticCurveTo(1120, 260, 1190, 340); ctx.lineTo(1190, 560); ctx.closePath(); ctx.fill();
  if (game.flags.stairsLit) {
    ctx.fillStyle = 'rgba(255, 207, 92, 0.25)';
    ctx.beginPath(); ctx.moveTo(1050, 560); ctx.lineTo(1050, 340); ctx.quadraticCurveTo(1120, 260, 1190, 340); ctx.lineTo(1190, 560); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a7a5c'; ctx.lineWidth = 3;
    for (let i = 0; i < 5; i += 1) {
      const sy = 540 - i * 44;
      ctx.beginPath(); ctx.moveTo(1075, sy); ctx.lineTo(1165, sy - 18); ctx.stroke();
    }
  }
  // Door (exit).
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(36, 300, 120, 250);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(140, 430, 6, 0, Math.PI * 2); ctx.fill();
  // Wall lantern.
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.arc(480, 120, 10, 0, Math.PI * 2); ctx.fill();
}

function paintLamp(ctx, game) {
  const f = game.flags;
  // Night sky through the windows.
  const g = ctx.createLinearGradient(0, 0, 0, 612);
  g.addColorStop(0, '#141a2c');
  g.addColorStop(1, '#2e3a5c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, 612);
  ctx.fillStyle = '#fff';
  const rng = mulberry32(99);
  for (let i = 0; i < 40; i += 1) {
    ctx.globalAlpha = 0.3 + rng() * 0.7;
    ctx.fillRect(rng() * VIEW_W, rng() * 300, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Windows.
  for (const wx of [120, 1000]) {
    ctx.fillStyle = '#0c1220';
    ctx.fillRect(wx, 120, 140, 200);
    ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = 5; ctx.strokeRect(wx, 120, 140, 200);
  }
  // Floor.
  ctx.fillStyle = '#3a3630';
  ctx.fillRect(0, 520, VIEW_W, 92);
  // The great lens.
  const lensX = 650;
  const lensY = 320;
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(lensX, lensY, 130, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = f.lensClean ? 'rgba(191, 227, 234, 0.75)' : 'rgba(160, 150, 130, 0.55)';
  ctx.beginPath(); ctx.arc(lensX, lensY, 122, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = f.lensClean ? 'rgba(255,255,255,0.8)' : 'rgba(120,110,95,0.8)';
  ctx.lineWidth = 2;
  for (const r of [95, 65, 35]) { ctx.beginPath(); ctx.arc(lensX, lensY, r, 0, Math.PI * 2); ctx.stroke(); }
  // Pedestal.
  ctx.fillStyle = PALETTE.iron;
  ctx.fillRect(lensX - 30, 450, 60, 70);
  // Reservoir.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(280, 540, 140, 70);
  ctx.fillStyle = f.oilFilled ? '#1c1a16' : '#2c2f38';
  ctx.fillRect(290, 520, 120, 22);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.moveTo(330, 520); ctx.lineTo(350, 492); ctx.lineTo(370, 520); ctx.closePath(); ctx.fill();
  // Wick flame.
  if (f.wickLit) {
    ctx.fillStyle = '#ffcf5c';
    ctx.beginPath(); ctx.ellipse(lensX, 452, 12, 22 + Math.sin(game.clock * 9) * 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath(); ctx.ellipse(lensX, 458, 6, 12, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = '#d9c89a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lensX, 448); ctx.lineTo(lensX, 472); ctx.stroke();
  }
  // Lever.
  ctx.fillStyle = PALETTE.iron;
  ctx.fillRect(1055, 440, 24, 80);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(1067, 450); ctx.lineTo(1090, 380); ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(1090, 380, 10, 0, Math.PI * 2); ctx.fill();
  // Light beam when everything is ready.
  if (f.gearFitted && f.oilFilled && f.lensClean && f.wickLit) {
    const beam = ctx.createLinearGradient(lensX, lensY, 1280, lensY - 60);
    beam.addColorStop(0, 'rgba(255, 217, 122, 0.5)');
    beam.addColorStop(1, 'rgba(255, 217, 122, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lensX, lensY - 60);
    ctx.lineTo(1280, lensY - 160);
    ctx.lineTo(1280, lensY + 40);
    ctx.lineTo(lensX, lensY + 60);
    ctx.closePath(); ctx.fill();
  }
  // Stairs down.
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(36, 470, 120, 140);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(140, 540, 6, 0, Math.PI * 2); ctx.fill();
}

// ---- rain, HUD, dialogue, overlays, screens ----

function paintRain(ctx, game) {
  if (game.timer > RAIN_START_SECONDS || game.screen !== 'play') return;
  const rng = mulberry32(4242);
  ctx.strokeStyle = 'rgba(180, 200, 220, 0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 70; i += 1) {
    const x = rng() * VIEW_W;
    const y = ((rng() * VIEW_H + game.clock * 420) % VIEW_H);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 16); ctx.stroke();
  }
}

function paintTopBar(ctx, game, lay) {
  ctx.fillStyle = PALETTE.uiBar;
  ctx.fillRect(0, 0, VIEW_W, TOP_H);
  ctx.fillStyle = PALETTE.uiLine;
  ctx.fillRect(0, TOP_H, VIEW_W, 2);
  text(ctx, SCENES[game.scene].name, 16, 24, 19, '#f2e7c9', 'left', true);
  // Storm clock.
  const t = Math.max(0, Math.ceil(game.timer));
  const mm = String(Math.floor(t / 60)).padStart(2, '0');
  const ss = String(t % 60).padStart(2, '0');
  const danger = game.timer <= STORM_WARNING_SECONDS;
  text(ctx, `Ship in ${mm}:${ss}`, 640, 24, 19, danger ? PALETTE.danger : '#f2e7c9', 'center', true, 'Verdana, sans-serif');
  if (danger && Math.floor(game.clock * 2) % 2 === 0) {
    text(ctx, '⚠', 540, 24, 18, PALETTE.danger, 'center');
  }
  for (const b of lay.topButtons) button(ctx, b, b.label, b.id === 'look' && game.examine);
}

function paintInventory(ctx, game, lay) {
  ctx.fillStyle = PALETTE.uiBar;
  ctx.fillRect(0, INV_Y, VIEW_W, VIEW_H - INV_Y);
  ctx.fillStyle = PALETTE.uiLine;
  ctx.fillRect(0, INV_Y, VIEW_W, 2);
  for (let i = 0; i < 10; i += 1) {
    const x = INV_X0 + i * (INV_SLOT + INV_GAP);
    ctx.fillStyle = 'rgba(242, 231, 201, 0.08)';
    rr(ctx, x, INV_Y, INV_SLOT, INV_H, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 122, 92, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  for (const slot of lay.invSlots) {
    const selected = game.selected === slot.id;
    if (selected) {
      ctx.fillStyle = 'rgba(255, 179, 71, 0.25)';
      rr(ctx, slot.x, slot.y, slot.w, slot.h, 8);
      ctx.fill();
      ctx.strokeStyle = PALETTE.accent; ctx.lineWidth = 2.5; ctx.stroke();
    }
    drawItemIcon(ctx, slot.id, slot.x + slot.w / 2, slot.y + 38, 0.85);
    text(ctx, ITEMS[slot.id].short ?? ITEMS[slot.id].name, slot.x + slot.w / 2, slot.y + 82, 11, '#f2e7c9', 'center', false, 'Verdana, sans-serif');
  }
  const hint = game.selected
    ? `${ITEMS[game.selected].name} — click another item to combine, or a place to use it`
    : game.examine
      ? 'LOOK mode — click anything to examine it'
      : 'Click a place to explore · click an item, then a place, to use it';
  text(ctx, hint, 1264, INV_Y + 48, 13, '#cbb693', 'right', false, 'Verdana, sans-serif');
}

function paintDialogue(ctx, game) {
  if (!game.dialogue) return;
  const box = { x: 150, y: 54, w: 980, h: 86 };
  ctx.fillStyle = 'rgba(20, 16, 12, 0.92)';
  rr(ctx, box.x, box.y, box.w, box.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.uiLine; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = PALETTE.accent;
  ctx.beginPath(); ctx.arc(box.x + 22, box.y + 24, 5, 0, Math.PI * 2); ctx.fill();
  wrapText(ctx, game.dialogue.text, box.x + 44, box.y + 30, box.w - 70, 24, 17, '#f2e7c9');
}

function paintHover(ctx, game, lay) {
  if (!game.hover || game.screen !== 'play' || game.overlay) return;
  const spot = lay.hotspots.find((h) => h.id === game.hover);
  if (!spot) return;
  ctx.strokeStyle = 'rgba(255, 179, 71, 0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  rr(ctx, spot.x - 4, spot.y - 4, spot.w + 8, spot.h + 8, 10);
  ctx.stroke();
  ctx.setLineDash([]);
  const def = SCENES[game.scene].hotspots.find((h) => h.id === spot.id);
  const label = game.selected ? `Use ${ITEMS[game.selected].name} on ${def.label}` : def.label;
  ctx.font = 'bold 15px Verdana, sans-serif';
  const w = ctx.measureText(label).width + 20;
  const lx = Math.min(Math.max(game.hoverX - w / 2, 8), VIEW_W - w - 8);
  const ly = Math.max(spot.y - 34, TOP_H + 8);
  ctx.fillStyle = 'rgba(20, 16, 12, 0.92)';
  rr(ctx, lx, ly, w, 26, 6);
  ctx.fill();
  text(ctx, label, lx + w / 2, ly + 14, 15, '#f2e7c9', 'center', true, 'Verdana, sans-serif');
}

function paintOverlay(ctx, game, lay) {
  const ov = game.overlay;
  if (!ov) return;
  ctx.fillStyle = 'rgba(10, 8, 6, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.parchment;
  rr(ctx, 300, 120, 680, 440, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.uiLine; ctx.lineWidth = 2; ctx.stroke();
  if (ov.type === 'diary') {
    text(ctx, 'The Keeper’s Diary', 640, 160, 24, PALETTE.ink, 'center', true);
    wrapText(ctx, diaryPage(game), 350, 220, 580, 30, 19, PALETTE.ink);
    text(ctx, `page ${ov.page + 1} of 4`, 640, 500, 14, '#6b5a3a', 'center', false, 'Verdana, sans-serif');
  } else if (ov.type === 'spyglass') {
    text(ctx, 'Through the Spyglass', 640, 160, 24, PALETTE.ink, 'center', true);
    wrapText(ctx, 'Through the spyglass: the supply ship, the Gullwing, beating toward the rocks with her lamps lit. She will reach the shallows when the storm clock runs out. The lighthouse must be burning by then.', 350, 230, 580, 30, 19, PALETTE.ink);
  } else if (ov.type === 'trunk') {
    text(ctx, 'The Sea Chest', 640, 160, 24, PALETTE.ink, 'center', true);
    wrapText(ctx, 'Three brass dials. Three little gulls are scratched into the lid — the keeper counted them at dusk.', 350, 205, 580, 28, 17, PALETTE.ink);
    for (let i = 0; i < 3; i += 1) {
      const cx = 520 + i * 110;
      ctx.fillStyle = '#fff';
      rr(ctx, cx, 366, 70, 64, 8);
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, String(ov.digits[i]), cx + 35, 400, 34, PALETTE.ink, 'center', true, 'Verdana, sans-serif');
    }
  } else if (ov.type === 'help') {
    text(ctx, 'How to play', 640, 160, 24, PALETTE.ink, 'center', true);
    const lines = [
      'Click a place to explore it. Click an item in your pack, then a place, to use it.',
      'Click one item, then another, to combine them.',
      'LOOK mode (top bar) turns clicks into examinations.',
      'The ship reaches the rocks when the storm clock hits zero. Light the lamp first:',
      'oil in the reservoir, a clean lens, a lit wick, the clockwork turning — then pull the lever.',
    ];
    let y = 220;
    for (const line of lines) { y = wrapText(ctx, line, 350, y, 580, 28, 17, PALETTE.ink) + 26; }
  }
  for (const b of lay.overlayButtons) {
    ctx.fillStyle = 'rgba(29, 26, 22, 0.85)';
    rr(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.uiLine; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 15, '#f2e7c9', 'center', true, 'Verdana, sans-serif');
  }
}

function paintTitle(ctx, game) {
  paintSkySea(ctx, game, false);
  ctx.fillStyle = PALETTE.sand;
  ctx.fillRect(0, 560, VIEW_W, 160);
  paintLighthouse(ctx, 1060, 620, 420, false);
  // Title panel.
  ctx.fillStyle = 'rgba(20, 16, 12, 0.82)';
  rr(ctx, 90, 110, 620, 380, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.uiLine; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'THE CLOCKWORK', 130, 180, 52, '#f2e7c9', 'left', true);
  text(ctx, 'LIGHTHOUSE', 130, 238, 52, PALETTE.accent, 'left', true);
  wrapText(ctx, 'Pip the tinkerer rows to Gullrock Island. The lamp is dark, the keeper is gone, and a supply ship is twelve minutes from the rocks. Find the spares, wake the clockwork, and light the lamp before the storm clock runs out.', 130, 300, 540, 32, 19, '#e8dcc0');
  text(ctx, 'A point-and-click adventure · mouse only · no saving needed', 130, 462, 15, '#cbb693', 'left', false, 'Verdana, sans-serif');
  const lay = layout(game);
  button(ctx, lay.screenButton, 'Begin the night', false, true);
}

function paintWon(ctx, game) {
  ctx.fillStyle = '#141a2c';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  paintLighthouse(ctx, 640, 560, 380, true);
  const beam = ctx.createLinearGradient(640, 180, 1280, 120);
  beam.addColorStop(0, 'rgba(255, 217, 122, 0.6)');
  beam.addColorStop(1, 'rgba(255, 217, 122, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(640, 140); ctx.lineTo(1280, 40); ctx.lineTo(1280, 260); ctx.lineTo(640, 220); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(20, 16, 12, 0.82)';
  rr(ctx, 290, 430, 700, 210, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.uiLine; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'THE LIGHT IS LIT', 640, 480, 36, PALETTE.accent, 'center', true);
  wrapText(ctx, 'The beam sweeps out to sea, and the Gullwing answers with three blasts of her horn. Gullrock is safe tonight — and Miso, for once, looks impressed.', 340, 530, 600, 28, 18, '#f2e7c9');
  const mm = String(Math.floor(game.timer / 60)).padStart(2, '0');
  const ss = String(Math.floor(game.timer % 60)).padStart(2, '0');
  text(ctx, `Time to spare: ${mm}:${ss}  ·  Puzzles solved: ${puzzlesSolved(game)}  ·  Score: ${score(game)}`, 640, 606, 16, '#cbb693', 'center', false, 'Verdana, sans-serif');
  const lay = layout(game);
  button(ctx, lay.screenButton, 'Play again', false, true);
}

function paintLost(ctx, game) {
  ctx.fillStyle = '#0c0f16';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  paintSkySea(ctx, game, true);
  ctx.fillStyle = 'rgba(10, 8, 6, 0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(20, 16, 12, 0.85)';
  rr(ctx, 290, 200, 700, 300, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.uiLine; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'THE STORM WON', 640, 260, 36, PALETTE.danger, 'center', true);
  wrapText(ctx, 'The storm clock ran out and the Gullwing struck the rocks in the dark. But the lamp is still there, the spares are still hidden, and Pip rows back out at first light. Try again — faster this time.', 340, 320, 600, 30, 19, '#f2e7c9');
  text(ctx, `Puzzles solved: ${puzzlesSolved(game)} of 9`, 640, 470, 16, '#cbb693', 'center', false, 'Verdana, sans-serif');
  const lay = layout(game);
  button(ctx, lay.screenButton, 'Try again', false, true);
}

// ---- the frame ----

export function render(ctx, game) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  const lay = layout(game);
  if (game.screen === 'title') {
    paintTitle(ctx, game);
    return;
  }
  if (game.screen === 'won') { paintWon(ctx, game); return; }
  if (game.screen === 'lost') { paintLost(ctx, game); return; }

  if (game.scene === 'shore') paintShore(ctx, game);
  else if (game.scene === 'cottage') paintCottage(ctx, game);
  else if (game.scene === 'ground') paintGround(ctx, game);
  else paintLamp(ctx, game);

  paintRain(ctx, game);
  paintHover(ctx, game, lay);
  paintTopBar(ctx, game, lay);
  paintInventory(ctx, game, lay);
  paintDialogue(ctx, game);
  paintOverlay(ctx, game, lay);
}
