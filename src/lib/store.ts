import { create } from "zustand";
import type {
  BiomeGeo,
  Category,
  CoordTransform,
  GameData,
  GameSlug,
  Group,
  MapConfig,
  SemanticData,
} from "./types";
import { loadGameData, loadMapConfig, loadSemantic } from "./dataLoader";
import { buildBiomeGeo, fitCoordTransform } from "./geo";

export type RightPanel = "detail" | "blueprints" | "progression" | "resources" | "biome" | "entity" | null;
export type FilterMode = "classic" | "compact";

/** Panels that are reachable as a standalone tab (no map selection backing them). */
export type TabPanel = "blueprints" | "progression" | "resources";

/** Serializable slice of navigation state that maps to/from the URL query string. */
export interface UrlState {
  game?: GameSlug;
  poi?: number;
  biome?: number;
  item?: string;
  panel?: TabPanel;
}

export interface CategoryRef {
  category: Category;
  group: Group;
}

export interface HoverInfo {
  lat: number;
  lng: number;
  x: number;
  z: number;
  biomeId: number | null;
  biomeTitle: string | null;
}

interface AppState {
  // bootstrapping
  ready: boolean;
  error: string | null;

  // global data
  mapConfig: MapConfig | null;
  semantic: SemanticData | null;

  // per-game data (cached)
  gameCache: Partial<Record<GameSlug, GameData>>;

  // active game + derived view
  game: GameSlug;
  data: GameData | null;
  categoryIndex: Map<number, CategoryRef>;
  biomeGeo: BiomeGeo[];
  coordTransform: CoordTransform | null;

  // map / filter state
  tileSet: string;
  activeCategoryIds: Set<number>;
  hideFound: boolean;
  showBiomes: boolean;
  search: string;
  filterMode: FilterMode;

  // selection / panels
  selectedPoiId: number | null;
  selectedBiomeId: number | null;
  selectedEntityKey: string | null;
  rightPanel: RightPanel;
  flyToPoiId: number | null;
  flyTarget: [number, number] | null;
  highlightLocationIds: Set<number>;
  trackedLocationIds: Set<number>;
  hoverInfo: HoverInfo | null;

  // actions
  init: () => Promise<void>;
  setGame: (game: GameSlug) => Promise<void>;
  setTileSet: (key: string) => void;
  toggleCategory: (id: number) => void;
  toggleGroup: (group: Group) => void;
  setAllCategories: (on: boolean) => void;
  setActiveCategories: (ids: number[]) => void;
  setHideFound: (v: boolean) => void;
  setShowBiomes: (v: boolean) => void;
  setSearch: (s: string) => void;
  setFilterMode: (m: FilterMode) => void;
  selectPoi: (id: number | null) => void;
  selectBiome: (id: number | null) => void;
  selectEntity: (key: string | null) => void;
  setRightPanel: (p: RightPanel) => void;
  /** Restore navigation state from the URL (used on load + browser back/forward). */
  applyUrlState: (st: UrlState) => Promise<void>;
  flyToPoi: (id: number) => void;
  consumeFlyTo: () => void;
  highlightLocations: (ids: number[]) => void;
  /** Highlight a set of POIs, force their categories visible, and pan to the first. */
  focusOnMap: (ids: number[]) => void;
  setTracked: (ids: number[], on: boolean) => void;
  clearTracked: () => void;
  setHover: (info: HoverInfo | null) => void;
}

function buildCategoryIndex(data: GameData): Map<number, CategoryRef> {
  const idx = new Map<number, CategoryRef>();
  for (const group of data.categories.groups) {
    for (const category of group.categories) {
      idx.set(category.id, { category, group });
    }
  }
  return idx;
}

function allCategoryIds(data: GameData): Set<number> {
  return new Set(data.categories.groups.flatMap((g) => g.categories.map((c) => c.id)));
}

function derive(data: GameData) {
  return {
    categoryIndex: buildCategoryIndex(data),
    biomeGeo: buildBiomeGeo(data.regions),
    coordTransform: fitCoordTransform(data.pois),
  };
}

