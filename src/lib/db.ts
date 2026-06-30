import Dexie, { type Table } from "dexie";
import type { GameSlug } from "./types";

export interface PoiState {
  /** `${game}:${poiId}` */
  key: string;
  game: GameSlug;
  poiId: number;
  /** Collected / cleared / visited — the user checked it off. */
  found: boolean;
  note?: string;
  ts: number;
}

export interface BpState {
  /** Blueprint name (unique). */
  name: string;
  unlocked: boolean;
  built: boolean;
  ts: number;
}

export interface ProgressEnvelope {
  app: "subnautica-companion";
  schema: 1;
  exportedAt: string;
  poiState: PoiState[];
  bpState: BpState[];
}

class CompanionDB extends Dexie {
  poiState!: Table<PoiState, string>;
  bpState!: Table<BpState, string>;

  constructor() {
    super("subnautica-companion");
    this.version(1).stores({
      poiState: "key, game, found",
      bpState: "name, unlocked, built",
    });
  }
}

export const db = new CompanionDB();

export const poiKey = (game: GameSlug, poiId: number) => `${game}:${poiId}`;

export async function togglePoiFound(game: GameSlug, poiId: number): Promise<boolean> {
  const key = poiKey(game, poiId);
  return db.transaction("rw", db.poiState, async () => {
    const existing = await db.poiState.get(key);
    const found = !existing?.found;
    await db.poiState.put({ key, game, poiId, found, note: existing?.note, ts: Date.now() });
    return found;
  });
}

export async function setPoiNote(game: GameSlug, poiId: number, note: string): Promise<void> {
  const key = poiKey(game, poiId);
  await db.transaction("rw", db.poiState, async () => {
    const existing = await db.poiState.get(key);
    await db.poiState.put({
      key,
      game,
      poiId,
      found: existing?.found ?? false,
      note: note.trim() || undefined,
      ts: Date.now(),
    });
  });
}

export async function setBlueprintState(
  name: string,
  patch: Partial<Pick<BpState, "unlocked" | "built">>,
): Promise<void> {
  await db.transaction("rw", db.bpState, async () => {
    const existing = await db.bpState.get(name);
    await db.bpState.put({
      name,
      unlocked: patch.unlocked ?? existing?.unlocked ?? false,
      built: patch.built ?? existing?.built ?? false,
      ts: Date.now(),
    });
  });
}

export async function resetGameProgress(game: GameSlug): Promise<void> {
  await db.poiState.where("game").equals(game).delete();
}

export async function resetAllProgress(): Promise<void> {
  await db.transaction("rw", db.poiState, db.bpState, async () => {
    await db.poiState.clear();
    await db.bpState.clear();
  });
}

export async function exportProgress(): Promise<ProgressEnvelope> {
  const [poiState, bpState] = await Promise.all([db.poiState.toArray(), db.bpState.toArray()]);
  return {
    app: "subnautica-companion",
    schema: 1,
    exportedAt: new Date().toISOString(),
    poiState,
    bpState,
  };
}

export async function importProgress(
  env: ProgressEnvelope,
  mode: "merge" | "replace" = "merge",
): Promise<{ pois: number; blueprints: number }> {
  if (env?.app !== "subnautica-companion" || env.schema !== 1) {
    throw new Error("Unrecognised backup file (expected subnautica-companion schema 1).");
  }
  await db.transaction("rw", db.poiState, db.bpState, async () => {
    if (mode === "replace") {
      await db.poiState.clear();
      await db.bpState.clear();
    }
    if (env.poiState?.length) await db.poiState.bulkPut(env.poiState);
    if (env.bpState?.length) await db.bpState.bulkPut(env.bpState);
  });
  return { pois: env.poiState?.length ?? 0, blueprints: env.bpState?.length ?? 0 };
}
