"use client";

import "leaflet/dist/leaflet.css";

import { useEffect, useMemo, useRef } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import { useStore } from "@/lib/store";
import { useFoundSet } from "@/lib/useProgress";
import { poiDivIcon } from "@/lib/markerIcons";
import { biomeColor } from "@/lib/biomeColors";
import { biomeAt, latLngToGameXZ } from "@/lib/geo";
import type { CategoryRef } from "@/lib/store";
import type { GameData, GameMapConfig, GameSlug, Poi } from "@/lib/types";

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === '"' ? "&quot;" : "&#39;",
  );
}

/** Rich tooltip for a tracked/highlighted spawn point: name + wreck + photo. */
function spawnTipHtml(
  poi: Poi,
  byId: Map<number, Poi>,
  categoryIndex: Map<number, CategoryRef>,
  data: GameData,
): string {
  let wreckName: string | null = null;
  let photo: string | null = poi.media[0]?.url ?? null;
  const ownIcon = categoryIndex.get(poi.categoryId)?.category.icon;
  if (ownIcon === "wreck") wreckName = poi.title;
  if (!wreckName || !photo) {
    for (const rid of poi.related) {
      const rp = byId.get(rid);
      if (!rp) continue;
      if (categoryIndex.get(rp.categoryId)?.category.icon === "wreck") {
        wreckName = wreckName ?? rp.title;
        photo = photo ?? rp.media[0]?.url ?? null;
        break;
      }
    }
  }
  const region = data.regions.find((r) => r.id === poi.regionId);
  const img = photo ? `<img class="st-img" src="${escapeHtml(photo)}" alt="" loading="lazy"/>` : "";
  const wreck =
    wreckName && wreckName !== poi.title ? `<div class="st-wreck">⚓ ${escapeHtml(wreckName)}</div>` : "";
  const sub = region ? `<div class="st-sub">${escapeHtml(region.title)}</div>` : "";
  return `<div>${img}<div class="st-body"><div class="st-title">${escapeHtml(poi.title)}</div>${wreck}${sub}</div></div>`;
}

function BaseTiles({ game, cfg }: { game: GameSlug; cfg: GameMapConfig }) {
  const tileSetKey = useStore((s) => s.tileSet);
  const ts = cfg.tileSets.find((t) => t.key === tileSetKey) ?? cfg.tileSets[0];
  return (
    <TileLayer
      key={`${game}-${ts.key}`}
      url={ts.url}
      tileSize={256}
      minZoom={9}
      maxNativeZoom={15}
      maxZoom={17}
      noWrap
      attribution='Tiles &copy; <a href="https://mapgenie.io" target="_blank" rel="noreferrer">Map Genie</a>'
    />
  );
}

