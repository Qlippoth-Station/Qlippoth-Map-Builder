# Qlippoth Map Builder

A browser-based, visual editor for [Qlippoth Station](https://github.com/Qlippoth-Station/Qlippoth-station-14) maps.
Contributors paint maps cell by cell with real game sprites, then save them as files the game reads.

**▶ Open the editor: <https://qlippoth-station.github.io/Qlippoth-Map-Builder/>** (nothing to install; it runs in the
browser).

The editor has two modes, switched in the top bar. Both share the same tools, palette and shortcuts:

| Mode | For | Saves |
|---|---|---|
| **Domain** | Rift domains and templates for the Q-Gate | `.domain.json` |
| **Station** | Station maps and station parts (departments) | the game's own map `.yml` |

Each mode keeps its own document, undo history and autosave, so switching never loses work.

Everything runs in the browser. Nothing is uploaded anywhere; work is autosaved in your own browser and shared as files.

## Using it

New to the tool? The [user guide](docs/user-guide.md) explains everything step by step, without any programming:
making a map, saving and opening, Add, modules, and getting a station into the game.

1. Pick a mode, then a layer (Floor, Structure, Object, and Marker in domain mode).
2. Pick an item from the palette on the right.
3. Choose an **action** (Brush, Erase, Select) and a **shape** (Single, Rectangle, Fill); every action works with every shape.
   Right click picks what is under the cursor.
   In station mode the Structure and Object layers hold a stack per cell, like the game: painting adds the item on
   top, erasing clears the cell. Right click shows everything in a cell in the *Cell* panel, where single items can be
   turned or removed. **T** / **Shift+T** turns what the brush places, or the selection, a quarter turn.
4. **Select** cells, then drag them (or use the arrow keys) to move them. While something is selected, Brush and Erase
   only touch the selection; the *Selection* panel fills or erases it in one go.
5. **Add** brings another file of the same mode into the current map, ready to move into place. Build departments or
   rooms one by one and put them together this way. A domain can't be added to a station, or the other way round.
6. Domains: place at least one **Entry** and one **Qlippoth spot** marker, and choose how players are spread over
   the entries (*Random*, *Order* or *Cohort*). The *Checks* panel lists anything that is missing.
7. **Save** downloads the file: a `.domain.json` for domains, a game map `.yml` for stations. **Open** takes either
   kind of file and switches to its mode, including the game's own map files (`Resources/Maps/*.yml`).

**Undo** / **Redo** (Ctrl+Z / Ctrl+Y) step through changes. **Reset**, after them, clears the whole map (every layer,
placed modules and room slots; name and size stay) as one undo step. Both side panels can be dragged wider from their
inner edge (their default width is the narrowest; double-click the edge to go back), and the widths are remembered in
the browser. The **Guide** tour closes from the **×** in its top right corner or with **Esc**.

### Station maps

Opening a game map and saving it without edits gives back the same file, byte for byte. The editor shows the main
grid's tiles and the entities standing on it; everything else (other grids, decals, contents of lockers, device
links and other component data) is kept and written back. Edits change only what they touch:

- moved or turned entities get new Transform lines, removed entities go together with what is inside them;
- new entities are written with just their prototype and Transform, like the game's spawn menu places them;
- when tiles change, the grid's chunks and atmosphere are rewritten: existing tiles keep their gas mixture, new tiles
  get standard air, so the station does not open as vacuum.

### Modules and projects

The **Modules** tab next to the palette keeps a library of map parts per mode (stored in the browser):

- **Save selection** stores the selected cells as a module (a station module is a normal game map `.yml`, so it can be
  exported and tested in the game on its own; a domain module is a `.domain.json`). Saving under an existing name
  makes a new version.
- **Place** brings a module in like Add: move it, turn it with **T**, place it with **Enter**. The map remembers
  where each module was placed and how it was turned.
- When a module has a newer version, **Update** replaces every placed copy (its footprint is cleared on all layers
  and the new version is written, turned as before), as one undo step.
- Station checks look at where placed modules meet the rest: doors on a module's edge that open into a wall or space,
  and edge floor open to space.
- **Save project** downloads a `.project.zip` with `project.yml` (map, modules, placements), the map and every module
  of the mode; **Open project** reads it back (modules join the library as new versions).

