"use client";

import { useMemo } from "react";
import { useStore } from "@/lib/store";
import { normKey } from "@/lib/entityKb";
import { useFoundByCategory } from "@/lib/useProgress";
import CategoryIcon from "@/components/CategoryIcon";

const PRESETS: { label: string; icons: string[] }[] = [
  { label: "Wrecks & PDAs", icons: ["wreck", "pda", "data_terminal", "transmission"] },
  {
    label: "Fragments + Databoxes",
    icons: ["fragment", "data_box", "electronics", "upgrade_module", "equipment", "tool", "material"],
  },
  { label: "Creatures", icons: ["carnivore", "herbivore", "leviathon", "egg"] },
  { label: "Leviathans only", icons: ["leviathon"] },
  { label: "Alien & Story", icons: ["alien_structure", "abandoned_base", "point_of_interest", "cave_entrance", "transition"] },
  { label: "Resource nodes", icons: ["resource_deposit", "edible"] },
];

export default function FilterSidebarCompact() {
  const data = useStore((s) => s.data);
  const game = useStore((s) => s.game);
  const active = useStore((s) => s.activeCategoryIds);
  const toggleCategory = useStore((s) => s.toggleCategory);
  const setAllCategories = useStore((s) => s.setAllCategories);
  const setActiveCategories = useStore((s) => s.setActiveCategories);
  const showBiomes = useStore((s) => s.showBiomes);
  const setShowBiomes = useStore((s) => s.setShowBiomes);
  const search = useStore((s) => s.search);
  const setSearch = useStore((s) => s.setSearch);
  const setRightPanel = useStore((s) => s.setRightPanel);
  const selectEntity = useStore((s) => s.selectEntity);

  const poiToCategory = useMemo(() => {
    const m = new Map<number, number>();
    for (const p of data?.pois ?? []) m.set(p.id, p.categoryId);
    return m;
  }, [data]);
  const foundByCat = useFoundByCategory(game, poiToCategory);

  const iconToIds = useMemo(() => {
    const m = new Map<string, number[]>();
    for (const g of data?.categories.groups ?? []) {
      for (const c of g.categories) {
        const arr = m.get(c.icon) ?? [];
        arr.push(c.id);
        m.set(c.icon, arr);
      }
    }
    return m;
  }, [data]);

  function applyPreset(icons: string[]) {
    const ids = icons.flatMap((ic) => iconToIds.get(ic) ?? []);
    setActiveCategories(ids);
  }

  const presets = PRESETS.filter((p) => p.icons.some((ic) => iconToIds.has(ic)));
  const res = data?.resources;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex gap-1 border-b border-[var(--border)] px-2 py-1.5">
        <button className="btn flex-1 px-1 py-0.5 text-[11px]" onClick={() => setAllCategories(true)}>
          Show all
        </button>
        <button className="btn flex-1 px-1 py-0.5 text-[11px]" onClick={() => setAllCategories(false)}>
          Hide all
        </button>
        <button
          className={`btn flex-1 px-1 py-0.5 text-[11px] ${showBiomes ? "btn-accent" : ""}`}
          onClick={() => setShowBiomes(!showBiomes)}
        >
          Biomes
        </button>
      </div>

      <div className="px-2 py-1.5">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search…"
          className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-panel-2)] px-2 py-1.5 text-[13px] text-[var(--text)] placeholder:text-[var(--text-dim)] focus:border-[var(--accent)] focus:outline-none"
        />
      </div>

      <div className="panel-scroll flex-1 px-2 pb-3">
        {data?.categories.groups.map((group) => (
          <div key={group.id} className="mb-2.5">
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--warn)]">
              {group.title}
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
              {group.categories.map((cat) => {
                const on = active.has(cat.id);
                const f = foundByCat.get(cat.id) ?? 0;
                return (
                  <button
                    key={cat.id}
                    onClick={() => toggleCategory(cat.id)}
                    className="flex items-center gap-1.5 rounded px-1 py-1 text-left hover:bg-[var(--bg-panel-2)]"
                  >
                    <CategoryIcon iconKey={cat.icon} color={on ? group.color : undefined} size={13} />
                    <span
                      className={`min-w-0 flex-1 truncate text-[12px] ${
                        on ? "text-[var(--text)]" : "text-[var(--text-dim)] line-through opacity-60"
                      }`}
                    >
                      {cat.title}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-[var(--text-dim)]">
                      {f > 0 && <span className="text-[var(--accent-2)]">{f}/</span>}
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {presets.length > 0 && (
          <div className="mb-2.5">
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--warn)]">
              Presets
            </div>
            <div className="flex flex-wrap gap-1">
              {presets.map((p) => (
                <button
                  key={p.label}
                  onClick={() => applyPreset(p.icons)}
                  className="rounded border border-[var(--border)] bg-[var(--bg-panel-2)] px-1.5 py-0.5 text-[11px] text-[var(--text)] hover:border-[var(--accent)]"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {res && (
          <div className="mt-1 border-t border-[var(--border)] pt-2">
            <button
              onClick={() => setRightPanel("resources")}
              className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--accent)] hover:underline"
            >
              Resource catalog ↗
            </button>
            {(
              [
                ["Minerals", res.mineral],
                ["Biological", res.biological],
                ["Fauna", res.fauna],
              ] as const
            ).map(([title, items]) =>
              items.length === 0 ? null : (
                <div key={title} className="mb-1.5">
                  <div className="text-[10px] uppercase tracking-wide text-[var(--warn)]">{title}</div>
                  <div className="mt-0.5 flex flex-wrap gap-1">
                    {items.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => selectEntity(normKey(r.name))}
                        className="rounded border border-[var(--border)] bg-[var(--bg-panel-2)] px-1 py-0.5 text-[10px] leading-none text-[var(--text-dim)] hover:border-[var(--accent)] hover:text-[var(--text)]"
                      >
                        {r.name}
                      </button>
                    ))}
                  </div>
                </div>
              ),
            )}
          </div>
        )}
      </div>
    </div>
  );
}
