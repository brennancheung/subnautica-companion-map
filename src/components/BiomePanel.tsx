"use client";

import { useMemo } from "react";
import { useStore } from "@/lib/store";
import { useFoundSet } from "@/lib/useProgress";
import { biomeColor } from "@/lib/biomeColors";
import { normTitle } from "@/lib/format";
import CategoryIcon from "@/components/CategoryIcon";
import type { Poi, ResourceEntry } from "@/lib/types";

export default function BiomePanel() {
  const data = useStore((s) => s.data);
  const game = useStore((s) => s.game);
  const selectedBiomeId = useStore((s) => s.selectedBiomeId);
  const categoryIndex = useStore((s) => s.categoryIndex);
  const flyToPoi = useStore((s) => s.flyToPoi);
  const setTracked = useStore((s) => s.setTracked);
  const found = useFoundSet(game);

  const region = useMemo(
    () => data?.regions.find((r) => r.id === selectedBiomeId) ?? null,
    [data, selectedBiomeId],
  );

  const info = region ? data?.biomeInfo[normTitle(region.title)] : undefined;
  const color = region ? biomeColor(region.title, game) : "#2dd4e8";

  const byCategory = useMemo(() => {
    if (!region || !data) return [];
    const m = new Map<number, Poi[]>();
    for (const p of data.pois) {
      if (p.regionId !== region.id) continue;
      const arr = m.get(p.categoryId) ?? [];
      arr.push(p);
      m.set(p.categoryId, arr);
    }
    return [...m.entries()]
      .map(([cid, pois]) => ({ ref: categoryIndex.get(cid), pois }))
      .sort((a, b) => (a.ref?.category.order ?? 0) - (b.ref?.category.order ?? 0));
  }, [region, data, categoryIndex]);

  const resourcesHere = useMemo(() => {
    if (!region || !data?.resources) return [];
    const all = [...data.resources.mineral, ...data.resources.biological, ...data.resources.fauna];
    const seen = new Set<number>();
    const out: ResourceEntry[] = [];
    for (const r of all) {
      if (r.regionIds.includes(region.id) && !seen.has(r.id)) {
        seen.add(r.id);
        out.push(r);
      }
    }
    return out;
  }, [region, data]);

  if (!region) {
    return <div className="p-4 text-sm text-[var(--text-dim)]">Click a biome on the map to see details.</div>;
  }

  const poiIdsHere = byCategory.flatMap((g) => g.pois.map((p) => p.id));

  return (
    <div className="flex flex-col gap-3 p-4 text-sm">
      <div className="flex items-start gap-2">
        <span className="mt-1 h-4 w-4 shrink-0 rounded border border-black/40" style={{ background: color }} />
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-widest text-[var(--text-dim)]">Biome</div>
          <h2 className="text-base font-semibold leading-snug text-[var(--text)]">{region.title}</h2>
          {info?.wikiUrl && (
            <a
              href={info.wikiUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-[var(--accent)] hover:underline"
            >
              Wiki page ↗
            </a>
          )}
        </div>
      </div>

      {info?.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={info.image}
          alt={region.title}
          loading="lazy"
          className="h-36 w-full rounded-md border border-[var(--border)] object-cover"
        />
      )}

      {info?.blurb && <p className="leading-relaxed text-[var(--text)]">{info.blurb}</p>}

      {info?.depthRange && (
        <div className="rounded-md border border-[var(--border)] bg-[var(--bg-panel-2)] px-3 py-2">
          <div className="text-[10px] uppercase tracking-wide text-[var(--text-dim)]">Depth range</div>
          <div className="font-mono text-[13px] text-[var(--accent-2)]">{info.depthRange}</div>
        </div>
      )}

      {info && info.harvestingNodes.length > 0 && (
        <div>
          <div className="mb-1 text-[10px] uppercase tracking-wide text-[var(--text-dim)]">
            Harvesting nodes
          </div>
          <div className="flex flex-wrap gap-1.5">
            {info.harvestingNodes.map((n, i) => (
              <span
                key={i}
                className="rounded border border-[var(--border)] bg-[var(--bg-panel-2)] px-1.5 py-0.5 text-[11px] text-[var(--warn)]"
              >
                {n}
              </span>
            ))}
          </div>
        </div>
      )}

      {info && info.pointsOfInterest.length > 0 && (
        <div>
          <div className="mb-1 text-[10px] uppercase tracking-wide text-[var(--text-dim)]">
            Points of interest
          </div>
          <ul className="list-disc space-y-0.5 pl-5 text-[13px] text-[var(--text)]">
            {info.pointsOfInterest.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>
      )}

      {resourcesHere.length > 0 && (
        <div>
          <div className="mb-1 text-[10px] uppercase tracking-wide text-[var(--text-dim)]">
            Resources found here ({resourcesHere.length})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {resourcesHere.map((r) => (
              <span
                key={r.id}
                className="rounded border border-[var(--border)] bg-[var(--bg-panel-2)] px-1.5 py-0.5 text-[11px] text-[var(--text)]"
              >
                {r.name}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="text-[10px] uppercase tracking-wide text-[var(--text-dim)]">
          Markers here ({poiIdsHere.length})
        </div>
        {poiIdsHere.length > 0 && (
          <div className="flex gap-1.5">
            <button className="btn px-2 py-0.5 text-[11px]" onClick={() => setTracked(poiIdsHere, true)}>
              Track all
            </button>
            <button
              className="btn px-2 py-0.5 text-[11px]"
              onClick={() => setTracked(poiIdsHere, false)}
            >
              Untrack
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        {byCategory.map(({ ref, pois }, i) => (
          <div key={ref?.category.id ?? `other-${i}`}>
            <div className="mb-1 flex items-center gap-1.5">
              <CategoryIcon iconKey={ref?.category.icon ?? "other"} color={ref?.group.color} size={13} />
              <span className="text-[12px] font-medium text-[var(--text)]">
                {ref?.category.title ?? "Other"}
              </span>
              <span className="text-[11px] text-[var(--text-dim)]">{pois.length}</span>
            </div>
            <div className="ml-1 flex flex-wrap gap-1">
              {pois.map((p) => (
                <button
                  key={p.id}
                  onClick={() => flyToPoi(p.id)}
                  className={`rounded border px-1.5 py-0.5 text-[11px] hover:border-[var(--accent)] ${
                    found.has(p.id)
                      ? "border-[var(--border)] text-[var(--text-dim)] line-through"
                      : "border-[var(--border)] bg-[var(--bg-panel-2)] text-[var(--text)]"
                  }`}
                  title={p.title}
                >
                  {p.title}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
