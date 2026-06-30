"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import { db, type BpState, type PoiState } from "./db";
import type { GameSlug } from "./types";

/** Set of poiIds the user has marked found, for a game. Live-updates. */
export function useFoundSet(game: GameSlug): Set<number> {
  const rows = useLiveQuery(
    () => db.poiState.where("game").equals(game).toArray(),
    [game],
    [] as PoiState[],
  );
  return useMemo(
    () => new Set((rows ?? []).filter((r) => r.found).map((r) => r.poiId)),
    [rows],
  );
}

export function usePoiState(game: GameSlug, poiId: number | null): PoiState | undefined {
  return useLiveQuery(
    () => (poiId == null ? undefined : db.poiState.get(`${game}:${poiId}`)),
    [game, poiId],
  );
}

export function useBlueprintStates(): Map<string, BpState> {
  const rows = useLiveQuery(() => db.bpState.toArray(), [], [] as BpState[]);
  return useMemo(() => new Map((rows ?? []).map((r) => [r.name, r])), [rows]);
}

/** Found-count per category for the active game. */
export function useFoundByCategory(game: GameSlug, poiToCategory: Map<number, number>) {
  const rows = useLiveQuery(
    () => db.poiState.where("game").equals(game).toArray(),
    [game],
    [] as PoiState[],
  );
  return useMemo(() => {
    const counts = new Map<number, number>();
    for (const r of rows ?? []) {
      if (!r.found) continue;
      const cat = poiToCategory.get(r.poiId);
      if (cat == null) continue;
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return counts;
  }, [rows, poiToCategory]);
}
