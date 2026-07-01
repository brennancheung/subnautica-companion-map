"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { normKey } from "@/lib/entityKb";
import type { ResourceEntry } from "@/lib/types";

function ResourceRow({
  r,
  regionName,
  onSelect,
}: {
  r: ResourceEntry;
  regionName: (id: number) => string | null;
  onSelect: (key: string) => void;
}) {
  const where = [
    ...r.obtainedFrom,
    ...r.regionIds.map(regionName).filter((x): x is string => Boolean(x)),
  ];
  return (
    <button
      onClick={() => onSelect(normKey(r.name))}
      className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-panel-2)] px-2.5 py-2 text-left hover:border-[var(--accent)]"
    >
      <div className="text-[13px] font-medium text-[var(--text)]">{r.name}</div>
      {where.length > 0 && (
        <div className="mt-0.5 text-[11px] text-[var(--text-dim)]">{[...new Set(where)].join(", ")}</div>
      )}
    </button>
  );
}

export default function ResourcesPanel() {
  const data = useStore((s) => s.data);
  const selectEntity = useStore((s) => s.selectEntity);
  const [q, setQ] = useState("");

  const regionName = useMemo(() => {
    const m = new Map<number, string>();
    for (const reg of data?.regions ?? []) m.set(reg.id, reg.title);
    return (id: number) => m.get(id) ?? null;
  }, [data]);

  const sections = useMemo(() => {
    const res = data?.resources;
    if (!res) return [];
    const needle = q.trim().toLowerCase();
    const filt = (arr: ResourceEntry[]) =>
      arr.filter((r) => !needle || r.name.toLowerCase().includes(needle));
    return [
      { title: "Raw Materials", items: filt(res.mineral) },
      { title: "Flora / Biological", items: filt(res.biological) },
      { title: "Fauna", items: filt(res.fauna) },
    ].filter((s) => s.items.length > 0);
  }, [data, q]);

  if (!data?.resources) {
    return <div className="p-4 text-sm text-[var(--text-dim)]">No resource guide for this game.</div>;
  }

  return (
    <div className="flex flex-col gap-3 p-3 text-sm">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search resources…"
        className="rounded-md border border-[var(--border)] bg-[var(--bg-panel-2)] px-2 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--text-dim)] focus:border-[var(--accent)] focus:outline-none"
      />
      {sections.map((sec) => (
        <div key={sec.title}>
          <div className="mb-1.5 text-[10px] uppercase tracking-wide text-[var(--text-dim)]">
            {sec.title} ({sec.items.length})
          </div>
          <div className="flex flex-col gap-1.5">
            {sec.items.map((r) => (
              <ResourceRow key={r.id} r={r} regionName={regionName} onSelect={selectEntity} />
            ))}
          </div>
        </div>
      ))}
      {sections.length === 0 && (
        <div className="py-6 text-center text-xs text-[var(--text-dim)]">No resources match.</div>
      )}
    </div>
  );
}
