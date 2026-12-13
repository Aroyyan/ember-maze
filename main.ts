// Ember Maze hand-in program for Node 22+.
//
// The grader runs this file beside game/, screenshots/, and vendor/. It copies
// the playable static game and its screenshots to /output, then asks the
// vendored make.fun library to build the dossier the judge reads. Locally,
// MAKEFUN_OUTPUT_DIR replaces /output.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const entryRoot = fileURLToPath(new URL('.', import.meta.url));
const outputRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const dossierCaps: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

mkdirSync(outputRoot, { recursive: true });
cpSync(join(entryRoot, 'game'), join(outputRoot, 'game'), { recursive: true });
cpSync(join(entryRoot, 'screenshots'), join(outputRoot, 'screenshots'), {
  recursive: true,
});

try {
  const dossier = buildDossier(outputRoot, dossierCaps);
  writeFileSync(join(outputRoot, 'dossier.json'), dossier);
  console.log(`Ember Maze dossier written (${dossier.byteLength} bytes).`);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Ember Maze hand-in refused: ${message}`);
  process.exitCode = 1;
}
