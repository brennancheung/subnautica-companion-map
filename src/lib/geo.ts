import type { Feature, GeoJsonObject, Geometry, Position } from "geojson";
import type { AxisFit, BiomeGeo, CoordTransform, Poi, Region } from "./types";

type Ring = [number, number][];

// ---------------------------------------------------------------------------
// Robust linear fit (Theil–Sen): median of pairwise slopes, median intercept.
// Map Genie's lat/lng <-> in-game coords is affine, but a handful of POI
// coordinates parsed from descriptions are deep-cave outliers, so least
// squares is unreliable — Theil–Sen ignores them.
// ---------------------------------------------------------------------------
function median(arr: number[]): number {
  const a = [...arr].sort((x, y) => x - y);
  const n = a.length;
  if (n === 0) return 0;
  return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2;
}

function theilSen(pairs: [number, number][]): AxisFit | null {
  if (pairs.length < 2) return null;
  const slopes: number[] = [];
  for (let i = 0; i < pairs.length; i++) {
    for (let j = i + 1; j < pairs.length; j++) {
      const dx = pairs[j][0] - pairs[i][0];
      if (dx !== 0) slopes.push((pairs[j][1] - pairs[i][1]) / dx);
    }
  }
  if (slopes.length === 0) return null;
  const m = median(slopes);
  const b = median(pairs.map(([x, y]) => y - m * x));
  return { m, b };
}

/** Fit map lat/lng -> in-game (x, z) from POIs that carry both. */
export function fitCoordTransform(pois: Poi[]): CoordTransform | null {
  const withCoords = pois.filter((p) => p.coords);
  if (withCoords.length < 2) return null;
  const x = theilSen(withCoords.map((p) => [p.lng, p.coords![0]] as [number, number]));
  const z = theilSen(withCoords.map((p) => [p.lat, p.coords![2]] as [number, number]));
  if (!x || !z) return null;
  return { x, z };
}

export function latLngToGameXZ(t: CoordTransform, lat: number, lng: number): { x: number; z: number } {
  return { x: Math.round(t.x.m * lng + t.x.b), z: Math.round(t.z.m * lat + t.z.b) };
}

// ---------------------------------------------------------------------------
// Biome polygon geometry: outer rings, bbox, label anchor (pole of
// inaccessibility), hit test.
// ---------------------------------------------------------------------------
function extractOuterRings(geojson: GeoJsonObject | null): Ring[] {
  if (!geojson) return [];
  const geom: Geometry | null =
    geojson.type === "Feature" ? (geojson as Feature).geometry : (geojson as Geometry);
  if (!geom) return [];
  const toRing = (r: Position[]): Ring => r.map((p) => [p[0], p[1]] as [number, number]);
  if (geom.type === "Polygon") {
    return geom.coordinates[0] ? [toRing(geom.coordinates[0])] : [];
  }
  if (geom.type === "MultiPolygon") {
    const rings: Ring[] = [];
    for (const poly of geom.coordinates) if (poly[0]) rings.push(toRing(poly[0]));
    return rings;
  }
  return [];
}

function ringAreaCentroid(ring: Ring): { area: number; cx: number; cy: number } {
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[i + 1];
    const cross = x0 * y1 - x1 * y0;
    a += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  a *= 0.5;
  if (Math.abs(a) < 1e-12) {
    let sx = 0;
    let sy = 0;
    for (const [x, y] of ring) {
      sx += x;
      sy += y;
    }
    const n = ring.length || 1;
    return { area: 0, cx: sx / n, cy: sy / n };
  }
  return { area: Math.abs(a), cx: cx / (6 * a), cy: cy / (6 * a) };
}

// ---------------------------------------------------------------------------
// Pole of inaccessibility (polylabel): the interior point farthest from any
// edge. Always lands inside the polygon and in its largest open area, so labels
// don't fall outside concave / C-shaped biomes the way an area centroid can.
// Self-contained port of Mapbox's polylabel; rings are [lng, lat].
// ---------------------------------------------------------------------------

/** Squared distance from point (px,py) to segment (ax,ay)->(bx,by). */
function segDistSq(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  let dx = bx - ax;
  let dy = by - ay;
  if (dx !== 0 || dy !== 0) {
    const t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy);
    if (t > 1) {
      ax = bx;
      ay = by;
    } else if (t > 0) {
      ax += dx * t;
      ay += dy * t;
    }
  }
  dx = px - ax;
  dy = py - ay;
  return dx * dx + dy * dy;
}

