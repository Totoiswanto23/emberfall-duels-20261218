// Emberfall Duels hand-in: copy game/ + screenshots/ to the output dir and write the dossier.
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTreeIntoOutput(name: string): void {
  const destination = join(outputDir, name);
  rmSync(destination, { recursive: true, force: true });
  cpSync(join(repoRoot, name), destination, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTreeIntoOutput("game");
copyTreeIntoOutput("screenshots");
const dossierBytes = buildDossier(repoRoot, CAPS);
writeFileSync(join(outputDir, "dossier.json"), dossierBytes);
console.log(`Emberfall Duels: wrote game/, screenshots/ and dossier.json (${dossierBytes.length} bytes) to ${outputDir}`);
