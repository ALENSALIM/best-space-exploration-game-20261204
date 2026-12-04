// main.ts — the entrypoint (program/v1). Copies game/ and screenshots/ from
// this repository into the output directory and writes dossier.json with
// buildDossier from vendor/makefun-game.ts. Node 22, standard library only.
//
// The grader runs it twice; both runs must write the same bytes. It never
// deletes its own output folder — it clears only the files inside it —
// because the grader runs as sandbox user 65534.
import { buildDossier } from './vendor/makefun-game.ts';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

function clearInside(dir) {
  // Remove the contents of dir, never dir itself.
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    return;
  }
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTree(src, dest) {
  // cpSync copies files and directories in a stable order; the bytes of the
  // copied files are identical on every run, so the output is deterministic.
  cpSync(src, dest, { recursive: true, dereference: false });
}

function main() {
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');

  if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) {
    throw new Error('game/ is missing from the repository');
  }
  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
    throw new Error('screenshots/ is missing from the repository');
  }

  clearInside(outDir);
  copyTree(gameDir, join(outDir, 'game'));
  copyTree(shotsDir, join(outDir, 'screenshots'));

  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`wrote ${outDir}/dossier.json (${dossier.length} bytes)`);
}

main();
