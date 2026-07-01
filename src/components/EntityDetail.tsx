"use client";

import { useStore } from "@/lib/store";
import { useEntityKb, type EntityRef } from "@/lib/entityKb";

function EntityChip({ chip, onSelect }: { chip: EntityRef; onSelect: (key: string) => void }) {
  return (
    <button
      onClick={() => onSelect(chip.key)}
      className="rounded border border-[var(--border)] bg-[var(--bg-panel-2)] px-1.5 py-0.5 text-[11px] text-[var(--text)] hover:border-[var(--accent)]"
      title={chip.displayName}
    >
      {chip.displayName}
      {chip.amount != null && chip.amount > 1 && (
        <span className="text-[var(--accent-2)]"> ×{chip.amount}</span>
      )}
    </button>
  );
}

export default function EntityDetail() {
  const kb = useEntityKb();
  const selectedEntityKey = useStore((s) => s.selectedEntityKey);
  const selectEntity = useStore((s) => s.selectEntity);
  const focusOnMap = useStore((s) => s.focusOnMap);
  const setTracked = useStore((s) => s.setTracked);

  if (!selectedEntityKey) {
    return (
      <div className="p-4 text-sm text-[var(--text-dim)]">
        Click an item, resource, or ingredient to see its details.
      </div>
    );
  }

  const facts = kb.lookup(selectedEntityKey);
  const info = facts.info;
  const foundIn = [
    ...(facts.resource?.regionTitles ?? []),
    ...(facts.resource?.obtainedFrom ?? []),
  ];

  return (
    <div className="flex flex-col gap-3 p-4 text-sm">
      {info?.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={info.image}
          alt={facts.displayName}
          loading="lazy"
          className="h-36 w-full rounded-md border border-[var(--border)] object-cover"
        />
      )}

      <div>
        <h2 className="text-base font-semibold leading-snug text-[var(--text)]">{facts.displayName}</h2>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          {facts.kind && (
            <span className="rounded bg-[var(--bg-panel-2)] px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-[var(--accent)]">
              {facts.kind}
            </span>
          )}
          {info?.wikiUrl && (
            <a
              href={info.wikiUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-[var(--accent)] hover:underline"
            >
              Wiki ↗
            </a>
          )}
        </div>
      </div>

      {info?.blurb && <p className="leading-relaxed text-[var(--text)]">{info.blurb}</p>}

      {facts.craftedFrom.length > 0 && (
        <div>
          <div className="mb-1 text-[10px] uppercase tracking-wide text-[var(--text-dim)]">Crafted from</div>
          <div className="flex flex-wrap gap-1.5">
            {facts.craftedFrom.map((chip, i) => (
              <EntityChip key={`${chip.key}-${i}`} chip={chip} onSelect={selectEntity} />
            ))}
          </div>
        </div>
      )}

      {facts.usedToCraft.length > 0 && (
        <div>
          <div className="mb-1 text-[10px] uppercase tracking-wide text-[var(--text-dim)]">Used to craft</div>
          <div className="flex flex-wrap gap-1.5">
            {facts.usedToCraft.map((chip, i) => (
              <EntityChip key={`${chip.key}-${i}`} chip={chip} onSelect={selectEntity} />
            ))}
          </div>
        </div>
      )}

      {foundIn.length > 0 && (
        <div>
          <div className="mb-1 text-[10px] uppercase tracking-wide text-[var(--text-dim)]">Found in</div>
          <div className="text-[13px] leading-relaxed text-[var(--text)]">
            {[...new Set(foundIn)].join(", ")}
          </div>
        </div>
      )}

      {facts.mapPoiIds.length > 0 && (
        <div>
          <div className="mb-1 text-[10px] uppercase tracking-wide text-[var(--text-dim)]">On the map</div>
          <div className="flex gap-1.5">
            <button
              className="btn flex-1 py-1 text-xs"
              onClick={() => focusOnMap(facts.mapPoiIds)}
            >
              ◎ Show {facts.mapPoiIds.length}
            </button>
            <button
              className="btn py-1 text-xs"
              onClick={() => setTracked(facts.mapPoiIds, true)}
              title="Pin these locations on the map"
            >
              📌 Track
            </button>
          </div>
        </div>
      )}

      {!info &&
        facts.craftedFrom.length === 0 &&
        facts.usedToCraft.length === 0 &&
        foundIn.length === 0 &&
        facts.mapPoiIds.length === 0 && (
          <p className="text-[13px] text-[var(--text-dim)]">No additional information available.</p>
        )}
    </div>
  );
}
