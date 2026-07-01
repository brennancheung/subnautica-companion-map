"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { normKey } from "@/lib/entityKb";
import { usePoiState } from "@/lib/useProgress";
import { togglePoiFound, setPoiNote } from "@/lib/db";
import { descriptionSummary, formatCoords } from "@/lib/format";

export default function PoiDetail() {
  const data = useStore((s) => s.data);
  const game = useStore((s) => s.game);
  const categoryIndex = useStore((s) => s.categoryIndex);
  const selectedPoiId = useStore((s) => s.selectedPoiId);
  const flyToPoi = useStore((s) => s.flyToPoi);
  const selectEntity = useStore((s) => s.selectEntity);
  const tracked = useStore((s) => s.trackedLocationIds);
  const setTracked = useStore((s) => s.setTracked);

  const poi = useMemo(
    () => data?.pois.find((p) => p.id === selectedPoiId) ?? null,
    [data, selectedPoiId],
  );
  const state = usePoiState(game, selectedPoiId);
  const [noteDraft, setNoteDraft] = useState<string | null>(null);

  if (!poi) {
    return <div className="p-4 text-sm text-[var(--text-dim)]">Click a marker to see details.</div>;
  }

  const ref = categoryIndex.get(poi.categoryId);
  const region = data?.regions.find((r) => r.id === poi.regionId);
  const summary = descriptionSummary(poi.description);
  const coords = formatCoords(poi.coords);
  const found = state?.found ?? false;
  const isTracked = tracked.has(poi.id);
  const note = noteDraft ?? state?.note ?? "";

  const relatedPois = poi.related
    .map((id) => data?.pois.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="flex flex-col gap-3 p-4 text-sm">
      <div>
        <div className="flex items-start gap-2">
          {ref && (
            <span
              className="mt-1 h-3 w-3 shrink-0 rounded-full border border-black/40"
              style={{ background: ref.group.color }}
            />
          )}
          <h2 className="text-base font-semibold leading-snug text-[var(--text)]">{poi.title}</h2>
        </div>
        <div className="mt-1 text-xs text-[var(--text-dim)]">
          {ref?.category.title}
          {region ? ` · ${region.title}` : ""}
        </div>
      </div>

      <div className="flex gap-2">
        <button
          className={`btn flex-1 ${found ? "btn-accent" : ""}`}
          onClick={() => void togglePoiFound(game, poi.id)}
        >
          {found ? "✓ Found / cleared" : "Mark as found"}
        </button>
        <button
          className={`btn ${isTracked ? "btn-accent" : ""}`}
          onClick={() => setTracked([poi.id], !isTracked)}
          title={isTracked ? "Stop tracking on map" : "Pin on map (stays visible, with photo on hover)"}
        >
          📌
        </button>
        <button className="btn" onClick={() => flyToPoi(poi.id)} title="Center on map">
          ◎
        </button>
      </div>

      {coords && (
        <div className="rounded-md border border-[var(--border)] bg-[var(--bg-panel-2)] px-3 py-2">
          <div className="text-[10px] uppercase tracking-wide text-[var(--text-dim)]">In-game coordinates</div>
          <div className="font-mono text-[13px] text-[var(--accent-2)]">{coords}</div>
        </div>
      )}

      {summary && <p className="leading-relaxed text-[var(--text)]">{summary}</p>}

      {poi.itemsOfInterest.length > 0 && (
        <div>
          <div className="mb-1 text-[10px] uppercase tracking-wide text-[var(--text-dim)]">
            Items of interest
          </div>
          <ul className="list-disc space-y-0.5 pl-5 text-[13px] text-[var(--text)]">
            {poi.itemsOfInterest.map((it, i) => (
              <li key={i}>
                <button
                  onClick={() => selectEntity(normKey(it))}
                  className="text-left text-[var(--accent)] hover:underline"
                >
                  {it}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {relatedPois.length > 0 && (
        <div>
          <div className="mb-1 text-[10px] uppercase tracking-wide text-[var(--text-dim)]">Related</div>
          <div className="flex flex-wrap gap-1.5">
            {relatedPois.map((rp) => (
              <button
                key={rp.id}
                onClick={() => flyToPoi(rp.id)}
                className="rounded border border-[var(--border)] bg-[var(--bg-panel-2)] px-2 py-0.5 text-xs text-[var(--accent)] hover:border-[var(--accent)]"
              >
                {rp.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {poi.media.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {poi.media.map((m, i) => (
            <a key={i} href={m.url} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={m.url}
                alt={m.title ?? poi.title}
                loading="lazy"
                className="h-24 w-full rounded border border-[var(--border)] object-cover"
              />
            </a>
          ))}
        </div>
      )}

      <div>
        <div className="mb-1 text-[10px] uppercase tracking-wide text-[var(--text-dim)]">Notes</div>
        <textarea
          value={note}
          onChange={(e) => setNoteDraft(e.target.value)}
          onBlur={() => {
            if (noteDraft != null) {
              void setPoiNote(game, poi.id, noteDraft);
              setNoteDraft(null);
            }
          }}
          placeholder="Personal note…"
          rows={2}
          className="w-full resize-y rounded-md border border-[var(--border)] bg-[var(--bg-panel-2)] px-2 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--text-dim)] focus:border-[var(--accent)] focus:outline-none"
        />
      </div>
    </div>
  );
}