### Randomness

The **Random** tab keeps random sets per mode (in the browser) and, for stations, random room slots:

- A **random set** is a list of tiles or entities with weights. **Use** makes it the brush: every painted cell gets
  one entry, picked by weight, so the map shows exactly what you get. On a station's Structure and Object layers a
  set can instead be left to the game (**Game picks every round**): the map gets one `RandomSpawner` entity with the
  set (weights become repeated entries) and a spawn chance, and the game picks what spawns there each round. Such
  spawners show the set's first entry with a die badge.
- A **room slot** is an area of the station (made from the selection) the game fills with one of several rooms at
  round start, using its `RoomFill` system. Rooms are modules of the slot's exact size, ticked in the slot's list.
  Saving and testing show what is painted in the slot now; the export package adds the rooms: an atlas map under
  `Resources/Maps/Dungeon/`, `dungeonRoom` prototypes with a tag per slot, and a room marker entity at the middle of
  each slot.

### Codebases

The palette (ids, names, sprites, layers) comes from one game codebase, shown in the status bar. **Codebase** switches
between:

- **Qlippoth Station** (default) and the other codebases listed in `codebases.json`: CI builds their palettes with
  the site (`npm run codebases`, sparse clones of each repository).
- **Any public SS14 fork on GitHub**: paste its link and the editor builds the palette in the browser, reading the
  repository's `Resources` folder from GitHub (a few API requests plus the files themselves; a minute or two). The
  result is kept in the browser.

The palette builder is shared: `src/palette-core.mjs` runs in Node for CI and in a Web Worker for GitHub links.
Maps keep prototype ids, so a map made with one codebase lists unknown ids in another; project files record the
codebase they were made with. Before switching, **Use…** lists what the palette loses and gains; next to **Use** there
is **Use … and reset the map**, which clears the open map first (the page reloads on a switch, so that clearing cannot
be undone).

#### Works with other forks

Forks differ, so the editor adapts to the codebase instead of assuming Qlippoth's:

