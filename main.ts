// Gobble Getaway's hand-in program (Node 22, standard library only). The game itself is the
// static site in game/ (index.html, styles.css and the ES modules under game/src/, no library,
// no network); this program copies game/ and screenshots/ to the output directory and writes
// dossier.json, the summary the judge reads, with the kit's vendored make.fun library.
//
// Play it locally:   node serve.ts            (then open http://localhost:8080)
// Hand it in locally: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repositoryRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Copy one of the repository's folders into the output directory, replacing any earlier copy. */
function handInFolder(name: string): void {
  const from = join(repositoryRoot, name);
  const to = join(outputDir, name);
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
handInFolder('game');
handInFolder('screenshots');

// The gate's own caps: at most 4 screenshots of 256 KiB each, 993 files and 48 MiB under game/,
// paths of at most 1000 bytes, and a dossier text of 160 KiB.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
