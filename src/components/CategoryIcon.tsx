"use client";

import { glyphSvg } from "@/lib/markerGlyphs";

/** Small category glyph in a tinted rounded swatch. */
export default function CategoryIcon({
  iconKey,
  color,
  size = 15,
}: {
  iconKey: string;
  color?: string;
  size?: number;
}) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded"
      style={{
        width: size + 8,
        height: size + 8,
        background: color ? `${color}2e` : "transparent",
        color: color ?? "var(--text)",
      }}
      dangerouslySetInnerHTML={{ __html: glyphSvg(iconKey, size, "currentColor") }}
    />
  );
}
