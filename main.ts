// Liga Senja — Kampung Cup: the entrypoint (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file to /output and writes
// /output/dossier.json with the vendored make.fun library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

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
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    for (const line of quickRefusals(out)) console.error(`  ${line}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// A short local pre-flight: the caps buildDossier enforces, checked by hand
// so a refusal names the file that broke it before anything is submitted.
function quickRefusals(dir: string): string[] {
  const found: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  try {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > DOSSIER_MAX_IMAGES) {
      found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${DOSSIER_MAX_IMAGES})`);
    }
    for (const name of shots) {
      const bytes = statSync(join(shotsDir, name)).size;
      if (bytes > DOSSIER_MAX_BYTES) {
        found.push(`dossier cap: screenshots/${name} is ${bytes} bytes (max ${DOSSIER_MAX_BYTES})`);
      }
    }
  } catch {
    found.push('dossier: screenshots/ cannot be read');
  }
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const stack = [gameDir];
  while (stack.length > 0) {
    const d = stack.pop()!;
    for (const e of readdirSync(d, { withFileTypes: true })) {
      entries += 1;
      const p = join(d, e.name);
      if (e.isDirectory()) stack.push(p);
      else if (e.isFile()) bytes += statSync(p).size;
      else found.push(`dossier: game/${e.name} is not a plain file`);
    }
  }
  if (entries > 993) found.push(`dossier cap: game/ has ${entries} entries (max 993)`);
  if (bytes > 50331648) found.push(`dossier cap: game/ is ${bytes} bytes (max 50331648)`);
  if (!existsSync(join(gameDir, 'index.html'))) found.push('dossier: game/index.html is missing');
  return found;
}