/** Signed distance from (x,y) to the ring: positive inside, negative outside. */
function pointToRingDist(x: number, y: number, ring: Ring): number {
  let inside = false;
  let minSq = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    const d = segDistSq(x, y, xi, yi, xj, yj);
    if (d < minSq) minSq = d;
  }
  return (inside ? 1 : -1) * Math.sqrt(minSq);
}

/** A square search cell: center (x,y), half-size h, center distance d, and the
 * best distance reachable anywhere inside it (max). */
interface Cell {
  x: number;
  y: number;
  h: number;
  d: number;
  max: number;
}

function makeCell(x: number, y: number, h: number, ring: Ring): Cell {
  const d = pointToRingDist(x, y, ring);
  return { x, y, h, d, max: d + h * Math.SQRT2 };
}

/** Pole of inaccessibility of a single ring, returned as [lng, lat]. */
function polylabel(ring: Ring): [number, number] {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of ring) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const width = maxX - minX;
  const height = maxY - minY;
  const cellSize = Math.min(width, height);
  if (cellSize === 0) return [minX, minY];
  const h = cellSize / 2;
  // Stop refining once cells can't beat the best by more than this. Derived from
  // the bbox so it scales with biome size; floored so tiny biomes still finish.
  const precision = Math.max(cellSize / 200, 1e-9);

  // Priority queue of cells kept sorted ascending by `max`; we pop the tail
  // (the most promising cell) each step. Insert via binary search.
  const queue: Cell[] = [];
  const push = (c: Cell): void => {
    let lo = 0;
    let hi = queue.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (queue[mid].max < c.max) lo = mid + 1;
      else hi = mid;
    }
    queue.splice(lo, 0, c);
  };

  // Seed with a regular grid covering the bbox.
  for (let x = minX; x < maxX; x += cellSize) {
    for (let y = minY; y < maxY; y += cellSize) {
      push(makeCell(x + h, y + h, h, ring));
    }
  }

  // First guesses: bbox center and the area centroid (often near the pole).
  let best = makeCell(minX + width / 2, minY + height / 2, 0, ring);
  const ac = ringAreaCentroid(ring);
  const centroidCell = makeCell(ac.cx, ac.cy, 0, ring);
  if (centroidCell.d > best.d) best = centroidCell;

  while (queue.length > 0) {
    const cell = queue.pop() as Cell;
    if (cell.d > best.d) best = cell;
    // Cell can't contain a better point than we already have — discard it.
    if (cell.max - best.d <= precision) continue;
    // Otherwise split into four quadrants and keep searching.
    const nh = cell.h / 2;
    push(makeCell(cell.x - nh, cell.y - nh, nh, ring));
    push(makeCell(cell.x + nh, cell.y - nh, nh, ring));
    push(makeCell(cell.x - nh, cell.y + nh, nh, ring));
    push(makeCell(cell.x + nh, cell.y + nh, nh, ring));
  }

  return [best.x, best.y];
}

export function buildBiomeGeo(regions: Region[]): BiomeGeo[] {
  const out: BiomeGeo[] = [];
  for (const region of regions) {
    const rings = extractOuterRings(region.geojson);
    if (rings.length === 0) continue;
    let minLng = Infinity;
    let minLat = Infinity;
    let maxLng = -Infinity;
    let maxLat = -Infinity;
    for (const ring of rings) {
      for (const [lng, lat] of ring) {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
    }
    // Anchor the label at the pole of inaccessibility of the largest-area ring,
    // so it stays inside concave biomes where an area centroid can fall outside.
    let bestRing: Ring | null = null;
    let bestArea = -1;
    for (const ring of rings) {
      const { area } = ringAreaCentroid(ring);
      if (area > bestArea) {
        bestArea = area;
        bestRing = ring;
      }
    }
    const pole: [number, number] = bestRing
      ? polylabel(bestRing)
      : [(minLng + maxLng) / 2, (minLat + maxLat) / 2];
    out.push({
      id: region.id,
      title: region.title,
      rings,
      bbox: [minLng, minLat, maxLng, maxLat],
      centroid: [pole[1], pole[0]],
    });
  }
  return out;
}

function pointInRing(lng: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** First biome whose polygon contains [lat, lng], or null. */
export function biomeAt(geos: BiomeGeo[], lat: number, lng: number): BiomeGeo | null {
  for (const g of geos) {
    const [minLng, minLat, maxLng, maxLat] = g.bbox;
    if (lng < minLng || lng > maxLng || lat < minLat || lat > maxLat) continue;
    for (const ring of g.rings) if (pointInRing(lng, lat, ring)) return g;
  }
  return null;
}
