import L from "leaflet";
import { pinHtml } from "./markerGlyphs";

const iconCache = new Map<string, L.DivIcon>();

/** Cached Leaflet div-icon (teardrop pin) for a category icon key + color. */
export function poiDivIcon(iconKey: string, color: string): L.DivIcon {
  const key = `${iconKey}|${color}`;
  let ic = iconCache.get(key);
  if (!ic) {
    ic = L.divIcon({
      className: "poi-pin",
      html: pinHtml(iconKey, color),
      iconSize: [26, 33],
      iconAnchor: [13, 33],
      tooltipAnchor: [0, -28],
      popupAnchor: [0, -30],
    });
    iconCache.set(key, ic);
  }
  return ic;
}
