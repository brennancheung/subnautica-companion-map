"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import type { TabPanel, UrlState } from "@/lib/store";
import type { GameSlug } from "@/lib/types";

const VALID_PANELS: readonly TabPanel[] = ["blueprints", "progression", "resources"];

/** Parse a query string (e.g. window.location.search) into a UrlState with only present keys. */
function parseUrl(search: string): UrlState {
  const params = new URLSearchParams(search);
  const st: UrlState = {};

  const poiRaw = params.get("poi");
  if (poiRaw != null) {
    const poi = Number(poiRaw);
    if (Number.isFinite(poi)) st.poi = poi;
  }

  const biomeRaw = params.get("biome");
  if (biomeRaw != null) {
    const biome = Number(biomeRaw);
    if (Number.isFinite(biome)) st.biome = biome;
  }

  const item = params.get("item");
  if (item != null) st.item = item;

  const panel = params.get("panel");
  if (panel != null && (VALID_PANELS as readonly string[]).includes(panel)) {
    st.panel = panel as TabPanel;
  }

  const game = params.get("game");
  if (game === "below-zero") st.game = game satisfies GameSlug;

  return st;
}

/** Build the desired query string from current navigation state. Priority: poi > biome > item > panel. */
function buildSearch(
  game: GameSlug,
  selectedPoiId: number | null,
  selectedBiomeId: number | null,
  selectedEntityKey: string | null,
  rightPanel: UrlState["panel"] | "detail" | "biome" | "entity" | null,
): string {
  const params = new URLSearchParams();

  if (rightPanel === "detail" && selectedPoiId != null) {
    params.set("poi", String(selectedPoiId));
  } else if (rightPanel === "biome" && selectedBiomeId != null) {
    params.set("biome", String(selectedBiomeId));
  } else if (rightPanel === "entity" && selectedEntityKey != null) {
    params.set("item", selectedEntityKey);
  } else if (
    rightPanel === "blueprints" ||
    rightPanel === "progression" ||
    rightPanel === "resources"
  ) {
    params.set("panel", rightPanel);
  }

  if (game === "below-zero") params.set("game", game);

  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

/**
 * Keeps the browser URL in sync with navigation state and restores state from the URL.
 * - STATE->URL: pushes a history entry only when the desired query differs from the current one.
 * - POPSTATE: restores state on browser back/forward.
 * - INITIAL: restores state from the URL once, after the store is ready.
 * Zoom/pan are intentionally not tracked.
 */
export function useUrlSync(): void {
  const game = useStore((s) => s.game);
  const selectedPoiId = useStore((s) => s.selectedPoiId);
  const selectedBiomeId = useStore((s) => s.selectedBiomeId);
  const selectedEntityKey = useStore((s) => s.selectedEntityKey);
  const rightPanel = useStore((s) => s.rightPanel);
  const ready = useStore((s) => s.ready);
  const applyUrlState = useStore((s) => s.applyUrlState);

  // Becomes true only after the initial URL has been read + applied. Until then
  // we must NOT write the URL, or a deep link (e.g. /?poi=5) would be wiped by
  // the first state->URL pass (initial state is empty) before restore can read it.
  const [restored, setRestored] = useState(false);
  // Suppresses state->URL writes while we're applying the URL back into state
  // (initial restore + popstate), so a URL-driven change never echoes a new push.
  const suppressRef = useRef(false);

  // INITIAL RESTORE: once the store is ready, apply the current URL, then enable
  // URL writing. applyUrlState may be async (game switch), so flip `restored`
  // only after it settles.
  useEffect(() => {
    if (!ready || restored) return;
    suppressRef.current = true;
    void applyUrlState(parseUrl(window.location.search)).finally(() => {
      suppressRef.current = false;
      setRestored(true);
    });
  }, [ready, restored, applyUrlState]);

  // STATE -> URL: push a history entry only for genuine (user-driven) changes.
  useEffect(() => {
    if (!restored || suppressRef.current) return;
    const desired = buildSearch(
      game,
      selectedPoiId,
      selectedBiomeId,
      selectedEntityKey,
      rightPanel,
    );
    if (desired !== window.location.search) {
      const url = desired === "" ? window.location.pathname : desired;
      history.pushState(null, "", url);
    }
  }, [restored, game, selectedPoiId, selectedBiomeId, selectedEntityKey, rightPanel]);

  // POPSTATE: restore state on browser back/forward. Suppress the echo so the
  // restore doesn't push a duplicate entry mid-apply (e.g. during a game switch).
  useEffect(() => {
    const onPopState = () => {
      suppressRef.current = true;
      void applyUrlState(parseUrl(window.location.search)).finally(() => {
        suppressRef.current = false;
      });
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [applyUrlState]);
}
