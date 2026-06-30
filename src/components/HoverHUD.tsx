"use client";

import { useStore } from "@/lib/store";

export default function HoverHUD() {
  const hover = useStore((s) => s.hoverInfo);

  return (
    <div className="pointer-events-none absolute bottom-3 left-3 z-[1000] select-none">
      <div className="min-w-[150px] rounded-md border border-[var(--border)] bg-[var(--bg-panel)]/85 px-3 py-2 shadow-lg backdrop-blur-sm">
        <div className="text-[9px] uppercase tracking-widest text-[var(--text-dim)]">Biome</div>
        <div className="text-[13px] font-semibold leading-tight text-[var(--accent)]">
          {hover?.biomeTitle ?? "—"}
        </div>
        <div className="mt-1 flex gap-3 font-mono text-[11px] text-[var(--text-dim)]">
          {hover ? (
            <>
              <span>
                X <span className="text-[var(--text)]">{hover.x}</span>
              </span>
              <span>
                Z <span className="text-[var(--text)]">{hover.z}</span>
              </span>
            </>
          ) : (
            <span className="italic">move over the map</span>
          )}
        </div>
      </div>
    </div>
  );
}