- **Prototypes in shapes the builder does not expect** (a field of the wrong type, a fork's own YAML tags) are left
  out or read in part, and listed after the build; one odd prototype never stops the whole palette. Upstream's
  `!type:CreateVariants` entries are expanded into their variants like the game does.
- **New stations** are written like the codebase's own: the palette records a station profile from the smallest
  station map in its map pools (the components its station grids carry, its engine version, station prototype,
  emergency shuttle and name prefix). A fork on an older engine does not get components it does not know, which
  would stop the map from loading.
- **Checks** that name an upstream entity the codebase does not have at all are skipped.
- **Map files** with a license comment above `meta:` or an `entityCount` that does not match the entities (hand-edited
  maps) are read and written back unchanged.

Tested and tuned by hand against these codebases; each one's palette builds and every one of its maps opens and
saves back unchanged:

| Codebase | Repository |
|---|---|
| Qlippoth Station | [Qlippoth-Station/Qlippoth-station-14](https://github.com/Qlippoth-Station/Qlippoth-station-14) |
| Upstream SS14 (Wizards Den) | [space-wizards/space-station-14](https://github.com/space-wizards/space-station-14) |
| Frontier | [new-frontiers-14/frontier-station-14](https://github.com/new-frontiers-14/frontier-station-14) |
| Goob Station | [Goob-Station/Goob-Station](https://github.com/Goob-Station/Goob-Station) |
| DeltaV | [DeltaV-Station/Delta-v](https://github.com/DeltaV-Station/Delta-v) |
| Corvax | [space-syndicate/space-station-14](https://github.com/space-syndicate/space-station-14) |
| Einstein Engines | [Simple-Station/Einstein-Engines](https://github.com/Simple-Station/Einstein-Engines) |
| Impstation | [impstation/imp-station-14](https://github.com/impstation/imp-station-14) |

Other forks usually work too. **If yours shows errors** (the palette does not build, a map does not open or comes
out changed, a new station does not load in your game), please
[open an issue](https://github.com/Qlippoth-Station/Qlippoth-Map-Builder/issues/new?template=add_server.yml) with the fork's link and what you
saw, and we will tune the editor for it and add it to this list.

To check a fork yourself: `npm run test:codebases -- <checkout> [<checkout> ...]` builds the palette of each game
checkout and opens and saves every map under its `Resources/Maps`.

### Draft and Exportable

Stations have two profiles, switched above the *Checks* list:

- **Draft** (default) only runs the checks every map gets: unknown ids, ids the game renamed or removed, entities
  marked Do not map. Fast, for working and quick tests in the game.
- **Exportable** adds what a playable station needs: no entities on space, no doubled anchored entities (same id and
  direction in one cell), job spawn points, late-join and observer spawn points, gravity generator, SMES, substation,
  APC, air vents and scrubbers.

### Station and Department submodes

Above the profile, stations switch between two submodes that decide which checks apply:

- **Station**: a whole station. The Exportable profile adds the station-wide checks above.
- **Department**: one department of a station, built on its own. The station-wide checks (late-join and observer
  spawns, job spawn points in general, gravity generator, SMES, substation) are left out; APCs, air vents and
  scrubbers stay, since every room needs them. Pick the department (Engineering, Medical, Science, Security, Cargo,
  Service, Command) and tick the areas the part holds (e.g. Engineering: main room, engine & power storage,
  Atmospherics, telecommunications). Each area checks what a classic SS14 station has there: the jobs' spawn points,
  lockers and vendors, and the machines the department cannot work without (chemical dispenser and ChemMaster,
  R&D server and protolathe, salvage magnet, microwave, communications console, ...). Some checks only apply once
  something else is placed (an emitter and containment once there is a singularity). Department checks run in both
  profiles; the lists were checked against the game's own station maps, which pass them.
- **Department → Custom (sandbox)**: for a new kind of department, or just drawing freely. No design checks run at
  all (no department, station-wide, lighting or module-edge checks), and nothing is marked critical, so a half-made
  idea is never buried under red errors and Export is never blocked. Only the notes about ids (unknown to the palette,
  renamed or removed by the game) stay, as plain warnings, so nothing surprises you when the map goes into the game.
  Switch to a real department, or to Station, when it is time to check the work.

Checks are listed in groups, each with its own color: in the Department submode the department's checks come first,
in the department's game color; then the station-wide groups, *Spawn points*, *Power & gravity*, *Atmosphere*,
*Lighting*, *Construction* and *Game data*, in colors kept apart from the department colors. A red **!** marks a
critical check in any group.

In the Exportable profile **Export package** downloads a `.zip` laid out like the game repository: the map under
`Resources/Maps/`, a `gameMap` prototype under `Resources/Prototypes/Maps/` (station id from the grid's
`BecomesStation`, job slots counted from the job spawn points) and a README with the steps to add it to the rotation.

### Testing in the game

**Game** links the game server's data folder (Chrome and Edge; for a development server `bin/Content.Server/data`).
The game's `loadmap` / `loadgrid` commands read from that folder and `savemap` / `savegrid` write into it, so:

1. **Export station here** writes the station's `.yml` into the folder.
2. In the game's console: `loadmap 10 /name.yml` (any unused map id), then `tp 0 0 10` as an admin ghost.
3. After changing things in the game, `savemap 10 /name.yml` writes them back; the file shows up in the dialog's list
   to **Open** (or **Add** into the current map).

The dialog shows the commands ready to copy. Other browsers use Save and copy the file into the folder by hand.

A station made from scratch is written into a template map (one station grid with the components the game's station
grids carry, a `BecomesStation` id from the name). Entities added with **Add** from another map are placed as new
entities of the same prototype and rotation; their extra data (locker contents, links) belongs to the other map.

Press `?` in the editor for all shortcuts.

## Roadmap

### Domain mode

| Stage | Contents | Status |
|---|---|---|
| 1 | Palette from game data, layered grid editor, fixed brushes, save/open, checks | ✅ |
| 2 | Tile sets and random modes (weak / default / full / chance) with roll scope (cell / group / map), seeded preview | ⏳ |
| 3 | Templates, template sets, connection points, rotate/mirror, compatibility checks | ⏳ |
| 4 | Game side: `RecipeDungeon` reads the files and resolves randomness with the same seeded RNG | ⏳ |
| 5 | Fully random domains built from the same template library | ⏳ |

### Station mode

| Phase | Contents | Status |
|---|---|---|
| 1 | Mode system (domain / station), per-mode autosave in IndexedDB | ✅ |
| 2 | Palette v2: classification by component instead of folder, markers, fills, rotation metadata, game id renames | ✅ |
| 3a | Import game map `.yml` files (fast line scanner), several entities per cell, rotation display, chunk-cached rendering, Cell panel | ✅ |
| 3b | Editing stations: turning (T), Cell panel turn/remove, turning selections; game map `.yml` export with a lossless round trip | ✅ |
| 4 | Link the server data folder: export straight to `loadmap`, import `savemap` output | ✅ |
| 5 | *Draft* / *Exportable* profiles, station checks, export package with the `gameMap` prototype | ✅ |
| 6 | Module library (departments, rooms), placed instances with updates, edge checks, project files | ✅ |
| 7 | Random sets (painted or `RandomSpawner`), random room slots (`RoomFill`) in the export package | ✅ |
| 8 | Codebase picker: served codebases (`codebases.json`, built by CI) and any public fork from its GitHub link | ✅ |

## Development

Requires Node.js 22+ and a checkout of the game repository.

```bash
npm install
npm run palette -- --game ../Qlippoth-station-14   # builds public/palette from the game files
npm run dev
```

`npm run test:roundtrip -- --game ../Qlippoth-station-14` imports and exports every station map of the game (they must
come back byte for byte) and checks an edited map. CI runs it too.

`npm run palette:coverage -- --game ../Qlippoth-station-14` reports how many of the prototypes and tiles used by the
game's station maps (`Resources/Maps/*.yml`) the palette knows. CI runs it and fails below 95% on any map.

The palette lists every tile and every non-abstract entity prototype, wherever it is under `Resources/Prototypes`.
Walls, windows, doors, grilles and girders go to the Structure layer (by their `Wall`/`Window` tags, `Door` component
or parent), everything else to the Object layer. Entities the game hides from its spawn menu are known but only shown
when searched for. Renamed ids from the game's `Resources/migration.yml` resolve to their new id.

`npm run build` type-checks and produces `dist/`.

The palette (`public/palette/`) is generated, not committed. CI checks out the game repository, rebuilds the palette
and deploys to GitHub Pages on every push to `main` and once a day. The game repository can be changed with the
`GAME_REPOSITORY` and `GAME_REF` repository variables.

### Layout

| Path | What |
|---|---|
| `src/palette-core.mjs` | Palette builder (tile and entity prototypes, inheritance, layers, flags, atlas), shared by Node and the browser |
| `scripts/build-palette.mjs` | Runs the palette builder on a checkout: `palette.json`, `atlas.png`, `credits.json` |
| `scripts/build-codebases.mjs`, `codebases.json` | Palettes of the other served codebases |
| `src/codebase/` | Codebase choice, GitHub reader and the in-browser palette worker |
| `scripts/palette-coverage.mjs` | Checks the palette against the game's station maps |
| `src/modes.ts` | Mode definitions: layers, file suffix, defaults |
| `src/document.ts` | Document model and file formats |
| `src/storage.ts` | Autosave (IndexedDB, one slot per mode) |
| `src/station/` | Game map reader (`mapfile.ts`), import, export, new-station template, station autosave |
| `src/modules.ts`, `src/project.ts` | Module library and project files |
| `src/randomsets.ts` | Random sets |
| `src/gamefolder.ts` | Linked game server data folder |
| `scripts/station-roundtrip.ts` | Round-trip test of station import/export against the game's maps |
| `src/editor.ts` | Editor state, edits, undo/redo, checks |
| `src/view.ts` | Canvas rendering, camera and tool input |
| `src/ui.ts` | Side panels and top bar |
| `docs/format.md` | File format reference |
| `docs/user-guide.md` | Step-by-step guide for people using the editor |

## Licenses

Code in this repository is MIT licensed (see [LICENSE](LICENSE)).

Sprites shown in the editor come from the game repository and keep their original licenses, mostly CC-BY-SA 3.0.
The editor's **Credits** dialog lists the source, license and copyright of every sprite used.
