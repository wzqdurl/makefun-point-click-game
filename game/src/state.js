// The Clockwork Lighthouse — the game itself.
// A plain state machine: no drawing here, no DOM here. Every click in the
// game goes through `clickHotspot` or `clickInventory`, and every answer the
// player sees comes back as a line of dialogue. The render layer only reads
// this state, and the screenshot stager only writes flags into it.

import { COMBINATIONS, DIARY_TEXT, ITEMS, SCENES, SPYGLASS_TEXT, misoLine } from './data.js';
import { DIALOGUE_MS, STORM_SECONDS, TRUNK_CODE } from './config.js';

export function createGame(seed = 1) {
  return {
    seed,
    screen: 'title', // title | play | won | lost
    scene: 'shore',
    flags: {
      stoneMoved: false,
      ropeTaken: false,
      spyglassTaken: false,
      cottageOpen: false,
      diaryRead: false,
      trunkOpen: false,
      candleShelfTaken: false,
      nestDone: false,
      gearFitted: false,
      oilFilled: false,
      lensClean: false,
      wickLit: false,
      stairsLit: false,
      lampOpen: false,
    },
    inv: [],
    selected: null,
    examine: false,
    dialogue: null, // { text, until }
    overlay: null, // { type: 'diary' | 'spyglass' | 'trunk' | 'help', digits?: [n,n,n] }
    timer: STORM_SECONDS,
    moves: 0,
    muted: false,
    hover: null,
    // Scenery animation clock (seconds since the game object was made).
    clock: 0,
  };
}

export function hasItem(game, id) {
  return game.inv.includes(id);
}

export function giveItem(game, id) {
  if (!hasItem(game, id)) game.inv.push(id);
}

export function takeItem(game, id) {
  game.inv = game.inv.filter((i) => i !== id);
  if (game.selected === id) game.selected = null;
}

export function say(game, text, ms = DIALOGUE_MS) {
  game.dialogue = { text, until: game.clock * 1000 + ms };
}

/** Advance the storm clock. Returns 'lost' when the ship reaches the rocks. */
export function tick(game, dtMs) {
  game.clock += dtMs / 1000;
  if (game.screen === 'play') {
    game.timer -= dtMs / 1000;
    if (game.timer <= 0) {
      game.timer = 0;
      game.screen = 'lost';
      game.overlay = null;
      game.dialogue = null;
      return 'lost';
    }
  }
  if (game.dialogue && game.clock * 1000 > game.dialogue.until) game.dialogue = null;
  return null;
}

export function startGame(game) {
  game.screen = 'play';
  game.timer = STORM_SECONDS;
  say(game, 'Gullrock Island. The lamp is dark, the keeper is gone, and the supply ship is twelve minutes from the rocks.', 8000);
}

export function restartGame(game) {
  const fresh = createGame(game.seed);
  fresh.muted = game.muted;
  return fresh;
}

export function puzzlesSolved(game) {
  const f = game.flags;
  return [
    f.cottageOpen, f.trunkOpen, f.nestDone, f.gearFitted,
    f.oilFilled, f.lensClean, f.wickLit, f.stairsLit, f.lampOpen,
  ].filter(Boolean).length;
}

export function score(game) {
  return Math.round(game.timer) * 10 + puzzlesSolved(game) * 100;
}

// ---- inventory ----

export function clickInventory(game, id) {
  if (game.screen !== 'play' || game.overlay) return;
  game.moves += 1;
  if (game.selected === id) {
    game.selected = null;
    return;
  }
  if (game.selected) {
    const a = game.selected;
    const combo = COMBINATIONS.find(
      (c) => (c.a === a && c.b === id) || (c.a === id && c.b === a),
    );
    if (combo) {
      takeItem(game, combo.a);
      takeItem(game, combo.b);
      giveItem(game, combo.result);
      game.selected = null;
      say(game, combo.line);
    } else {
      say(game, `The ${ITEMS[a].name.toLowerCase()} and the ${ITEMS[id].name.toLowerCase()} do not go together.`);
      game.selected = null;
    }
    return;
  }
  game.selected = id;
  say(game, ITEMS[id].desc);
}

// ---- hotspots ----

function hotspot(game, id) {
  return SCENES[game.scene].hotspots.find((h) => h.id === id) ?? null;
}