function BiomeLayer() {
  const map = useMap();
  const data = useStore((s) => s.data);
  const game = useStore((s) => s.game);
  const show = useStore((s) => s.showBiomes);
  const biomeGeo = useStore((s) => s.biomeGeo);
  const selectedBiomeId = useStore((s) => s.selectedBiomeId);
  const selectBiome = useStore((s) => s.selectBiome);
  const fillRef = useRef<L.LayerGroup | null>(null);
  const labelRef = useRef<L.LayerGroup | null>(null);

  // Solid color fill + outlines (under the marker pane automatically).
  useEffect(() => {
    fillRef.current?.remove();
    fillRef.current = null;
    if (!show || !data) return;
    const anySelected = selectedBiomeId != null;
    const group = L.layerGroup();
    for (const region of data.regions) {
      if (!region.geojson) continue;
      const color = biomeColor(region.title, game);
      const sel = region.id === selectedBiomeId;
      // Selected biome pops (near-solid + white outline); when something is
      // selected the rest darken (low fill) to read as deselected.
      const gj = L.geoJSON(region.geojson, {
        style: {
          color: sel ? "#ffffff" : "#081420",
          weight: sel ? 2.5 : 1,
          opacity: sel ? 1 : 0.5,
          fillColor: color,
          fillOpacity: sel ? 0.95 : anySelected ? 0.28 : 0.8,
        },
        interactive: true,
      });
      gj.on("click", () => selectBiome(region.id));
      gj.addTo(group);
    }
    group.addTo(map);
    fillRef.current = group;
    return () => {
      group.remove();
      fillRef.current = null;
    };
  }, [show, data, game, selectedBiomeId, map, selectBiome]);

  // Labels ride along with the biome fill — shown whenever biomes are shown.
  useEffect(() => {
    labelRef.current?.remove();
    labelRef.current = null;
    if (!show) return;
    const group = L.layerGroup();
    for (const g of biomeGeo) {
      const icon = L.divIcon({
        className: "biome-label",
        html: `<span class="bl">${escapeHtml(g.title)}</span>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      L.marker(g.centroid, { icon, interactive: false, keyboard: false }).addTo(group);
    }
    group.addTo(map);
    labelRef.current = group;
    return () => {
      group.remove();
      labelRef.current = null;
    };
  }, [show, biomeGeo, map]);

  return null;
}

/**
 * Bright outline over the whole biome under the cursor. Driven purely by
 * `hoverInfo.biomeId` (computed geometrically by HoverController/biomeAt), so it
 * works whether or not the solid biome fill is shown, and only rebuilds when the
 * hovered region actually changes — not on every mouse move within one biome.
 */
function BiomeHoverHighlight() {
  const map = useMap();
  const data = useStore((s) => s.data);
  // Select a primitive so the effect re-runs only when the hovered biome changes.
  const hoverBiomeId = useStore((s) => s.hoverInfo?.biomeId ?? null);
  const layerRef = useRef<L.GeoJSON | null>(null);

  useEffect(() => {
    layerRef.current?.remove();
    layerRef.current = null;
    if (hoverBiomeId == null || !data) return;
    const region = data.regions.find((r) => r.id === hoverBiomeId);
    if (!region?.geojson) return;
    const gj = L.geoJSON(region.geojson, {
      style: {
        color: "#2dd4e8", // --accent
        weight: 2.5,
        opacity: 1,
        fillColor: "#2dd4e8",
        fillOpacity: 0.16,
      },
      interactive: false, // never block clicks on the underlying biome fill
    });
    gj.addTo(map);
    gj.bringToFront();
    layerRef.current = gj;
    return () => {
      gj.remove();
      layerRef.current = null;
    };
  }, [hoverBiomeId, data, map]);

  return null;
}

function PoiLayer() {
  const map = useMap();
  const data = useStore((s) => s.data);
  const categoryIndex = useStore((s) => s.categoryIndex);
  const active = useStore((s) => s.activeCategoryIds);
  const search = useStore((s) => s.search);
  const hideFound = useStore((s) => s.hideFound);
  const selectedPoiId = useStore((s) => s.selectedPoiId);
  const highlight = useStore((s) => s.highlightLocationIds);
  const tracked = useStore((s) => s.trackedLocationIds);
  const selectPoi = useStore((s) => s.selectPoi);
  const game = useStore((s) => s.game);
  const found = useFoundSet(game);

  const groupRef = useRef<L.LayerGroup | null>(null);
  const markers = useRef<Map<number, L.Marker>>(new Map());

  useEffect(() => {
    const group = L.layerGroup().addTo(map);
    groupRef.current = group;
    const markersMap = markers.current;
    return () => {
      group.remove();
      groupRef.current = null;
      markersMap.clear();
    };
  }, [map]);

  // (Re)build markers when the visible set changes.
  useEffect(() => {
    const group = groupRef.current;
    if (!group || !data) return;
    group.clearLayers();
    markers.current.clear();
    const q = search.trim().toLowerCase();
    const byId = new Map(data.pois.map((p) => [p.id, p]));
    const sel = useStore.getState().selectedPoiId;

    for (const poi of data.pois) {
      const isTracked = tracked.has(poi.id);
      const isHi = highlight.has(poi.id);
      const passFilter =
        active.has(poi.categoryId) &&
        !(hideFound && found.has(poi.id)) &&
        (!q || poi.title.toLowerCase().includes(q));
      if (!passFilter && !isTracked && !isHi) continue;

      const ref = categoryIndex.get(poi.categoryId);
      const color = ref?.group.color ?? "#2dd4e8";
      const iconKey = ref?.category.icon ?? "other";
      const m = L.marker([poi.lat, poi.lng], { icon: poiDivIcon(iconKey, color), keyboard: false });

      if (isTracked || isHi) {
        m.bindTooltip(spawnTipHtml(poi, byId, categoryIndex, data), {
          className: "spawn-tip",
          direction: "top",
          offset: [0, -6],
          opacity: 1,
        });
      } else {
        m.bindTooltip(poi.title, { className: "poi-tooltip", direction: "top", offset: [0, -6] });
      }
      m.on("click", () => selectPoi(poi.id));
      m.addTo(group);
      markers.current.set(poi.id, m);

      const el = m.getElement();
      if (el) {
        el.classList.toggle("is-found", found.has(poi.id));
        el.classList.toggle("is-tracked", isTracked);
        el.classList.toggle("is-highlight", isHi && !isTracked);
        el.classList.toggle("is-selected", poi.id === sel);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, active, search, hideFound, found, categoryIndex, tracked, highlight]);

  // Toggle selection class without a rebuild.
  useEffect(() => {
    for (const [id, m] of markers.current) {
      const el = m.getElement();
      if (el) el.classList.toggle("is-selected", id === selectedPoiId);
    }
  }, [selectedPoiId]);

  return null;
}

function HoverController() {
  const map = useMap();
  const setHover = useStore((s) => s.setHover);
  const biomeGeo = useStore((s) => s.biomeGeo);
  const transform = useStore((s) => s.coordTransform);

  useEffect(() => {
    let raf = 0;
    let pending: L.LatLng | null = null;
    const flush = () => {
      raf = 0;
      if (!pending) return;
      const { lat, lng } = pending;
      const b = biomeAt(biomeGeo, lat, lng);
      const xz = transform ? latLngToGameXZ(transform, lat, lng) : { x: 0, z: 0 };
      setHover({ lat, lng, x: xz.x, z: xz.z, biomeId: b?.id ?? null, biomeTitle: b?.title ?? null });
    };
    const onMove = (e: L.LeafletMouseEvent) => {
      pending = e.latlng;
      if (!raf) raf = requestAnimationFrame(flush);
    };
    const onOut = () => setHover(null);
    map.on("mousemove", onMove);
    map.on("mouseout", onOut);
    return () => {
      map.off("mousemove", onMove);
      map.off("mouseout", onOut);
      if (raf) cancelAnimationFrame(raf);
      setHover(null);
    };
  }, [map, biomeGeo, transform, setHover]);

  return null;
}

function FlyController() {
  const map = useMap();
  const flyToPoiId = useStore((s) => s.flyToPoiId);
  const flyTarget = useStore((s) => s.flyTarget);
  const consume = useStore((s) => s.consumeFlyTo);
  const data = useStore((s) => s.data);

  useEffect(() => {
    if (flyToPoiId != null && data) {
      const poi: Poi | undefined = data.pois.find((p) => p.id === flyToPoiId);
      if (poi) map.flyTo([poi.lat, poi.lng], Math.max(map.getZoom(), 14), { duration: 0.7 });
      consume();
      return;
    }
    if (flyTarget) {
      map.flyTo(flyTarget, Math.max(map.getZoom(), 12), { duration: 0.7 });
      consume();
    }
  }, [flyToPoiId, flyTarget, data, map, consume]);

  return null;
}

/**
 * Clicking empty water (outside every biome) clears the current selection and
 * closes its right panel. Leaflet routes clicks on interactive layers (biome
 * fills, markers) away from the map's own "click", so this mostly fires on bare
 * tiles — but the `biomeAt` guard keeps it correct regardless.
 */
function MapClickController() {
  const map = useMap();
  const biomeGeo = useStore((s) => s.biomeGeo);
  const selectBiome = useStore((s) => s.selectBiome);
  const selectPoi = useStore((s) => s.selectPoi);
  const setRightPanel = useStore((s) => s.setRightPanel);

  useEffect(() => {
    const onClick = (e: L.LeafletMouseEvent) => {
      const b = biomeAt(biomeGeo, e.latlng.lat, e.latlng.lng);
      if (b) return; // inside a biome — its polygon click handles selection
      selectBiome(null);
      selectPoi(null);
      const panel = useStore.getState().rightPanel;
      if (panel === "detail" || panel === "biome" || panel === "entity") setRightPanel(null);
    };
    map.on("click", onClick);
    return () => {
      map.off("click", onClick);
    };
  }, [map, biomeGeo, selectBiome, selectPoi, setRightPanel]);

  return null;
}

export default function MapView() {
  const game = useStore((s) => s.game);
  const mapConfig = useStore((s) => s.mapConfig);

  const cfg = mapConfig?.games[game];
  const center = useMemo<[number, number]>(
    () => (cfg ? [cfg.startLat, cfg.startLng] : [0.76, -0.8]),
    [cfg],
  );

  if (!cfg) return null;

  return (
    <MapContainer
      key={game}
      center={center}
      zoom={cfg.initialZoom}
      minZoom={mapConfig?.minZoom ?? 9}
      maxZoom={17}
      maxBounds={cfg.maxBounds}
      maxBoundsViscosity={0.8}
      preferCanvas
      zoomControl
      attributionControl
      className="h-full w-full"
    >
      <BaseTiles game={game} cfg={cfg} />
      <BiomeLayer />
      <BiomeHoverHighlight />
      <PoiLayer />
      <HoverController />
      <FlyController />
      <MapClickController />
    </MapContainer>
  );
}
