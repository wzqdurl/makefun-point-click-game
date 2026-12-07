// The Clockwork Lighthouse — the screenshot scenes behind ?shot=.
// Each scene builds the real game state a short play session would reach,
// with the clock frozen, so the same seed always paints the same frame.
// Nothing here invents a state the rules cannot reach: every flag is one
// the puzzles set, in the order the puzzles set them.

import { giveItem } from './state.js';

function midGame(game) {
  game.screen = 'play';
  game.scene = 'shore';
  game.timer = 482;
  game.clock = 37;
  game.flags.stoneMoved = true;
  game.flags.ropeTaken = true;
  game.flags.spyglassTaken = true;
  game.flags.cottageOpen = true;
  game.flags.diaryRead = true;
  game.flags.trunkOpen = true;
  game.flags.candleShelfTaken = true;
  for (const id of ['brass_key', 'rope', 'lamp_key', 'matches', 'candle', 'oil_can_empty', 'diary']) giveItem(game, id);
  game.dialogue = {
    text: 'Mrrp. The keeper counted gulls when he could not sleep. Three, one, four — that is what his diary says, if you read it.',
    until: Infinity,
  };
}

function lampRoom(game) {
  game.screen = 'play';
  game.scene = 'lamp';
  game.timer = 238;
  game.clock = 53;
  game.flags.stoneMoved = true;
  game.flags.cottageOpen = true;
  game.flags.trunkOpen = true;
  game.flags.nestDone = true;
  game.flags.gearFitted = true;
  game.flags.lensClean = true;
  game.flags.stairsLit = true;
  game.flags.lampOpen = true;
  for (const id of ['oil_can_full', 'rag', 'matches']) giveItem(game, id);
  game.dialogue = {
    text: 'The wick is trimmed and waiting, the reservoir is full, the lens gleams. One match, and then the lever.',
    until: Infinity,
  };
}

function won(game) {
  game.screen = 'won';
  game.scene = 'lamp';
  game.timer = 311;
  game.clock = 61;
  for (const k of Object.keys(game.flags)) game.flags[k] = true;
  game.flags.stoneMoved = true;
}

/** Set `game` to the named scene (start, play, lamp or end; anything else is start). */
export function stageShot(name, game) {
  if (name === 'play') { midGame(game); return 'play'; }
  if (name === 'lamp') { lampRoom(game); return 'play'; }
  if (name === 'end') { won(game); return 'won'; }
  game.screen = 'title';
  game.clock = 12;
  return 'title';
}
