"use client";

import { useStore } from "@/lib/store";
import PoiDetail from "@/components/PoiDetail";
import BlueprintPanel from "@/components/BlueprintPanel";
import ProgressionPanel from "@/components/ProgressionPanel";
import ResourcesPanel from "@/components/ResourcesPanel";
import BiomePanel from "@/components/BiomePanel";
import EntityDetail from "@/components/EntityDetail";

const TITLES: Record<string, string> = {
  detail: "Marker",
  blueprints: "Blueprints",
  progression: "Progression",
  resources: "Resources",
  biome: "Biome",
  entity: "Item",
};

export default function RightPanel() {
  const rightPanel = useStore((s) => s.rightPanel);
  const setRightPanel = useStore((s) => s.setRightPanel);
  const selectPoi = useStore((s) => s.selectPoi);
  const selectBiome = useStore((s) => s.selectBiome);
  const selectEntity = useStore((s) => s.selectEntity);

  if (!rightPanel) return null;

  return (
    <aside className="flex w-[380px] shrink-0 flex-col border-l border-[var(--border)] bg-[var(--bg-panel)]">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--text-dim)]">
          {TITLES[rightPanel]}
        </span>
        <button
          className="text-[var(--text-dim)] hover:text-[var(--text)]"
          onClick={() => {
            setRightPanel(null);
            if (rightPanel === "detail") selectPoi(null);
            if (rightPanel === "biome") selectBiome(null);
            if (rightPanel === "entity") selectEntity(null);
          }}
        >
          ✕
        </button>
      </div>
      <div className="panel-scroll flex-1">
        {rightPanel === "detail" && <PoiDetail />}
        {rightPanel === "blueprints" && <BlueprintPanel />}
        {rightPanel === "progression" && <ProgressionPanel />}
        {rightPanel === "resources" && <ResourcesPanel />}
        {rightPanel === "biome" && <BiomePanel />}
        {rightPanel === "entity" && <EntityDetail />}
      </div>
    </aside>
  );
}