export function clickHotspot(game, id) {
  if (game.screen !== 'play' || game.overlay) return;
  const spot = hotspot(game, id);
  if (!spot) return;
  game.moves += 1;

  if (game.examine) {
    say(game, spot.look);
    return;
  }
  if (game.selected) {
    useItemOn(game, game.selected, id);
    return;
  }

  const f = game.flags;
  switch (game.scene) {
    case 'shore': {
      if (id === 'stone') {
        if (!f.stoneMoved) {
          f.stoneMoved = true;
          giveItem(game, 'brass_key');
          say(game, 'Under the stone: a small brass key. The keeper hid it where only a careful eye would look.');
        } else say(game, 'Just a stone now, and the hollow where the key slept.');
      } else if (id === 'boat') say(game, 'The rowboat that brought Pip here. The oars are shipped; the sea is getting rougher.');
      else if (id === 'rope') {
        if (!f.ropeTaken) {
          f.ropeTaken = true;
          giveItem(game, 'rope');
          say(game, 'Pip takes the coil of rope. It is sturdy, a little damp, and longer than it looks.');
        } else say(game, 'The rope is in Pip’s pack now.');
      } else if (id === 'oilcan') {
        if (!hasItem(game, 'oil_can_empty') && !hasItem(game, 'oil_can_full') && !f.oilFilled) {
          giveItem(game, 'oil_can_empty');
          say(game, 'Pip takes the empty oil can. The lamp drinks oil, and this is the cup.');
        } else say(game, 'The oil can is already in hand — or already poured.');
      } else if (id === 'spyglass') {
        if (!f.spyglassTaken) {
          f.spyglassTaken = true;
          giveItem(game, 'spyglass');
          say(game, 'Pip lifts the spyglass off its post. Through it, the ship is close enough to count the crates.');
        } else say(game, 'The post stands empty. The spyglass is in Pip’s pack.');
      } else if (id === 'cat') say(game, misoLine(f));
      else if (id === 'nest') {
        if (f.nestDone) say(game, 'The nest is empty now, except for one indignant gull.');
        else say(game, 'Too high to reach by hand. Something brass glints in the nest — the gull stole it, plain as day.');
      } else if (id === 'cottage_door') {
        if (f.cottageOpen) game.scene = 'cottage';
        else say(game, 'Locked. The cottage keeps its secrets behind a brass keyhole.');
      } else if (id === 'lighthouse_door') game.scene = 'ground';
      else if (id === 'sea') say(game, 'Grey-green water, chopping against the rocks. Out there, the Gullwing is coming in.');
      break;
    }
    case 'cottage': {
      if (id === 'diary') {
        f.diaryRead = true;
        game.overlay = { type: 'diary', page: 0 };
      } else if (id === 'trunk') {
        if (f.trunkOpen) say(game, 'The trunk stands open and empty. Its spares are in Pip’s pack now.');
        else game.overlay = { type: 'trunk', digits: [0, 0, 0] };
      } else if (id === 'hook') {
        if (!hasItem(game, 'iron_hook') && !hasItem(game, 'hooked_rope')) {
          giveItem(game, 'iron_hook');
          say(game, 'Pip takes the iron hook off the wall. Bent like a question mark, strong as a promise.');
        } else say(game, 'The wall hook is gone — it is in Pip’s pack.');
      } else if (id === 'rag') {
        if (!hasItem(game, 'rag')) {
          giveItem(game, 'rag');
          say(game, 'Pip takes the clean rag. The great lens has not been wiped in weeks.');
        } else say(game, 'The side table is bare now.');
      } else if (id === 'candle') {
        if (!f.candleShelfTaken && !hasItem(game, 'candle') && !hasItem(game, 'lit_candle')) {
          f.candleShelfTaken = true;
          giveItem(game, 'candle');
          say(game, 'Pip takes the candle stub. One dark stairwell, coming up.');
        } else say(game, 'The shelf is empty.');
      } else if (id === 'window') say(game, 'Through the window: the lighthouse, dark, and the sea beyond it. The storm is coming in fast.');
      else if (id === 'exit') game.scene = 'shore';
      break;
    }
    case 'ground': {
      if (id === 'mechanism') {
        if (f.gearFitted) say(game, 'The clockwork turns, slow and sure, its brass wheels catching the light.');
        else say(game, 'The clockwork that turns the lamp. One gear is missing and the rest sit still, waiting for their tooth.');
      } else if (id === 'barrel') {
        if (hasItem(game, 'oil_can_empty')) {
          takeItem(game, 'oil_can_empty');
          giveItem(game, 'oil_can_full');
          say(game, 'Pip fills the oil can to the brim. It sloshes, heavy and ready.');
        } else if (hasItem(game, 'oil_can_full')) say(game, 'The can is already full. No sense in pouring oil on oil.');
        else say(game, 'A barrel of lamp oil, heavy and full. Pip needs something to carry it in — an oil can, perhaps.');
      } else if (id === 'stairs') {
        if (!f.stairsLit) say(game, 'The stairwell is black as a whale’s belly. Pip will not climb it without a flame in hand.');
        else if (!f.lampOpen) say(game, 'The lamp-room door at the top of the stairs is locked. It wants the long iron key.');
        else game.scene = 'lamp';
      } else if (id === 'exit') game.scene = 'shore';
      break;
    }
    case 'lamp': {
      if (id === 'lens') {
        if (f.lensClean) say(game, 'The great lens gleams, clean as a held breath. It is ready to throw light for miles.');
        else say(game, 'The great lens, dusty as an attic. The dust would eat the light before it ever reached the sea.');
      } else if (id === 'reservoir') {
        if (f.oilFilled) say(game, 'The reservoir is full of lamp oil, dark and patient.');
        else say(game, 'The oil reservoir, empty as a promise. It takes a full oil can and a steady hand.');
      } else if (id === 'wick') {
        if (f.wickLit) say(game, 'The wick burns, small and steady, waiting for the lens to carry it.');
        else say(game, 'The wick, trimmed and waiting. It has never once lit itself.');
      } else if (id === 'lever') {
        const missing = [];
        if (!f.gearFitted) missing.push('the clockwork gear');
        if (!f.oilFilled) missing.push('oil in the reservoir');
        if (!f.lensClean) missing.push('a clean lens');
        if (!f.wickLit) missing.push('a lit wick');
        if (missing.length === 0) {
          game.screen = 'won';
          game.overlay = null;
          game.dialogue = null;
        } else {
          say(game, `Not yet. The lamp still needs ${missing.join(', ')}. The ship is coming, Pip — hurry.`);
        }
      } else if (id === 'stairs_down') game.scene = 'ground';
      break;
    }
    default:
      break;
  }
}

