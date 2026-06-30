"use client";

import { useMemo } from "react";
import { useStore } from "@/lib/store";
import { useFoundByCategory } from "@/lib/useProgress";

/** List-mode marker filters. Headerless body — LeftSidebar owns the header. */
export default function FilterSidebar() {
  const data = useStore((s) => s.data);
  const game = useStore((s) => s.game);
  const active = useStore((s) => s.activeCategoryIds);
  const toggleCategory = useStore((s) => s.toggleCategory);
  const toggleGroup = useStore((s) => s.toggleGroup);
  const setAllCategories = useStore((s) => s.setAllCategories);

  const poiToCategory = useMemo(() => {
    const m = new Map<number, number>();
    for (const p of data?.pois ?? []) m.set(p.id, p.categoryId);
    return m;
  }, [data]);
  const foundByCat = useFoundByCategory(game, poiToCategory);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex gap-1 border-b border-[var(--border)] px-2 py-1.5">
        <button className="btn flex-1 px-1 py-0.5 text-[11px]" onClick={() => setAllCategories(true)}>
          All
        </button>
        <button className="btn flex-1 px-1 py-0.5 text-[11px]" onClick={() => setAllCategories(false)}>
          None
        </button>
      </div>

      <div className="panel-scroll flex-1 p-2">
        {data?.categories.groups.map((group) => {
          const ids = group.categories.map((c) => c.id);
          const allOn = ids.every((id) => active.has(id));
          const someOn = ids.some((id) => active.has(id));
          return (
            <div key={group.id} className="mb-2">
              <button
                onClick={() => toggleGroup(group)}
                className="flex w-full items-center gap-2 rounded px-1.5 py-1 text-left hover:bg-[var(--bg-panel-2)]"
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-sm border border-black/30"
                  style={{
                    background: group.color,
                    opacity: someOn ? 1 : 0.3,
                  }}
                />
                <span
                  className={`flex-1 text-sm font-medium ${someOn ? "text-[var(--text)]" : "text-[var(--text-dim)]"}`}
                >
                  {group.title}
                </span>
                <span className="text-[10px] text-[var(--text-dim)]">{allOn ? "●" : someOn ? "◐" : "○"}</span>
              </button>

              <div className="ml-2 mt-0.5 border-l border-[var(--border)] pl-2">
                {group.categories.map((cat) => {
                  const on = active.has(cat.id);
                  const f = foundByCat.get(cat.id) ?? 0;
                  return (
                    <label
                      key={cat.id}
                      className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 hover:bg-[var(--bg-panel-2)]"
                    >
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => toggleCategory(cat.id)}
                        className="accent-[var(--accent)]"
                      />
                      <span
                        className={`flex-1 text-[13px] ${on ? "text-[var(--text)]" : "text-[var(--text-dim)]"}`}
                      >
                        {cat.title}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-dim)]">
                        {f > 0 && <span className="text-[var(--accent-2)]">{f}/</span>}
                        {cat.count}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
