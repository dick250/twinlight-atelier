// Twinlight Atelier — dossier builder for make.fun.
// Copies the playable game and its screenshots into the output
// directory, then asks the vendored kit to assemble dossier.json
// under this bounty's caps. Node stdlib only; run with:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`twinlight-atelier: ${message}`);
  process.exit(1);
}

function copyTree(from: string, to: string, label: string): void {
  if (!existsSync(from)) fail(`missing ${label} directory at ${from}`);
  cpSync(from, to, { recursive: true });
  console.log(`copied ${label}/ -> ${to}`);
}

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

  mkdirSync(outDir, { recursive: true });
  copyTree(join(here, 'game'), join(outDir, 'game'), 'game');
  copyTree(join(here, 'screenshots'), join(outDir, 'screenshots'), 'screenshots');

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(here, CAPS);
  } catch (err) {
    fail(`dossier build failed: ${err instanceof Error ? err.message : String(err)}`);
  }
  const dossierPath = join(outDir, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  console.log(`wrote ${dossierPath} (${dossier.byteLength} bytes)`);
}

main();
