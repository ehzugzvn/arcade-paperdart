// main.ts — hands the game in: copies game/ and screenshots/ to the output
// directory and writes dossier.json with buildDossier from the vendored kit
// library. Node 22, standard library only, erasable TypeScript.
import { mkdirSync, cpSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const repo = new URL('.', import.meta.url).pathname;

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  mkdirSync(out, { recursive: true });
  cpSync(join(repo, 'game'), join(out, 'game'), { recursive: true });
  cpSync(join(repo, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(err.message);
    console.error('Refused: dossier could not be built —');
    console.error(`  - limit: ${err.limit ?? 'input at fault'}`);
    process.exit(1);
  }
  throw err;
}