// ---- using an item on a hotspot ----

export function useItemOn(game, item, id) {
  const f = game.flags;
  game.selected = null;
  game.moves += 1;

  // The universal wrong answers, with a useful hint where one exists.
  const wrong = () => say(game, `The ${ITEMS[item].name.toLowerCase()} does not belong there.`);

  if (item === 'brass_key' && id === 'cottage_door' && game.scene === 'shore') {
    if (f.cottageOpen) say(game, 'The cottage is already open.');
    else {
      f.cottageOpen = true;
      say(game, 'The brass key turns with a click like a small bell. The cottage door swings open.');
    }
    return;
  }
  if (item === 'lamp_key' && id === 'stairs' && game.scene === 'ground') {
    if (f.lampOpen) say(game, 'The lamp room is already unlocked.');
    else if (!f.stairsLit) say(game, 'Pip cannot even see the lamp-room door in this dark. A flame first.');
    else {
      f.lampOpen = true;
      say(game, 'The long iron key turns, and somewhere above, a bolt slides home. The lamp room is open.');
    }
    return;
  }
  if (item === 'hooked_rope' && id === 'nest' && game.scene === 'shore') {
    if (f.nestDone) say(game, 'The nest is empty now.');
    else {
      f.nestDone = true;
      takeItem(game, 'hooked_rope');
      giveItem(game, 'gear');
      say(game, 'Pip hooks the nest’s edge and fishes out a brass gear — the very tooth the clockwork is missing. The gull objects, loudly.');
    }
    return;
  }
  if ((item === 'rope' || item === 'iron_hook') && id === 'nest' && game.scene === 'shore') {
    say(game, 'Too high, and too short. The rope needs the hook, and the hook needs the rope.');
    return;
  }
  if (item === 'gear' && id === 'mechanism' && game.scene === 'ground') {
    if (f.gearFitted) say(game, 'The gear is already in place, turning.');
    else {
      f.gearFitted = true;
      takeItem(game, 'gear');
      say(game, 'The brass gear slots home with a click, and the clockwork shudders — then turns, slow and sure.');
    }
    return;
  }
  if (item === 'oil_can_empty' && id === 'barrel' && game.scene === 'ground') {
    takeItem(game, 'oil_can_empty');
    giveItem(game, 'oil_can_full');
    say(game, 'Pip fills the oil can to the brim. It sloshes, heavy and ready.');
    return;
  }
  if (item === 'oil_can_full' && id === 'reservoir' && game.scene === 'lamp') {
    if (f.oilFilled) say(game, 'The reservoir is already full.');
    else {
      f.oilFilled = true;
      takeItem(game, 'oil_can_full');
      giveItem(game, 'oil_can_empty');
      say(game, 'Oil glugs into the reservoir, dark and patient. The lamp can drink now.');
    }
    return;
  }
  if (item === 'rag' && id === 'lens' && game.scene === 'lamp') {
    if (f.lensClean) say(game, 'The lens already gleams.');
    else {
      f.lensClean = true;
      say(game, 'Pip wipes the great lens until it gleams, clean as a held breath.');
    }
    return;
  }
  if ((item === 'matches' || item === 'lit_candle') && id === 'wick' && game.scene === 'lamp') {
    if (f.wickLit) say(game, 'The wick already burns.');
    else if (!f.oilFilled) say(game, 'The wick catches, sputters, and dies. A lamp with no oil is only a wish.');
    else {
      f.wickLit = true;
      say(game, 'The wick catches and burns, small and steady. The lamp is almost ready.');
    }
    return;
  }
  if (item === 'lit_candle' && id === 'stairs' && game.scene === 'ground') {
    if (f.stairsLit) say(game, 'The stairs are already lit by Pip’s candle.');
    else {
      f.stairsLit = true;
      say(game, 'By candlelight, the stairs appear: worn stone, spiralling up into the dark. Pip can climb now.');
    }
    return;
  }
  if (item === 'spyglass' && id === 'sea' && game.scene === 'shore') {
    game.overlay = { type: 'spyglass' };
    return;
  }
  if (item === 'candle' && id === 'stairs' && game.scene === 'ground') {
    say(game, 'An unlit candle lights nothing. Pip needs a match first.');
    return;
  }
  wrong();
}

