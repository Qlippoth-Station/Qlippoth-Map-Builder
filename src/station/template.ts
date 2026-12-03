// The map a brand-new station is written into: a map entity and one empty station grid, with the components the
// game's own station grids carry (taken from Resources/Maps/reach.yml, data removed), less those the codebase's own
// station maps do not carry. Tiles, atmosphere and entities are filled in by the exporter.

import type { StationProfile } from "../palette-core.mjs";

/** Station id for BecomesStation and the gameMap prototype: letters and digits of the name, PascalCase. */
export function stationId(name: string): string {
  const words = name.match(/[A-Za-z0-9]+/g) ?? [];
  const id = words.map((word) => word[0].toUpperCase() + word.slice(1)).join("");
  return /^[A-Za-z]/.test(id) ? id : `Station${id}`;
}

/** YAML scalar safe for a single line (quoted when it could be read as something else). */
export function yamlScalar(value: string): string {
  return /^[A-Za-z0-9 _.\-()]+$/.test(value) && !/^[\s\-]|\s$/.test(value) ? value : `'${value.replaceAll("'", "''")}'`;
}

/**
 * Station grid components of the template, each with the lines written under it. A codebase's own station map
 * (its palette's station profile) decides which of them are written: a fork on an older engine does not know the
 * newer ones, and the game refuses a map with a component it does not know.
 */
const GRID_COMPONENTS: [type: string, lines: string[]][] = [
  ["MapGrid", ["      chunks: {}"]],
  ["Broadphase", []],
  ["Physics", ["      bodyStatus: InAir", "      angularDamping: 0.05", "      linearDamping: 0.05", "      fixedRotation: False", "      bodyType: Dynamic"]],
  ["Fixtures", ["      fixtures: {}"]],
  ["BecomesStation", []],
  ["OccluderTree", []],
  ["Shuttle", ["      dampingModifier: 0.25"]],
  ["GridPathfinding", []],
  ["Gravity", ["      gravityShakeSound: !type:SoundPathSpecifier", "        path: /Audio/Effects/alert.ogg"]],
  ["DecalGrid", ["      chunkCollection:", "        version: 2", "        nodes: []"]],
  [
    "GridAtmosphere",
    [
      "      version: 2",
      "      data:",
      "        tiles: {}",
      "        uniqueMixes:",
      "        - volume: 2500",
      "          immutable: True",
      "          moles: {}",
      "        - volume: 2500",
      "          temperature: 293.15",
      "          moles:",
      "            Oxygen: 21.824879",
      "            Nitrogen: 82.10312",
      "        chunkSize: 4",
    ],
  ],
  ["GasTileOverlay", []],
  ["RadiationGridResistance", []],
  ["SpreaderGrid", []],
  ["ImplicitRoof", []],
  ["ExplosionAirtightGrid", []],
  ["TileHistory", ["      chunkHistory: {}"]],
];

/** The editor needs these to write a station, whatever the codebase's maps carry. */
const REQUIRED_GRID_COMPONENTS = new Set(["MapGrid", "BecomesStation", "GridAtmosphere"]);

const DEFAULT_ENGINE_VERSION = "272.0.0";

/** Only the version number (e.g. "296.0.0"); anything else in the field is not copied into a new file. */
function engineVersion(profile: StationProfile | null | undefined): string {
  const version = profile?.engineVersion?.trim();
  return version && /^[0-9][0-9A-Za-z.+-]*$/.test(version) ? version : DEFAULT_ENGINE_VERSION;
}

export function newStationText(name: string, profile?: StationProfile | null): string {
  const known = profile?.gridComponents ? new Set(profile.gridComponents) : null;
  const components = GRID_COMPONENTS.filter(([type]) => !known || known.has(type) || REQUIRED_GRID_COMPONENTS.has(type));
  return [
    "meta:",
    "  format: 7",
    "  category: Map",
    `  engineVersion: ${engineVersion(profile)}`,
    '  forkId: ""',
    '  forkVersion: ""',
    "  time: 01/01/2026 00:00:00",
    "  entityCount: 2",
    "maps:",
    "- 1",
    "grids:",
    "- 2",
    "orphans: []",
    "nullspace: []",
    "tilemap:",
    "  0: Space",
    "entities:",
    '- proto: ""',
    "  entities:",
    "  - uid: 1",
    "    components:",
    "    - type: MetaData",
    "    - type: Transform",
    "    - type: Map",
    "      mapPaused: True",
    "    - type: GridTree",
    "    - type: Broadphase",
    "    - type: OccluderTree",
    "  - uid: 2",
    "    components:",
    "    - type: MetaData",
    `      name: ${yamlScalar(name)}`,
    "    - type: Transform",
    "      parent: 1",
    ...components.flatMap(([type, lines]) => [`    - type: ${type}`, ...(type === "BecomesStation" ? [`      id: ${stationId(name)}`] : lines)]),
    "...",
    "",
  ].join("\n");
}

/**
 * A dungeon room atlas: one entity that is both the map and its grid (the game's DungeonSystem reads the grid from
 * the map entity), like Resources/Maps/Dungeon/*.yml. Rooms are laid out on it side by side.
 */
export function newAtlasText(profile?: StationProfile | null): string {
  return [
    "meta:",
    "  format: 7",
    "  category: Map",
    `  engineVersion: ${engineVersion(profile)}`,
    '  forkId: ""',
    '  forkVersion: ""',
    "  time: 01/01/2026 00:00:00",
    "  entityCount: 1",
    "maps:",
    "- 1",
    "grids:",
    "- 1",
    "orphans: []",
    "nullspace: []",
    "tilemap:",
    "  0: Space",
    "entities:",
    '- proto: ""',
    "  entities:",
    "  - uid: 1",
    "    components:",
    "    - type: MetaData",
    "    - type: Transform",
    "    - type: Map",
    "      mapPaused: True",
    "    - type: GridTree",
    "    - type: Broadphase",
    "    - type: OccluderTree",
    "    - type: MapGrid",
    "      chunks: {}",
    "    - type: Gravity",
    "      gravityShakeSound: !type:SoundPathSpecifier",
    "        path: /Audio/Effects/alert.ogg",
    "    - type: DecalGrid",
    "      chunkCollection:",
    "        version: 2",
    "        nodes: []",
    "    - type: SpreaderGrid",
    "    - type: GridPathfinding",
    "    - type: RadiationGridResistance",
    "...",
    "",
  ].join("\n");
}
