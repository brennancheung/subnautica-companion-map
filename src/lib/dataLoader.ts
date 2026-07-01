import type {
  BiomeInfoMap,
  Blueprint,
  CategoriesData,
  GameData,
  GameSlug,
  Item,
  ItemInfoMap,
  MapConfig,
  Poi,
  ProgressionStage,
  Recipes,
  Region,
  ResourcesData,
  SemanticData,
} from "./types";

async function fetchJson<T>(path: string, fallback?: T): Promise<T> {
  const res = await fetch(path, { cache: "force-cache" });
  if (!res.ok) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Failed to load ${path}: ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function loadMapConfig(): Promise<MapConfig> {
  return fetchJson<MapConfig>("/data/map-config.json");
}

export async function loadSemantic(): Promise<SemanticData> {
  const [recipes, items, blueprints, progression, itemInfo] = await Promise.all([
    fetchJson<Recipes>("/data/recipes.json", {}),
    fetchJson<Item[]>("/data/items.json", []),
    fetchJson<Blueprint[]>("/data/blueprints.json", []),
    fetchJson<ProgressionStage[]>("/data/progression.json", []),
    fetchJson<ItemInfoMap>("/data/item-info.json", {}),
  ]);
  return { recipes, items, blueprints, progression, itemInfo };
}

export async function loadGameData(game: GameSlug): Promise<GameData> {
  const base = `/data/${game}`;
  const [pois, categories, regions, resources, biomeInfo] = await Promise.all([
    fetchJson<Poi[]>(`${base}/pois.json`),
    fetchJson<CategoriesData>(`${base}/categories.json`),
    fetchJson<Region[]>(`${base}/regions.json`, []),
    fetchJson<ResourcesData | null>(`${base}/resources.json`, null),
    fetchJson<BiomeInfoMap>(`${base}/biome-info.json`, {}),
  ]);
  return { pois, categories, regions, resources, biomeInfo };
}
