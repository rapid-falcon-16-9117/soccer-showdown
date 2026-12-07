// main.ts — the entrypoint that hands the game in.
// It copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with buildDossier, so the sealed
// scorer can verify the entry byte for byte. Node 22, standard library only.

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)));
const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn() {
  const gameSource = join(REPO_ROOT, 'game');
  const shotsSource = join(REPO_ROOT, 'screenshots');
  if (!existsSync(gameSource)) throw new Error('hand-in failed: game/ is missing from the repository');
  if (!existsSync(shotsSource)) throw new Error('hand-in failed: screenshots/ is missing from the repository');

  mkdirSync(OUTPUT_DIR, { recursive: true });
  cpSync(gameSource, join(OUTPUT_DIR, 'game'), { recursive: true });
  cpSync(shotsSource, join(OUTPUT_DIR, 'screenshots'), { recursive: true });

  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  const dossierPath = join(OUTPUT_DIR, 'dossier.json');
  writeFileSync(dossierPath, dossier);

  // Validate the hand-in before reporting success: the dossier must exist
  // and parse, and every screenshot must be inside the size cap.
  const written = readFileSync(dossierPath, 'utf8');
  const parsed = JSON.parse(written);
  if (parsed.schema !== 'makefun/dossier/v1') {
    throw new Error('hand-in failed: dossier.json has an unexpected schema');
  }
  for (const shot of readdirSync(join(OUTPUT_DIR, 'screenshots'))) {
    const size = statSync(join(OUTPUT_DIR, 'screenshots', shot)).size;
    if (size > DOSSIER_CAPS.screenshots.max_bytes) {
      throw new Error(`hand-in failed: screenshots/${shot} is ${size} bytes, over the 256 KiB cap`);
    }
  }
}

handIn();
