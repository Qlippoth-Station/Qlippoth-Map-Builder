// Types for palette-core.mjs (plain JavaScript so Node runs it without a build step).

export interface RgbaImage {
  width: number;
  height: number;
  data: Uint8Array | Uint8ClampedArray;
}

export interface PaletteSource {
  /** Every file under a folder of Resources, as paths relative to Resources with "/". */
  list(dir: string): Promise<string[]>;
  has(path: string): boolean;
  /** File size in bytes, when known (used to pick the smallest station map). */
  size?(path: string): number | undefined;
  text(path: string): Promise<string | null>;
  image(path: string): Promise<RgbaImage | null>;
}

export interface Credit {
  source: string;
  license?: string;
  copyright?: string;
}

export interface BuiltPalette {
  palette: {
    version: number;
    iconSize: number;
    atlasColumns: number;
    items: unknown[];
    migrations: Record<string, string | null>;
    spawnerCarrier: string | null;
    station: StationProfile | null;
  };
  atlas: { width: number; height: number; data: Uint8Array };
  credits: Credit[];
  unreadable: string[];
  /** Prototypes that were left out or read only in part, with why. */
  warnings: string[];
}

/** How the codebase's own station maps are set up; new stations are written the same way. */
export interface StationProfile {
  /** The gameMap prototype it was taken from. */
  gameMap: string;
  stationProto: string | null;
  emergencyShuttlePath: string | null;
  namePrefix: string | null;
  engineVersion: string | null;
  /** Components on that map's station grid, in file order; null when the map could not be read. */
  gridComponents: string[] | null;
}

export const ICON: number;
export const PALETTE_VERSION: number;

export function buildPalette(
  source: PaletteSource,
  YAML: { parse(text: string, options?: object): unknown },
  progress?: (stage: string, done: number, total: number) => void
): Promise<BuiltPalette>;
