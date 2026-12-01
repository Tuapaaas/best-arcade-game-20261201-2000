// main.ts — the hand-in program for the VOIDLIGHT entry (Node 22, stdlib only).
//
// It copies this repository's game/ and screenshots/ into the output
// directory and writes /output/dossier.json with the kit's buildDossier, so
// the sealed scorer can read exactly what the judge will see. Outside the
// grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The two runs the grader performs must write identical bytes: nothing here
// reads the clock, the network, or anything outside this repository.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// Where this file lives, and where the hand-in goes.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, from the kit's gate: text budget for the dossier,
// at most 4 screenshots of 256 KiB each, game/ at most 993 entries and
// 48 MiB, and no path under game/ longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn() {
  // Fail loudly and early if the game folder is missing, instead of
  // handing the scorer an empty output directory.
  if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
    throw new Error('game/index.html is missing: nothing to hand in');
  }
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  }
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    // buildDossier stops at the first thing it refuses; say so plainly and
    // exit non-zero, so a local run shows the problem before submission.
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