export const useStore = create<AppState>((set, get) => ({
  ready: false,
  error: null,
  mapConfig: null,
  semantic: null,
  gameCache: {},
  game: "subnautica",
  data: null,
  categoryIndex: new Map(),
  biomeGeo: [],
  coordTransform: null,
  tileSet: "main",
  activeCategoryIds: new Set(),
  hideFound: false,
  showBiomes: true,
  search: "",
  filterMode: "compact",
  selectedPoiId: null,
  selectedBiomeId: null,
  selectedEntityKey: null,
  rightPanel: null,
  flyToPoiId: null,
  flyTarget: null,
  highlightLocationIds: new Set(),
  trackedLocationIds: new Set(),
  hoverInfo: null,

  init: async () => {
    if (get().ready) return;
    try {
      const [mapConfig, semantic, data] = await Promise.all([
        loadMapConfig(),
        loadSemantic(),
        loadGameData("subnautica"),
      ]);
      set({
        mapConfig,
        semantic,
        gameCache: { subnautica: data },
        data,
        ...derive(data),
        activeCategoryIds: new Set<number>(),
        tileSet: mapConfig.games["subnautica"].tileSets[0]?.key ?? "main",
        ready: true,
      });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : String(e), ready: true });
    }
  },

  setGame: async (game) => {
    if (get().game === game && get().data) return;
    const cached = get().gameCache[game];
    const data = cached ?? (await loadGameData(game));
    const mapConfig = get().mapConfig;
    set((s) => ({
      game,
      data,
      gameCache: { ...s.gameCache, [game]: data },
      ...derive(data),
      activeCategoryIds: new Set<number>(),
      tileSet: mapConfig?.games[game].tileSets[0]?.key ?? "main",
      selectedPoiId: null,
      selectedBiomeId: null,
      selectedEntityKey: null,
      rightPanel: null,
      highlightLocationIds: new Set(),
      trackedLocationIds: new Set(),
      hoverInfo: null,
      search: "",
    }));
  },

  setTileSet: (key) => set({ tileSet: key }),

  toggleCategory: (id) =>
    set((s) => {
      const next = new Set(s.activeCategoryIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { activeCategoryIds: next };
    }),

  toggleGroup: (group) =>
    set((s) => {
      const next = new Set(s.activeCategoryIds);
      const ids = group.categories.map((c) => c.id);
      const allOn = ids.every((id) => next.has(id));
      for (const id of ids) {
        if (allOn) next.delete(id);
        else next.add(id);
      }
      return { activeCategoryIds: next };
    }),

  setAllCategories: (on) =>
    set((s) => ({
      activeCategoryIds: on && s.data ? allCategoryIds(s.data) : new Set<number>(),
    })),

  setActiveCategories: (ids) => set({ activeCategoryIds: new Set(ids) }),

  setHideFound: (v) => set({ hideFound: v }),
  setShowBiomes: (v) => set({ showBiomes: v }),
  setSearch: (s) => set({ search: s }),
  setFilterMode: (m) => set({ filterMode: m }),

  selectPoi: (id) =>
    set({
      selectedPoiId: id,
      selectedEntityKey: null,
      rightPanel: id != null ? "detail" : get().rightPanel,
    }),

  selectBiome: (id) =>
    // Selecting a biome only updates selection + opens its panel; it never moves
    // the map. (The flyTarget mechanism is reserved for POI navigation.)
    set(
      id == null
        ? { selectedBiomeId: null }
        : { selectedBiomeId: id, selectedEntityKey: null, rightPanel: "biome" },
    ),

  selectEntity: (key) =>
    // Open the knowledge-base detail for an item/resource. Mutually exclusive with
    // poi/biome selection so the right panel shows a single coherent subject.
    set(
      key == null
        ? { selectedEntityKey: null, rightPanel: get().rightPanel === "entity" ? null : get().rightPanel }
        : { selectedEntityKey: key, selectedPoiId: null, selectedBiomeId: null, rightPanel: "entity" },
    ),

  setRightPanel: (p) => set({ rightPanel: p }),

  applyUrlState: async (st) => {
    // An absent game param means the default game (we only emit `game=below-zero`),
    // so restoring/back-navigating to a param-less URL switches back to subnautica.
    const targetGame: GameSlug = st.game ?? "subnautica";
    if (targetGame !== get().game) {
      // setGame clears all selection + resets the per-game derived view.
      await get().setGame(targetGame);
    }
    const rightPanel: RightPanel =
      st.poi != null
        ? "detail"
        : st.biome != null
          ? "biome"
          : st.item
            ? "entity"
            : st.panel ?? null;
    set({
      selectedPoiId: st.poi ?? null,
      selectedBiomeId: st.biome ?? null,
      selectedEntityKey: st.item ?? null,
      rightPanel,
      // Recenter on a restored marker so a shared/back-nav URL lands you there.
      flyToPoiId: st.poi ?? null,
    });
  },

  flyToPoi: (id) => set({ flyToPoiId: id, selectedPoiId: id, rightPanel: "detail" }),
  consumeFlyTo: () => set({ flyToPoiId: null, flyTarget: null }),

  highlightLocations: (ids) => set({ highlightLocationIds: new Set(ids) }),

  focusOnMap: (ids) =>
    set((s) => {
      if (!s.data || ids.length === 0) return { highlightLocationIds: new Set(ids) };
      const idSet = new Set(ids);
      const targets = s.data.pois.filter((p) => idSet.has(p.id));
      const cats = new Set(s.activeCategoryIds);
      for (const p of targets) cats.add(p.categoryId);
      return {
        highlightLocationIds: new Set(ids),
        activeCategoryIds: cats,
        flyToPoiId: targets[0]?.id ?? null,
      };
    }),

  setTracked: (ids, on) =>
    set((s) => {
      const next = new Set(s.trackedLocationIds);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return { trackedLocationIds: next };
    }),

  clearTracked: () => set({ trackedLocationIds: new Set() }),

  setHover: (info) => set({ hoverInfo: info }),
}));
