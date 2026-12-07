// The Clockwork Lighthouse — the island's contents.
// Items, scenes, hotspots, dialogue and combinations live here as data, so
// the state machine (state.js) and the painter (render.js) never hard-code
// the story. Every hotspot has a rect in the 1280x720 view, a label, a look
// line, and what happens when Pip clicks it.

export const ITEMS = {
  brass_key: { short: 'Brass key', name: 'Brass key', desc: 'A small brass key, green at the edges. It fits a cottage door, not a lighthouse.' },
  rope: { short: 'Rope', name: 'Coiled rope', desc: 'A sturdy coil of rope from the rowboat. Strong, a little damp, and too short to reach the nest alone.' },
  iron_hook: { short: 'Hook', name: 'Iron hook', desc: 'A wall hook, bent into a question mark. With a rope, it could fish something down.' },
  hooked_rope: { short: 'Rope+hook', name: 'Rope and hook', desc: 'Rope tied tight to the iron hook. Now the high places are reachable.' },
  spyglass: { short: 'Spyglass', name: 'Spyglass', desc: 'A brass spyglass. Through it, the supply ship is close enough to count the crates on deck.' },
  diary: { short: 'Diary', name: "Keeper's diary", desc: 'Salt-stained pages in a careful hand. The last entry is about a trunk, some gulls, and a lamp that drinks oil.' },
  candle: { short: 'Candle', name: 'Candle', desc: 'A stub of candle, still good for one dark stairwell.' },
  matches: { short: 'Matches', name: 'Matches', desc: 'A box of matches, dry as a bone. Fire, on demand.' },
  lit_candle: { short: 'Lit candle', name: 'Lit candle', desc: 'A small brave flame. It is afraid of the dark stairs, but it goes anyway.' },
  rag: { short: 'Rag', name: 'Rag', desc: 'A clean rag, folded once. The great lens has not been cleaned in weeks.' },
  lamp_key: { short: 'Lamp key', name: 'Lamp-room key', desc: 'A long iron key, stamped with a tiny lighthouse. It opens the lamp room.' },
  gear: { short: 'Gear', name: 'Brass gear', desc: 'A brass gear with all its teeth. A gull stole it from the clockwork, because gulls love shiny things.' },
  oil_can_empty: { short: 'Oil can', name: 'Empty oil can', desc: 'An oil can, bone dry. It rattles when you shake it.' },
  oil_can_full: { short: 'Oil can', name: 'Full oil can', desc: 'An oil can, sloshing with lamp oil. Heavy, and smelling faintly of the sea.' },
};

// Two items become a third. Both orders work.
export const COMBINATIONS = [
  { a: 'rope', b: 'iron_hook', result: 'hooked_rope', line: 'Pip ties the hook to the rope with a knot the rowboat would be proud of.' },
  { a: 'candle', b: 'matches', result: 'lit_candle', line: 'The match flares, the wick catches, and the dark gets a little smaller.' },
];

export const DIARY_TEXT = [
  'Day 41. The lamp drinks oil and the clockwork turns on brass, and both must be fed before the ship comes.',
  'The trunk keeps my spares. Its code is the number of gulls on the cliff at dusk: three, then one, then four.',
  'The stairs are black as a whale’s belly after sunset. Never climb them without a flame in your hand.',
  'If the lens is dusty, the light will be a whisper. Wipe it. A lighthouse that whispers saves no one.',
];

// What Miso the cat says. The line depends on how far Pip has got.
export function misoLine(flags) {
  if (!flags.cottageOpen) return 'Mrrp. The lamp is dark and the ship is coming. The keeper kept his notes in the cottage — and the cottage is locked, if you had not noticed.';
  if (!flags.trunkOpen) return 'Mrrp. The keeper counted gulls when he could not sleep. Three, one, four — that is what his diary says, if you read it.';
  if (!flags.gearFitted) return 'Mrrp. Something shiny is up in the gull’s nest, and the clockwork below is missing a tooth. Cats notice these things.';
  if (!flags.stairsLit) return 'Mrrp. The stairs are dark and the dark is patient. Take a flame, or take a tumble.';
  if (!flags.wickLit) return 'Mrrp. The lamp still needs oil and a flame, and the lens needs a wipe. Then pull the lever, Pip. Let them see the light.';
  return 'Mrrp. Pull the lever, Pip. The ship is almost here.';
}

export const SPYGLASS_TEXT = 'Through the spyglass: the supply ship, the Gullwing, beating toward the rocks with her lamps lit. She will reach the shallows when the storm clock runs out. The lighthouse must be burning by then.';

