import type { GeoJsonObject } from "geojson";

export type GameSlug = "subnautica" | "below-zero";

export const GAMES: { slug: GameSlug; label: string }[] = [
  { slug: "subnautica", label: "Subnautica" },
  { slug: "below-zero", label: "Below Zero" },
];

/** A single map marker (point of interest). */
export interface Poi {
  id: number;
  title: string;
  lat: number;
  lng: number;
  categoryId: number;
  groupId: number;
  regionId: number | null;
  description: string | null;
  /** In-game world coordinates [x, y(depth), z] parsed from the description, if present. */
  coords: [number, number, number] | null;
  itemsOfInterest: string[];
  /** Ids of related POIs referenced in the description. */
  related: number[];
  media: { url: string; title: string | null }[];
}

export interface Category {
  id: number;
  title: string;
  icon: string;
  order: number;
  count: number;
}

export interface Group {
  id: number;
  title: string;
  color: string;
  order: number;
  categories: Category[];
}

export interface CategoriesData {
  groups: Group[];
}

export interface Region {
  id: number;
  title: string;
  subtitle: string | null;
  parentId: number | null;
  geojson: GeoJsonObject | null;
}

/** Encyclopedia-style enrichment for a biome/region (sourced from subnauticamap.io / wiki). */
export interface BiomeInfo {
  title: string;
  depthRange: string | null;
  harvestingNodes: string[];
  pointsOfInterest: string[];
  wikiUrl: string | null;
  image: string | null;
  blurb: string | null;
}

/** Keyed by normalized (lowercased) region title. */
export type BiomeInfoMap = Record<string, BiomeInfo>;

/** Encyclopedia-style enrichment for a craftable item / resource / creature. */
export interface ItemInfo {
  /** Normalized display name (see normKey in entityKb). */
  key: string;
  displayName: string;
  /** "item" | "mineral" | "flora" | "fauna" | "resource" … free-form label for display. */
  kind: string | null;
  blurb: string | null;
  image: string | null;
  wikiUrl: string | null;
}

/** Keyed by normalized item/resource name. */
export type ItemInfoMap = Record<string, ItemInfo>;

/** A robust linear fit `value = m * input + b`. */
export interface AxisFit {
  m: number;
  b: number;
}

/** Affine map from map lat/lng to in-game surface coordinates (x east/west, z north/south). */
export interface CoordTransform {
  x: AxisFit; // x = m * lng + b
  z: AxisFit; // z = m * lat + b
}

/** Precomputed polygon geometry for a biome, for hit-testing + label placement. */
export interface BiomeGeo {
  id: number;
  title: string;
  /** Outer rings as [lng, lat] (GeoJSON order), union of all polygons. */
  rings: [number, number][][];
  /** [minLng, minLat, maxLng, maxLat] */
  bbox: [number, number, number, number];
  /** Label anchor as [lat, lng] (Leaflet order). */
  centroid: [number, number];
}

export interface ResourceEntry {
  id: number;
  name: string;
  type: string;
  obtainedFrom: string[];
  regionIds: number[];
}

export interface ResourcesData {
  biological: ResourceEntry[];
  mineral: ResourceEntry[];
  fauna: ResourceEntry[];
  byId: Record<string, ResourceEntry>;
}

export interface TileSet {
  key: string;
  label: string;
  url: string;
  minZoom: number;
  maxZoom: number;
}

export interface GameMapConfig {
  label: string;
  startLat: number;
  startLng: number;
  initialZoom: number;
  tileSets: TileSet[];
  tileBoundsPerZoom: Record<string, { xmin: number; xmax: number; ymin: number; ymax: number }>;
  maxBounds: [[number, number], [number, number]];
}

export interface MapConfig {
  tileSize: number;
  minZoom: number;
  maxZoom: number;
  games: Record<GameSlug, GameMapConfig>;
}

export interface RecipeIngredient {
  item: string;
  displayName: string;
  amount: number;
}

export interface Recipe {
  displayName: string;
  craftAmount: number;
  ingredients: RecipeIngredient[];
  linkedItems: string[];
}

export type Recipes = Record<string, Recipe>;

export interface Item {
  id: string;
  displayName: string;
  techGroup: string | null;
  techCategory: string | null;
  craftable: boolean;
  isBlueprint: boolean;
}

export type UnlockMethod = "fragments" | "databox" | "story" | "other";

export interface Blueprint {
  name: string;
  itemId: string | null;
  station: string | null;
  tab: string[];
  unlockMethod: UnlockMethod;
  fragmentsRequired: number | null;
  fragmentBiomes: string[];
  databoxLocations: string[];
  recipe: RecipeIngredient[] | null;
  /** mapgenie POI ids (current game) that correspond to this blueprint's fragments / databoxes. */
  mapLocationIds: number[];
}

export interface ProgressionStage {
  stage: string;
  depthBand: string;
  goals: string[];
  keyBlueprints: string[];
}

/** Everything needed to render one game's map. */
export interface GameData {
  pois: Poi[];
  categories: CategoriesData;
  regions: Region[];
  resources: ResourcesData | null;
  biomeInfo: BiomeInfoMap;
}

/** Game-agnostic semantic data (vanilla-focused). */
export interface SemanticData {
  recipes: Recipes;
  items: Item[];
  blueprints: Blueprint[];
  progression: ProgressionStage[];
  /** Wiki-sourced blurb / photo per item or resource (best-effort, may be empty). */
  itemInfo: ItemInfoMap;
}
