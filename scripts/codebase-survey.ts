// Tries the editor against other SS14 codebases: builds each one's palette from its Resources folder, then imports
// and exports every map directly under Resources/Maps without edits (the output must equal the file).
//
//   npm run test:codebases -- <game checkout> [<game checkout> ...]
//
// A checkout only needs Resources/Prototypes, Resources/Locale/en-US, Resources/migration.yml, the meta.json files
// under Resources/Textures and Resources/Maps/*.yml (sprites are not read, so the palette has no icons).

import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { buildPalette } from "../src/palette-core.mjs";
import { createPalette } from "../src/palette";
import { cellKey, createDocument } from "../src/document";
import { exportStation } from "../src/station/export";
import { gameMapYaml } from "../src/station/gamemap";
import { parseMapFile } from "../src/station/mapfile";
import { importStation } from "../src/station/import";

const games = process.argv.slice(2).filter((arg) => arg !== "--");
if (!games.length) {
  console.error("Usage: npm run test:codebases -- <game checkout> [...]");
  process.exit(1);
}

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]));
}

let failures = 0;
for (const game of games) {
  const resources = path.resolve(game, "Resources");
  const files = walk(resources).map((file) => path.relative(resources, file).split(path.sep).join("/")).sort();
  const set = new Set(files);
  console.log(`\n== ${path.basename(path.resolve(game))}`);
  let built;
  try {
    built = await buildPalette(
      {
        list: async (dir: string) => files.filter((file) => file.startsWith(`${dir}/`)),
        has: (file: string) => set.has(file),
        size: (file: string) => (set.has(file) ? fs.statSync(path.join(resources, file)).size : undefined),
        text: async (file: string) => (set.has(file) ? fs.readFileSync(path.join(resources, file), "utf8") : null),
        image: async () => null,
      },
      YAML
    );
  } catch (error) {
    failures++;
    console.log(`FAIL  palette: ${(error as Error).stack}`);
    continue;
  }
  const items = built.palette.items as { layer: string }[];
  const count = (layer: string) => items.filter((item) => item.layer === layer).length;
  console.log(`ok    palette: ${count("floor")} tiles, ${count("structure")} structures, ${count("object")} objects`);
  if (built.unreadable.length) console.log(`      skipped ${built.unreadable.length} file(s): ${built.unreadable.slice(0, 5).join(", ")}${built.unreadable.length > 5 ? ", …" : ""}`);
  if (built.warnings?.length) console.log(`      ${built.warnings.length} warning(s): ${built.warnings.slice(0, 5).join(" | ")}`);
  const palette = createPalette(built.palette, "", null as unknown as HTMLImageElement);
  const station = built.palette.station;
  console.log(
    station
      ? `      new stations follow ${station.gameMap}: ${station.stationProto}, shuttle ${station.emergencyShuttlePath ?? "none"}, prefix ${station.namePrefix ?? "none"}, engine ${station.engineVersion ?? "?"}, ${station.gridComponents?.length ?? "?"} grid components`
      : "      no station profile (built-in template)"
  );

  // A new station written for this codebase: only grid components its own stations carry, and it reads back.
  const fresh = createDocument("station", "Survey Station", 6, 5);
  const floor = (built.palette.items as { id: string; layer: string }[]).find((item) => item.layer === "floor")!.id;
  for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) fresh.layers.floor.set(cellKey(x, y), { kind: "fixed", id: floor });
  const freshText = exportStation(fresh, palette).text;
  const freshFile = parseMapFile(freshText);
  const gridLines = freshFile.lines.slice(freshFile.byUid.get(freshFile.grids[0].uid)!.start, freshFile.byUid.get(freshFile.grids[0].uid)!.end);
  const written = gridLines.filter((line) => line.startsWith("    - type: ")).map((line) => line.slice(12));
  const unknown = station?.gridComponents ? written.filter((type) => !["MetaData", "Transform"].includes(type) && !station.gridComponents!.includes(type)) : [];
  const ok = freshFile.grids[0].tiles.size === 30 && unknown.length === 0;
  if (!ok) failures++;
  console.log(`${ok ? "ok  " : "FAIL"}  new station: ${freshFile.grids[0].tiles.size} tiles, ${written.length} grid components${unknown.length ? `, not in this codebase: ${unknown.join(", ")}` : ""}`);
  if (process.env.SHOW_GAMEMAP) console.log(gameMapYaml(fresh, palette, "/Maps/survey.yml"));

  const mapsDir = path.join(resources, "Maps");
  const maps = fs.existsSync(mapsDir) ? fs.readdirSync(mapsDir).filter((name) => name.endsWith(".yml")).sort() : [];
  let passed = 0;
  for (const name of maps) {
    const text = fs.readFileSync(path.join(mapsDir, name), "utf8");
    try {
      const doc = importStation(text, palette, name);
      const output = exportStation(doc, palette).text;
      if (output === text) {
        passed++;
        continue;
      }
      const [a, b] = [text.split("\n"), output.split("\n")];
      const line = a.findIndex((value, i) => value !== b[i]);
      console.log(`FAIL  ${name}: changed at line ${line + 1}: ${JSON.stringify(a[line])} vs ${JSON.stringify(b[line])}`);
    } catch (error) {
      console.log(`FAIL  ${name}: ${(error as Error).message}`);
    }
    failures++;
  }
  console.log(`${passed === maps.length ? "ok  " : "    "}  maps: ${passed} / ${maps.length} unchanged round trip`);
}
console.log(failures ? `\n${failures} failure(s)` : "\nAll codebases passed");
process.exit(failures ? 1 : 0);
