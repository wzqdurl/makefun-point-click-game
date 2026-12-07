// The Clockwork Lighthouse — the make.fun hand-in program.
//
// The game itself lives in game/ as plain static files a desktop browser
// loads offline: game/index.html plus its ES modules, no library and no
// network request at all. This file is the entrypoint the grader runs
// (Node 22, standard library only). It copies game/ and screenshots/ from
// beside this file into the output directory and writes dossier.json there,
// the summary the judge reads, using the vendored make.fun library.
//
// The game: Pip the tinkerer rows to Gullrock Island, where the lighthouse
// lamp is dark and a supply ship is twelve minutes from the rocks. Four
// scenes, an inventory with real combinations, a code-locked trunk, a
// talking cat, and a storm clock that ends the run if it reaches zero.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The run must be deterministic: the same repository always hands in the
// same bytes, so the grader's two runs match. Nothing here reads the clock,
// the network, or the environment beyond MAKEFUN_OUTPUT_DIR.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const ENTRY_TITLE = 'The Clockwork Lighthouse';
const ENTRY_SCREENSHOTS = ['1-start.jpg', '2-play.jpg', '3-lamp.jpg', '4-end.jpg'];

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// A hand-in with no game would waste the judge's run and this entry's slot,
// so refuse to run at all before copying anything.
if (!existsSync(join(here, 'game', 'index.html'))) {
  throw new Error(`${ENTRY_TITLE}: game/index.html is missing, nothing to hand in`);
}
for (const shot of ENTRY_SCREENSHOTS) {
  if (!existsSync(join(here, 'screenshots', shot))) {
    throw new Error(`${ENTRY_TITLE}: screenshots/${shot} is missing, nothing to hand in`);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps, from the kit's reference/gate.json. Only
// text_max_bytes shapes the dossier's bytes; the rest refuse an entry the
// scorer would refuse anyway (more than 4 screenshots or one over 256 KiB;
// more than 993 files in game/ or 48 MiB of game files in all, or a path
// under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at the first refusal it meets; list every one so a
  // local run shows the whole picture before the entry is submitted.
  for (const line of findRefusals(out, caps)) console.error(`  ${line}`);
  console.error(`${ENTRY_TITLE}: no dossier.json written (${err.message})`);
  process.exitCode = 1;
}

if (process.exitCode !== 1) {
  console.log(`${ENTRY_TITLE}: handed in to ${out} (game/, ${ENTRY_SCREENSHOTS.length} screenshots, dossier.json)`);
}

// ---- refusal audit: the same rules buildDossier enforces, listed in full ----

function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

/**
 * Walk `dir` the way buildDossier walks it and return one line per rule the
 * hand-in breaks: a cap with the path over it and what was measured, or a
 * plain rule a file breaks. Reads only directory listings, file sizes, and
 * each screenshot's first 8 bytes.
 */
function findRefusals(dir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  const maxGameFiles = caps.game_max_files ?? Infinity;
  const maxGameBytes = caps.game_max_bytes ?? Infinity;
  const maxPathBytes = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;

  if (!isDir(gameDir)) {
    problems.push('game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
  } else {
    let entries = 0;
    let totalBytes = 0;
    let indexBytes: number | null = null;
    const stack: string[] = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      let listing;
      try {
        listing = readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true });
      } catch {
        problems.push(`game/${rel === '' ? '' : `${rel}/`} cannot be read`);
        continue;
      }
      for (const entry of listing) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(path) > maxPathBytes) {
          problems.push(`game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(maxPathBytes)})`);
        }
        entries += 1;
        const st = lstatSync(join(gameDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) {
          totalBytes += st.size;
          if (path === 'index.html') indexBytes = st.size;
        } else {
          problems.push(`game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
        }
      }
    }
    if (entries > maxGameFiles) problems.push(`game/ has ${fmt(entries)} files and directories (max ${fmt(maxGameFiles)})`);
    if (totalBytes > maxGameBytes) problems.push(`game/'s files come to ${fmt(totalBytes)} bytes (max ${fmt(maxGameBytes)})`);
    if (indexBytes === null) problems.push('game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (indexBytes > INDEX_HTML_MAX_BYTES) problems.push(`game/index.html is ${fmt(indexBytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    problems.push('screenshots/ is missing or not a directory (it holds the PNG or JPEG screenshots, the first by name the cover)');
  } else {
    let names: string[];
    try {
      names = readdirSync(shotsDir, { withFileTypes: true })
        .filter((e) => e.isFile() && !e.name.startsWith('.'))
        .map((e) => e.name)
        .sort();
    } catch {
      problems.push('screenshots/ cannot be read');
      names = [];
    }
    if (names.length === 0) problems.push('screenshots/ holds no image (the first by name is the cover)');
    if (names.length > maxShots) problems.push(`screenshots/ has ${fmt(names.length)} files (max ${fmt(maxShots)}): ${names.join(', ')}`);
    const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const path = join(shotsDir, name);
      if (lstatSync(path).size > maxShotBytes) {
        problems.push(`screenshots/${name} is ${fmt(lstatSync(path).size)} bytes (max ${fmt(maxShotBytes)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(pngHead) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        problems.push(`screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  return problems;
}