// ---- overlays ----

export function closeOverlay(game) {
  game.overlay = null;
}

export function diaryPage(game) {
  return game.overlay?.type === 'diary' ? DIARY_TEXT[game.overlay.page ?? 0] : null;
}

export function nextDiaryPage(game) {
  if (game.overlay?.type !== 'diary') return;
  game.overlay.page = Math.min((game.overlay.page ?? 0) + 1, DIARY_TEXT.length - 1);
}

export function prevDiaryPage(game) {
  if (game.overlay?.type !== 'diary') return;
  game.overlay.page = Math.max((game.overlay.page ?? 0) - 1, 0);
}

export function setTrunkDigit(game, index, value) {
  if (game.overlay?.type !== 'trunk') return;
  game.overlay.digits[index] = ((value % 10) + 10) % 10;
}

export function tryTrunkCode(game) {
  if (game.overlay?.type !== 'trunk') return false;
  const d = game.overlay.digits;
  if (d[0] === TRUNK_CODE[0] && d[1] === TRUNK_CODE[1] && d[2] === TRUNK_CODE[2]) {
    game.flags.trunkOpen = true;
    game.overlay = null;
    giveItem(game, 'lamp_key');
    giveItem(game, 'matches');
    if (!hasItem(game, 'candle') && !hasItem(game, 'lit_candle') && !game.flags.candleShelfTaken) {
      giveItem(game, 'candle');
    }
    say(game, 'Click. The trunk opens: a long iron key, a box of matches, and a candle stub. The keeper kept his spares close.');
    return true;
  }
  say(game, 'The dials stick. That is not the code — the keeper counted gulls, three, then one, then four.');
  return false;
}

export { DIARY_TEXT, SPYGLASS_TEXT };
