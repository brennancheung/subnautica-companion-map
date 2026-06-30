"use client";

import { useStore } from "@/lib/store";
import type { FilterMode } from "@/lib/store";

export default function ModeToggle() {
  const mode = useStore((s) => s.filterMode);
  const setMode = useStore((s) => s.setFilterMode);
  const opts: [FilterMode, string][] = [
    ["classic", "List"],
    ["compact", "Grid"],
  ];
  return (
    <div className="inline-flex overflow-hidden rounded border border-[var(--border)]">
      {opts.map(([m, label]) => (
        <button
          key={m}
          onClick={() => setMode(m)}
          className={`px-1.5 py-0.5 text-[10px] ${
            mode === m
              ? "bg-[var(--accent)]/20 text-[var(--accent)]"
              : "text-[var(--text-dim)] hover:text-[var(--text)]"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
