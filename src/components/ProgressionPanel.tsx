"use client";

import { useStore } from "@/lib/store";
import { useBlueprintStates } from "@/lib/useProgress";

export default function ProgressionPanel() {
  const semantic = useStore((s) => s.semantic);
  const setRightPanel = useStore((s) => s.setRightPanel);
  const states = useBlueprintStates();

  const stages = semantic?.progression ?? [];

  return (
    <div className="flex flex-col gap-3 p-3 text-sm">
      <p className="text-[12px] leading-snug text-[var(--text-dim)]">
        A rough early→late route for Subnautica. Check off blueprints in the Blueprints tab — built ones
        show green here.
      </p>

      <ol className="relative ml-3 border-l border-[var(--border)]">
        {stages.map((stage, i) => (
          <li key={i} className="mb-4 ml-4">
            <span className="absolute -left-[7px] mt-1 h-3 w-3 rounded-full border border-[var(--bg)] bg-[var(--accent)]" />
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-[var(--text)]">{stage.stage}</h3>
              <span className="shrink-0 font-mono text-[11px] text-[var(--accent-2)]">{stage.depthBand}</span>
            </div>

            {stage.goals.length > 0 && (
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px] text-[var(--text)]">
                {stage.goals.map((g, gi) => (
                  <li key={gi}>{g}</li>
                ))}
              </ul>
            )}

            {stage.keyBlueprints.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {stage.keyBlueprints.map((name) => {
                  const st = states.get(name);
                  const color = st?.built ? "var(--accent-2)" : st?.unlocked ? "var(--accent)" : "var(--text-dim)";
                  return (
                    <button
                      key={name}
                      onClick={() => setRightPanel("blueprints")}
                      className="rounded border px-1.5 py-0.5 text-[11px]"
                      style={{ borderColor: color, color }}
                      title="Open Blueprints"
                    >
                      {st?.built ? "✓ " : ""}
                      {name}
                    </button>
                  );
                })}
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
