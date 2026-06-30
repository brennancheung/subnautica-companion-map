"use client";

import { useRef } from "react";
import { useStore, type RightPanel } from "@/lib/store";
import { GAMES, type GameSlug } from "@/lib/types";
import { useFoundSet } from "@/lib/useProgress";
import { exportProgress, importProgress, resetAllProgress, type ProgressEnvelope } from "@/lib/db";

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex overflow-hidden rounded-md border border-[var(--border)]">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`px-3 py-1 text-sm transition ${
            value === o.value
              ? "bg-[var(--accent)]/20 text-[var(--accent)]"
              : "bg-[var(--bg-panel-2)] text-[var(--text-dim)] hover:text-[var(--text)]"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function Topbar() {
  const game = useStore((s) => s.game);
  const setGame = useStore((s) => s.setGame);
  const mapConfig = useStore((s) => s.mapConfig);
  const tileSet = useStore((s) => s.tileSet);
  const setTileSet = useStore((s) => s.setTileSet);
  const search = useStore((s) => s.search);
  const setSearch = useStore((s) => s.setSearch);
  const showBiomes = useStore((s) => s.showBiomes);
  const setShowBiomes = useStore((s) => s.setShowBiomes);
  const hideFound = useStore((s) => s.hideFound);
  const setHideFound = useStore((s) => s.setHideFound);
  const rightPanel = useStore((s) => s.rightPanel);
  const setRightPanel = useStore((s) => s.setRightPanel);
  const data = useStore((s) => s.data);
  const trackedCount = useStore((s) => s.trackedLocationIds.size);
  const clearTracked = useStore((s) => s.clearTracked);

  const found = useFoundSet(game);
  const fileInput = useRef<HTMLInputElement>(null);

  const cfg = mapConfig?.games[game];

  async function doExport() {
    const env = await exportProgress();
    const blob = new Blob([JSON.stringify(env, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `subnautica-companion-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function doImport(file: File) {
    try {
      const env = JSON.parse(await file.text()) as ProgressEnvelope;
      const res = await importProgress(env, "merge");
      alert(`Imported ${res.pois} markers and ${res.blueprints} blueprints.`);
    } catch (e) {
      alert(`Import failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  const tabs: { key: Exclude<RightPanel, null | "detail">; label: string }[] = [
    { key: "blueprints", label: "Blueprints" },
    { key: "progression", label: "Progression" },
    { key: "resources", label: "Resources" },
  ];

  return (
    <header className="z-[1100] flex items-center gap-3 border-b border-[var(--border)] bg-[var(--bg-panel)] px-3 py-2">
      <div className="flex items-center gap-2 pr-1">
        <span className="text-lg">🌊</span>
        <span className="hidden text-sm font-semibold tracking-wide text-[var(--accent)] sm:inline">
          SUBNAUTICA COMPANION
        </span>
      </div>

      <Segmented
        value={game}
        options={GAMES.map((g) => ({ value: g.slug as GameSlug, label: g.label }))}
        onChange={(v) => void setGame(v)}
      />

      {cfg && cfg.tileSets.length > 1 && (
        <Segmented
          value={tileSet}
          options={cfg.tileSets.map((t) => ({ value: t.key, label: t.label }))}
          onChange={setTileSet}
        />
      )}

      <div className="relative ml-1 flex-1 max-w-xs">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search markers…"
          className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-panel-2)] px-3 py-1.5 text-sm text-[var(--text)] placeholder:text-[var(--text-dim)] focus:border-[var(--accent)] focus:outline-none"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-dim)] hover:text-[var(--text)]"
          >
            ✕
          </button>
        )}
      </div>

      <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[var(--text-dim)]">
        <input type="checkbox" checked={showBiomes} onChange={(e) => setShowBiomes(e.target.checked)} />
        Biomes
      </label>
      <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[var(--text-dim)]">
        <input type="checkbox" checked={hideFound} onChange={(e) => setHideFound(e.target.checked)} />
        Hide found
      </label>

      <div className="ml-auto flex items-center gap-2">
        {trackedCount > 0 && (
          <button
            onClick={clearTracked}
            title="Clear tracked spawns"
            className="flex items-center gap-1 rounded-md border border-[var(--accent)] bg-[var(--accent)]/10 px-2 py-1 text-xs text-[var(--accent)] hover:bg-[var(--accent)]/20"
          >
            📌 {trackedCount} <span className="text-[var(--text-dim)]">✕</span>
          </button>
        )}
        <span className="hidden rounded-md border border-[var(--border)] bg-[var(--bg-panel-2)] px-2 py-1 text-xs text-[var(--text-dim)] md:inline">
          <span className="text-[var(--accent-2)]">{found.size}</span>
          {" / "}
          {data?.pois.length ?? 0} found
        </span>

        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setRightPanel(rightPanel === t.key ? null : t.key)}
            className={`btn ${rightPanel === t.key ? "btn-accent" : ""}`}
          >
            {t.label}
          </button>
        ))}

        <details className="relative">
          <summary className="btn list-none cursor-pointer select-none">Backup ▾</summary>
          <div className="absolute right-0 z-[1200] mt-1 w-44 rounded-md border border-[var(--border)] bg-[var(--bg-panel)] p-1 shadow-xl">
            <button className="block w-full rounded px-2 py-1.5 text-left text-sm hover:bg-[var(--bg-panel-2)]" onClick={doExport}>
              Export progress…
            </button>
            <button
              className="block w-full rounded px-2 py-1.5 text-left text-sm hover:bg-[var(--bg-panel-2)]"
              onClick={() => fileInput.current?.click()}
            >
              Import progress…
            </button>
            <button
              className="block w-full rounded px-2 py-1.5 text-left text-sm text-[var(--danger)] hover:bg-[var(--bg-panel-2)]"
              onClick={() => {
                if (confirm("Reset ALL tracked progress (both games + blueprints)?")) void resetAllProgress();
              }}
            >
              Reset all…
            </button>
          </div>
        </details>
        <input
          ref={fileInput}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void doImport(f);
            e.target.value = "";
          }}
        />
      </div>
    </header>
  );
}
