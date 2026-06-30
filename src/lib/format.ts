/** "AdvancedWiringKit" -> "Advanced Wiring Kit". Best-effort; keeps runs of capitals + digits sane. */
export function camelToWords(s: string): string {
  return s
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/([a-zA-Z])(\d)/g, "$1 $2")
    .trim();
}

/** Strip the leading `**Coordinates:** ...` / `**Items of Interest:** ...` blocks for a cleaner summary. */
export function descriptionSummary(desc: string | null): string | null {
  if (!desc) return null;
  const firstPara = desc
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l && !l.startsWith("**") && !l.startsWith("-") && !l.startsWith("#"));
  return firstPara ?? null;
}

export function formatCoords(coords: [number, number, number] | null): string | null {
  if (!coords) return null;
  const [x, y, z] = coords;
  return `${x}, ${y}, ${z}`;
}

/** A stable, distinct accent color for a tech tab / station label. */
export function hashColor(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  const hue = Math.abs(h) % 360;
  return `hsl(${hue} 55% 55%)`;
}

export function pct(found: number, total: number): number {
  return total === 0 ? 0 : Math.round((found / total) * 100);
}

/** Normalize a region/biome title for keying into biome-info maps. */
export function normTitle(s: string): string {
  return s.toLowerCase().trim().replace(/\s+/g, " ");
}

/** Strip MediaWiki link syntax: "[[Seabases (Subnautica)|Seabases]]" -> "Seabases". */
export function cleanWiki(s: string | null | undefined): string {
  if (!s) return "";
  return s
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/'''?/g, "")
    .trim();
}
