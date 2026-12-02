// Sunpetal Garden — make.fun program/v1 entrypoint.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit's buildDossier, so the
// sealed scorer can check the game exactly as it was handed in.
//
// Output goes to MAKEFUN_OUTPUT_DIR when set (the grader's /output), and to
// a local "out" directory only when it is unset. The repository is never
// written to: the grader mounts it read-only.

import { buildDossier } from "./vendor/makefun-game.ts";
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = dirname(fileURLToPath(import.meta.url));
// A relative MAKEFUN_OUTPUT_DIR is resolved against the working directory,
// so a local run from the repository root lands in ./out as expected.
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function copyTree(name: string): void {
  const src = join(repoRoot, name);
  const dst = join(outDir, name);
  if (!existsSync(src)) {
    console.log("sunpetal: no " + name + "/ in repository, skipping");
    return;
  }
  rmSync(dst, { recursive: true, force: true });
  cpSync(src, dst, { recursive: true });
  console.log("sunpetal: copied " + name + "/ to output");
}

function main(): void {
  mkdirSync(outDir, { recursive: true });
  copyTree("game");
  copyTree("screenshots");
  try {
    const dossier = buildDossier(outDir, dossierCaps);
    writeFileSync(join(outDir, "dossier.json"), dossier);
    console.log("sunpetal: wrote dossier.json (" + dossier.length + " bytes)");
  } catch (err) {
    console.log("sunpetal: dossier build failed: " + String(err));
  }
}

try {
  main();
} catch (err) {
  console.log("sunpetal: entrypoint failed: " + String(err));
}
