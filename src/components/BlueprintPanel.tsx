"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { normKey } from "@/lib/entityKb";
import { useBlueprintStates } from "@/lib/useProgress";
import { setBlueprintState } from "@/lib/db";
import { cleanWiki, pct } from "@/lib/format";
import type { Blueprint } from "@/lib/types";

const METHOD_COLOR: Record<string, string> = {
  fragments: "#68b8ef",
  databox: "#f5a623",
  story: "#ed71c9",
  other: "#7fa3b8",
};

function BlueprintCard({ bp }: { bp: Blueprint }) {
  const game = useStore((s) => s.game);
  const setGame = useStore((s) => s.setGame);
  const focusOnMap = useStore((s) => s.focusOnMap);
  const selectEntity = useStore((s) => s.selectEntity);
  const tracked = useStore((s) => s.trackedLocationIds);
  const setTracked = useStore((s) => s.setTracked);
  const states = useBlueprintStates();
  const st = states.get(bp.name);
  const unlocked = st?.unlocked ?? false;
  const built = st?.built ?? false;
  const isTracked =
    bp.mapLocationIds.length > 0 && bp.mapLocationIds.every((id) => tracked.has(id));

  async function showOnMap() {
    if (bp.mapLocationIds.length === 0) return;
    if (game !== "subnautica") await setGame("subnautica");
    focusOnMap(bp.mapLocationIds);
  }

  async function toggleTrack() {
    if (bp.mapLocationIds.length === 0) return;
    if (!isTracked && game !== "subnautica") await setGame("subnautica");
    setTracked(bp.mapLocationIds, !isTracked);
  }

  return (
    <div className="rounded-md border border-[var(--border)] bg-[var(--bg-panel-2)] p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-[var(--text)]">{bp.name}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span
              className="rounded px-1.5 py-0.5 font-medium"
              style={{
                background: `${METHOD_COLOR[bp.unlockMethod]}22`,
                color: METHOD_COLOR[bp.unlockMethod],
              }}
            >
              {bp.unlockMethod === "fragments" && bp.fragmentsRequired
                ? `${bp.fragmentsRequired} fragments`
                : bp.unlockMethod}
            </span>
            {bp.station && <span className="text-[var(--text-dim)]">{cleanWiki(bp.station)}</span>}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1 text-[11px]">
          <label className="flex cursor-pointer items-center gap-1 text-[var(--text-dim)]">
            <input
              type="checkbox"
              checked={unlocked}
              onChange={(e) => void setBlueprintState(bp.name, { unlocked: e.target.checked })}
              className="accent-[var(--accent)]"
            />
            unlocked
          </label>
          <label className="flex cursor-pointer items-center gap-1 text-[var(--text-dim)]">
            <input
              type="checkbox"
              checked={built}
              onChange={(e) => void setBlueprintState(bp.name, { built: e.target.checked })}
              className="accent-[var(--accent-2)]"
            />
            built
          </label>
        </div>
      </div>

      {(bp.fragmentBiomes.length > 0 || bp.databoxLocations.length > 0) && (
        <div className="mt-2 text-[12px] text-[var(--text-dim)]">
          <span className="text-[var(--text)]">Find at: </span>
          {[...new Set([...bp.fragmentBiomes, ...bp.databoxLocations])].join(", ")}
        </div>
      )}

      {bp.recipe && bp.recipe.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {bp.recipe.map((ing, i) => (
            <button
              key={i}
              onClick={() => selectEntity(normKey(ing.displayName))}
              className="rounded border border-[var(--border)] bg-[var(--bg-panel)] px-1.5 py-0.5 text-[11px] text-[var(--text)] hover:border-[var(--accent)]"
            >
              {ing.displayName}
              {ing.amount > 1 && <span className="text-[var(--accent-2)]"> ×{ing.amount}</span>}
            </button>
          ))}
        </div>
      )}

      {bp.mapLocationIds.length > 0 && (
        <div className="mt-2 flex gap-1.5">
          <button className="btn flex-1 py-1 text-xs" onClick={() => void showOnMap()}>
            ◎ Show {bp.mapLocationIds.length} spawn{bp.mapLocationIds.length > 1 ? "s" : ""}
          </button>
          <button
            className={`btn py-1 text-xs ${isTracked ? "btn-accent" : ""}`}
            onClick={() => void toggleTrack()}
            title={isTracked ? "Stop tracking these spawns" : "Pin these spawns on the map"}
          >
            📌 {isTracked ? "Tracking" : "Track"}
          </button>
        </div>
      )}
    </div>
  );
}

export default function BlueprintPanel() {
  const semantic = useStore((s) => s.semantic);
  const states = useBlueprintStates();
  const [q, setQ] = useState("");
  const [hideBuilt, setHideBuilt] = useState(false);

  const blueprints = useMemo(() => semantic?.blueprints ?? [], [semantic]);
  const stats = useMemo(() => {
    let unlocked = 0;
    let built = 0;
    for (const bp of blueprints) {
      const s = states.get(bp.name);
      if (s?.unlocked) unlocked++;
      if (s?.built) built++;
    }
    return { unlocked, built, total: blueprints.length };
  }, [blueprints, states]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return blueprints
      .filter((bp) => !needle || bp.name.toLowerCase().includes(needle))
      .filter((bp) => !hideBuilt || !states.get(bp.name)?.built)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [blueprints, q, hideBuilt, states]);

  return (
    <div className="flex flex-col gap-3 p-3 text-sm">
      <div className="rounded-md border border-[var(--border)] bg-[var(--bg-panel-2)] p-2.5 text-xs">
        <div className="flex justify-between">
          <span className="text-[var(--text-dim)]">Unlocked</span>
          <span className="text-[var(--accent)]">
            {stats.unlocked}/{stats.total} ({pct(stats.unlocked, stats.total)}%)
          </span>
        </div>
        <div className="mt-1 flex justify-between">
          <span className="text-[var(--text-dim)]">Built</span>
          <span className="text-[var(--accent-2)]">
            {stats.built}/{stats.total} ({pct(stats.built, stats.total)}%)
          </span>
        </div>
        <p className="mt-2 text-[11px] leading-snug text-[var(--text-dim)]">
          Blueprint &amp; recipe data is for Subnautica (vanilla). &quot;Show on map&quot; switches to the
          vanilla map.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search blueprints…"
          className="flex-1 rounded-md border border-[var(--border)] bg-[var(--bg-panel-2)] px-2 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--text-dim)] focus:border-[var(--accent)] focus:outline-none"
        />
        <label className="flex cursor-pointer items-center gap-1 text-[11px] text-[var(--text-dim)]">
          <input type="checkbox" checked={hideBuilt} onChange={(e) => setHideBuilt(e.target.checked)} />
          hide built
        </label>
      </div>

      <div className="flex flex-col gap-2">
        {filtered.map((bp) => (
          <BlueprintCard key={bp.name} bp={bp} />
        ))}
        {filtered.length === 0 && (
          <div className="py-6 text-center text-xs text-[var(--text-dim)]">No blueprints match.</div>
        )}
      </div>
    </div>
  );
}