// Hotspot rects are {x, y, w, h} in view space. `when` gates visibility;
// `label` is the hover text; `look` is the examine line.
export const SCENES = {
  shore: {
    name: 'The Landing',
    hotspots: [
      { id: 'sea', x: 0, y: 430, w: 1280, h: 130, label: 'The sea', look: 'Grey-green water, chopping up against the rocks. Out there, the Gullwing is coming in.' },
      { id: 'stone', x: 296, y: 556, w: 96, h: 44, label: 'Loose stone', look: 'A flat stone, sitting a little proud of the sand, as if something were tucked underneath.' },
      { id: 'boat', x: 96, y: 540, w: 180, h: 64, label: 'Rowboat', look: 'Pip’s rowboat, pulled up past the tide line. The oars are shipped and the rope is coiled beside it.' },
      { id: 'rope', x: 268, y: 588, w: 64, h: 24, label: 'Coiled rope', look: 'A coil of rope, still damp from the crossing.' },
      { id: 'oilcan', x: 380, y: 580, w: 52, h: 32, label: 'Oil can', look: 'An oil can left by the landing, dry as a bone. Someone meant to carry it up and forgot.' },
      { id: 'spyglass', x: 596, y: 400, w: 60, h: 60, label: 'Spyglass', look: 'A brass spyglass on a post, pointed out to sea. The keeper watched the ships from here.' },
      { id: 'cat', x: 500, y: 556, w: 88, h: 56, label: 'Miso the cat', look: 'Miso, the keeper’s cat, sitting exactly where the sun was warmest an hour ago. She looks like she knows everything.' },
      { id: 'nest', x: 902, y: 148, w: 110, h: 66, label: 'Gull’s nest', look: 'A gull’s nest on the cliff ledge, too high to reach by hand. Something brass glints inside it.' },
      { id: 'cottage_door', x: 36, y: 300, w: 130, h: 250, label: 'Cottage door', look: 'The keeper’s cottage, shutters closed, door locked. A brass keyhole winks in the gloom.' },
      { id: 'lighthouse_door', x: 1130, y: 300, w: 116, h: 262, label: 'Lighthouse door', look: 'The lighthouse door stands open — the keeper never locked it. Inside, the clockwork ticks in the dark.' },
    ],
  },
  cottage: {
    name: 'The Keeper’s Cottage',
    hotspots: [
      { id: 'diary', x: 470, y: 350, w: 120, h: 60, label: 'Diary', look: 'A salt-stained diary, open on the desk where the keeper left it.' },
      { id: 'trunk', x: 660, y: 480, w: 170, h: 120, label: 'Locked trunk', look: 'A sea chest with a three-dial lock. Somebody scratched three little gulls into the lid.' },
      { id: 'hook', x: 180, y: 260, w: 70, h: 80, label: 'Iron hook', look: 'An iron hook on the wall, holding nothing but dust. It looks like it could hold a rope.' },
      { id: 'rag', x: 880, y: 460, w: 90, h: 40, label: 'Rag', look: 'A clean rag, folded once, on the side table. The keeper was tidy about his lens.' },
      { id: 'candle', x: 1040, y: 270, w: 60, h: 70, label: 'Candle', look: 'A stub of candle on the shelf, saved for a dark stairwell.' },
      { id: 'window', x: 300, y: 200, w: 140, h: 130, label: 'Window', look: 'Through the window: the lighthouse, dark, and the sea beyond it. The storm is coming in fast.' },
      { id: 'exit', x: 36, y: 300, w: 120, h: 250, label: 'Back to the shore', look: 'The cottage door, out to the landing.' },
    ],
  },
  ground: {
    name: 'Lighthouse — Ground Floor',
    hotspots: [
      { id: 'mechanism', x: 560, y: 250, w: 200, h: 260, label: 'Clockwork', look: 'The clockwork that turns the lamp: brass wheels in a iron frame. One gear is missing, and the rest sit still.' },
      { id: 'barrel', x: 190, y: 470, w: 130, h: 140, label: 'Oil barrel', look: 'A barrel of lamp oil, heavy and full. It smells faintly of the sea.' },
      { id: 'stairs', x: 1050, y: 280, w: 140, h: 280, label: 'Dark stairs', look: 'The stairwell up to the lamp room. It is black as a whale’s belly in there.' },
      { id: 'exit', x: 36, y: 300, w: 120, h: 250, label: 'Back to the shore', look: 'The lighthouse door, out to the landing.' },
    ],
  },
  lamp: {
    name: 'The Lamp Room',
    hotspots: [
      { id: 'lens', x: 520, y: 180, w: 260, h: 280, label: 'Great lens', look: 'The great Fresnel lens, big as a cartwheel. It is dusty, and the dust eats the light.' },
      { id: 'reservoir', x: 280, y: 520, w: 140, h: 90, label: 'Oil reservoir', look: 'The lamp’s oil reservoir, with a brass funnel on top. It is empty.' },
      { id: 'wick', x: 620, y: 430, w: 70, h: 90, label: 'Wick', look: 'The wick, trimmed and waiting. It has never once lit itself.' },
      { id: 'lever', x: 1020, y: 380, w: 90, h: 130, label: 'Lever', look: 'The great lever. Pull it, and the lamp turns its face to the sea.' },
      { id: 'stairs_down', x: 36, y: 470, w: 120, h: 140, label: 'Stairs down', look: 'The stairs back down to the ground floor.' },
    ],
  },
};

// The order scenes appear in the scene picker (top bar).
export const SCENE_ORDER = ['shore', 'cottage', 'ground', 'lamp'];
