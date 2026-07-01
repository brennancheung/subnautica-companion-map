import { useMemo } from "react";
import { useStore } from "@/lib/store";
import type { GameData, ItemInfo, ResourceEntry, SemanticData } from "@/lib/types";

/** Canonical key for an item/resource name. MUST stay in sync with store URL keys. */
export function normKey(s: string): string {
  return s.toLowerCase().trim().replace(/\s+/g, " ");
}

/** A reference to another entity that can be clicked through to. */
export interface EntityRef {
  key: string;
  displayName: string;
  /** Only present for ingredients ("crafted from"). */
  amount?: number;
}

/** A matching resource-catalog entry, with region ids resolved to titles. */
export interface EntityResource {
  type: string;
  obtainedFrom: string[];
  regionTitles: string[];
}

/** Precomputed knowledge-base facts for a single entity key. */
export interface EntityFacts {
  key: string;
  displayName: string;
  kind: string | null;
  info: ItemInfo | null;
  /** Ingredients this entity is crafted from. */
  craftedFrom: EntityRef[];
  /** Output items whose recipes consume this entity. */
  usedToCraft: EntityRef[];
  /** Matching resource-catalog entry (mineral / biological / fauna), if any. */
  resource: EntityResource | null;
  /** Map POI ids whose title or items-of-interest match this entity. */
  mapPoiIds: number[];
}

/** A built knowledge base: cheap O(1) lookups backed by precomputed indexes. */
export interface EntityKb {
  lookup: (key: string) => EntityFacts;
}

/** Pick the prettiest display name seen for a key across all sources. */
function bestName(existing: string | undefined, candidate: string): string {
  if (!existing) return candidate;
  // Prefer a name that has spaces / mixed case (more human) over a flat token.
  const score = (s: string) => (/\s/.test(s) ? 2 : 0) + (/[a-z]/.test(s) && /[A-Z]/.test(s) ? 1 : 0);
  return score(candidate) > score(existing) ? candidate : existing;
}

/**
 * Precompute every index once and return a knowledge base whose `lookup(key)`
 * is cheap. Safe for SSR — no leaflet / browser-only imports.
 */
export function buildEntityKb(semantic: SemanticData | null, data: GameData | null): EntityKb {
  // displayName index: key -> best pretty name found anywhere.
  const names = new Map<string, string>();
  const remember = (raw: string) => {
    const k = normKey(raw);
    if (!k) return;
    names.set(k, bestName(names.get(k), raw));
  };

  // itemInfo: already keyed by normKey, but re-key defensively.
  const infoByKey = new Map<string, ItemInfo>();
  for (const info of Object.values(semantic?.itemInfo ?? {})) {
    const k = normKey(info.displayName || info.key);
    if (!k) continue;
    infoByKey.set(k, info);
    remember(info.displayName);
  }

  // craftedFrom: recipe-output key -> its ingredient refs.
  const craftedFrom = new Map<string, EntityRef[]>();
  // usedToCraft: ingredient key -> output refs (reverse index).
  const usedToCraft = new Map<string, EntityRef[]>();

  for (const recipe of Object.values(semantic?.recipes ?? {})) {
    const outKey = normKey(recipe.displayName);
    if (!outKey) continue;
    remember(recipe.displayName);

    const ings: EntityRef[] = [];
    for (const ing of recipe.ingredients) {
      const ingKey = normKey(ing.displayName);
      if (!ingKey) continue;
      remember(ing.displayName);
      ings.push({ key: ingKey, displayName: ing.displayName, amount: ing.amount });

      // Reverse: this ingredient is used to craft the recipe's output.
      const arr = usedToCraft.get(ingKey) ?? [];
      if (!arr.some((r) => r.key === outKey)) {
        arr.push({ key: outKey, displayName: recipe.displayName });
        usedToCraft.set(ingKey, arr);
      }
    }
    // A key may appear as the output of multiple recipes; merge ingredient lists.
    const prev = craftedFrom.get(outKey);
    craftedFrom.set(outKey, prev ? [...prev, ...ings] : ings);
  }

  // resources: key -> matching ResourceEntry (first match across all buckets).
  const resourceByKey = new Map<string, ResourceEntry>();
  const regionTitleById = new Map<number, string>();
  for (const reg of data?.regions ?? []) regionTitleById.set(reg.id, reg.title);
  const res = data?.resources;
  if (res) {
    for (const r of [...res.mineral, ...res.biological, ...res.fauna]) {
      const k = normKey(r.name);
      if (!k) continue;
      if (!resourceByKey.has(k)) resourceByKey.set(k, r);
      remember(r.name);
    }
  }

  // map POIs: key -> poi ids whose title or items-of-interest match the key.
  const poiIdsByKey = new Map<string, number[]>();
  const addPoi = (raw: string, id: number) => {
    const k = normKey(raw);
    if (!k) return;
    const arr = poiIdsByKey.get(k) ?? [];
    if (!arr.includes(id)) arr.push(id);
    poiIdsByKey.set(k, arr);
  };
  for (const poi of data?.pois ?? []) {
    addPoi(poi.title, poi.id);
    remember(poi.title);
    for (const item of poi.itemsOfInterest) addPoi(item, poi.id);
  }

  function lookup(key: string): EntityFacts {
    const k = normKey(key);
    const info = infoByKey.get(k) ?? null;
    const resource = resourceByKey.get(k) ?? null;
    const displayName = info?.displayName ?? names.get(k) ?? resource?.name ?? key;
    const kind = info?.kind ?? resource?.type ?? null;

    const entityResource: EntityResource | null = resource
      ? {
          type: resource.type,
          obtainedFrom: resource.obtainedFrom,
          regionTitles: resource.regionIds
            .map((id) => regionTitleById.get(id))
            .filter((t): t is string => Boolean(t)),
        }
      : null;

    return {
      key: k,
      displayName,
      kind,
      info,
      craftedFrom: craftedFrom.get(k) ?? [],
      usedToCraft: usedToCraft.get(k) ?? [],
      resource: entityResource,
      mapPoiIds: poiIdsByKey.get(k) ?? [],
    };
  }

  return { lookup };
}

/** React hook: rebuild the knowledge base only when semantic/game data changes. */
export function useEntityKb(): EntityKb {
  const semantic = useStore((s) => s.semantic);
  const data = useStore((s) => s.data);
  return useMemo(() => buildEntityKb(semantic, data), [semantic, data]);
}
