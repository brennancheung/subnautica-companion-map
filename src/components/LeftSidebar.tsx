"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import FilterSidebar from "@/components/FilterSidebar";
import FilterSidebarCompact from "@/components/FilterSidebarCompact";
import ModeToggle from "@/components/ModeToggle";

/**
 * Owns the whole left sidebar: a STABLE header (title + List/Grid toggle +
 * collapse) that never moves between modes, plus the chosen body below it. The
 * body components are headerless so switching list/grid causes no layout shift.
 */
export default function LeftSidebar() {
  const mode = useStore((s) => s.filterMode);
  const [collapsed, setCollapsed] = useState(false);

  if (collapsed) {
    return (
      <button
        onClick={() => setCollapsed(false)}
        className="flex w-7 items-center justify-center border-r border-[var(--border)] bg-[var(--bg-panel)] text-[var(--text-dim)] hover:text-[var(--accent)]"
        title="Show markers"
      >
        ▸
      </button>
    );
  }

  return (
    <aside className="flex w-72 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--bg-panel)]">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--text-dim)]">
          Markers
        </span>
        <div className="flex items-center gap-1">
          <ModeToggle />
          <button
            className="btn px-2 py-0.5 text-xs"
            onClick={() => setCollapsed(true)}
            title="Hide markers"
          >
            ◂
          </button>
        </div>
      </div>
      {mode === "compact" ? <FilterSidebarCompact /> : <FilterSidebar />}
    </aside>
  );
}
