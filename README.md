# Subnautica Companion Map

**▶ Live demo: [subnautica-map.vercel.app](https://subnautica-map.vercel.app)**

A fast, single-player companion map for **Subnautica** and **Subnautica: Below Zero**.
Every wreck, fragment, databox, PDA, leviathan, and resource on an interactive map — with
a **blueprint tracker**, **crafting recipes**, a **progression guide**, a **biome encyclopedia**,
and check-off progress that lives in your browser. No accounts, no server, no ads.

Built as a personal tool because the existing online maps have rough UX. Runs entirely client-side:
static JSON + your browser's IndexedDB. Works offline once loaded (tiles can be mirrored locally).

---

## Highlights

- **Interactive map** — Leaflet over the original raster tiles. Markers drop on at their real
  `[lat, lng]` with **zero coordinate math** (the tiles and marker coordinates share the same
  Web-Mercator pyramid, so Leaflet's default CRS lines them up pixel-perfect).
- **Type-specific markers** — every category is a colored teardrop pin with its own glyph (wreck,
  fragment, databox, leviathan, PDA, lifepod, thermal vent, resource node, …).
- **Biome overlays** — a near-solid color fill per biome with **adjacency-aware colors**: biomes that
  physically touch on the map are pushed maximally far apart in hue (graph coloring on the hue wheel),
  so neighbors never blend together. Labels are placed at each biome's *pole of inaccessibility* so
  they always land inside the region. Click a biome to highlight it and open its panel.
- **Heads-up coordinates** — hovering the map shows the biome under the cursor and the in-game
  **X / Z** surface coordinates (fit from markers that carry both map and game coords) in a fixed HUD.
- **Biome panel** — depth range, harvesting nodes, points of interest, a wiki link and a photo for the
  biome, plus every marker in it grouped by category and the resources found there.
- **Mark off progress** — click a marker → *Mark as found*; it dims. *Hide found* to declutter.
  Everything persists in **IndexedDB** (via Dexie) and never leaves your machine.
- **Track spawns** — check a blueprint, a single marker, or a whole biome to **pin** its known spawn
  points on the map. Pinned pins pulse and show the name, the related wreck, and a wreck photo on hover.
- **Blueprints** — 64 blueprints with unlock method (fragments / databox / story), where to find them,
  the crafting recipe, *Show on map* / *Track*, and *unlocked* / *built* tracking.
- **Progression guide** — a rough early→late route with depth bands, goals, and key-blueprint status.
- **Two filter modes** — a grouped **List** view and an icon-led **Grid** view (with presets and a
  resource catalog), toggled without any layout shift.
- **Backup** — export / import all progress as a single JSON file.

---

## Quick start

Requires Node 20+ and [pnpm](https://pnpm.io/).

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

Other scripts:

```bash
pnpm ai                              # typecheck + production build (no dev server)
pnpm typecheck                       # tsc --noEmit
pnpm lint                            # eslint
pnpm mirror-tiles subnautica 9 13    # optional: download tiles locally for offline use
```

---

## Tech stack

| Layer        | Choice |
|--------------|--------|
| Framework    | Next.js 16 (App Router, Turbopack) + React 19 + TypeScript |
| Map          | `react-leaflet` 5 + Leaflet 1.9 (`L.CRS.EPSG3857`, canvas renderer, custom div-icon pins) |
| State        | Zustand |
| Persistence  | Dexie (IndexedDB) — `poiState` + `bpState`, with JSON export/import |
| Styling      | Tailwind v4 |
| Data         | static JSON in `public/data/`, fetched once at load |

---

## Project structure

```
src/
  app/            layout, page (dynamic ssr:false MapView), globals.css
  components/     MapView, Topbar, LeftSidebar (+ List/Grid bodies), RightPanel + panels,
                  BiomePanel, HoverHUD, CategoryIcon, ModeToggle …
  lib/
    types.ts        shared types
    store.ts        Zustand store (game data, filters, selection, tracking, hover)
    db.ts           Dexie schema + progress export/import
    dataLoader.ts   fetches the static JSON
    geo.ts          lat/lng↔game-coord fit (Theil–Sen), point-in-polygon, polylabel
    biomeColors.ts  adjacency-aware biome palette
    markerGlyphs.ts pure SVG glyph strings (safe for SSR)
    markerIcons.ts  Leaflet div-icon factory (client-only)
    useProgress.ts  live IndexedDB hooks
    format.ts       small formatting helpers
public/data/
  map-config.json                 tile templates + bounds per game
  recipes.json items.json         crafting graph
  blueprints.json progression.json
  <game>/pois.json categories.json regions.json resources.json biome-info.json
scripts/
  mirror-tiles.mjs                 optional offline tile downloader
```

### A few implementation notes

- **Zero coordinate transform.** The map markers' `[lat, lng]` are standard Web-Mercator degrees for
  the same tile pyramid, so plain Leaflet (EPSG:3857) overlays tiles and markers perfectly — no custom
  projection.
- **In-game coordinates.** `lat/lng → game X/Z` is affine but a handful of deep-cave markers are
  outliers, so the fit uses **Theil–Sen** (median of pairwise slopes) instead of least squares.
- **Biome labels.** Placed at the polygon **pole of inaccessibility** (a self-contained polylabel), so
  labels stay inside concave / C-shaped biomes where an area centroid would fall outside.
- **SSR safety.** Leaflet touches `window` at import, so the icon glyphs are split into a pure-string
  module (`markerGlyphs.ts`, importable anywhere) and a separate Leaflet factory (`markerIcons.ts`,
  reached only through the `ssr:false` map component).

---

## Data sources & attribution

This is a personal, non-commercial, educational project. The bundled datasets and the marker/biome
artwork belong to their original sources — all credit to them:

- **Map markers, categories, biome regions, resource guide, and base tiles** — [Map Genie](https://mapgenie.io/subnautica).
- **Marker icons** — the icon set used by [subnauticamap.io](https://subnauticamap.io).
- **Biome encyclopedia** (depth, harvesting nodes, points of interest, photos) — subnauticamap.io and
  the [Subnautica Fandom wiki](https://subnautica.fandom.com) (CC-BY-SA); biome photos are hot-linked
  from the wiki.
- **Recipes / tech tree** — [datvm/SubnauticaExtractor](https://github.com/datvm/SubnauticaExtractor) (MIT).
- **Blueprint unlocks / progression** — derived from the Subnautica Fandom wiki.

Subnautica is a trademark of Unknown Worlds Entertainment; this project is not affiliated with or
endorsed by them, Map Genie, or subnautica​map.io. If you own any of the above and would like the
bundled data or assets removed, please open an issue.

## License

The **original source code** in this repository is licensed under the [MIT License](LICENSE).

MIT covers the code only. It does **not** cover the bundled data in `public/data/` or the third-party
marker/biome assets, which are not mine to relicense — those remain under their respective sources'
terms (see **Data sources & attribution** above): Map Genie's content is proprietary; wiki-derived text
and biome photos are CC-BY-SA; the recipe extractor is MIT. If you reuse this project, keep the code's
MIT notice and respect each data source's terms (and attribution) for anything under `public/data/`.
