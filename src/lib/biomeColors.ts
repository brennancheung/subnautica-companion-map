// Per-biome fill palette, ADJACENCY-AWARE: biomes whose polygons physically
// touch on the map are pushed as far apart in HUE as the adjacency graph allows
// (graph coloring on the hue wheel, maximizing the minimum hue gap over touching
// edges). Lightness varies (53/57/61%) so any near-hue non-touching pairs still
// separate. Colors read well as an 80%-opacity fill over the dark map (#06141f).
// Generated deterministically; titles must match region titles exactly; unknown
// titles fall back to a stable hash hue in the same S/L range.

const SUBNAUTICA: Record<string, string> = {
  "Blood Kelp Zone": "hsl(64 62% 53%)",
  "Bulb Zone": "hsl(280 62% 53%)",
  "Crag Field": "hsl(117 62% 61%)",
  "Crash Zone": "hsl(207 62% 53%)",
  "Crashed Ship": "hsl(351 62% 57%)",
  "Dunes": "hsl(207 62% 57%)",
  "Floating Island": "hsl(279 62% 61%)",
  "Grand Reef": "hsl(27 62% 57%)",
  "Grassy Plateaus": "hsl(350 62% 53%)",
  "Inactive Lava Zone": "hsl(135 62% 53%)",
  "Jellyshroom Caves": "hsl(225 62% 53%)",
  "Kelp Forest": "hsl(278 62% 57%)",
  "Lava Lakes": "hsl(315 62% 61%)",
  "Lost River": "hsl(22 62% 53%)",
  "Mountain Island": "hsl(64 62% 57%)",
  "Mountains": "hsl(352 62% 61%)",
  "Mushroom Forest": "hsl(136 62% 57%)",
  "Safe Shallows": "hsl(63 62% 61%)",
  "Sea Treader Path": "hsl(297 62% 57%)",
  "Sparse Reef": "hsl(171 62% 61%)",
  "Underwater Islands": "hsl(207 62% 61%)",
};

const BELOW_ZERO: Record<string, string> = {
  "Arctic Spires": "hsl(96 62% 61%)",
  "Crystal Caves": "hsl(256 62% 57%)",
  "Deep Crystal Caves": "hsl(256 62% 61%)",
  "Deep Lilypads Caves": "hsl(76 62% 61%)",
  "Deep Twisty Bridges": "hsl(45 62% 57%)",
  "Delta Island": "hsl(10 62% 57%)",
  "East Arctic": "hsl(259 62% 53%)",
  "Fabricator Caverns": "hsl(76 62% 53%)",
  "Glacial Basin": "hsl(295 62% 53%)",
  "Glacial Basin Underwater": "hsl(115 62% 61%)",
  "Glacial Bay": "hsl(187 62% 61%)",
  "Glacial Connection": "hsl(340 62% 57%)",
  "Kelp Forest": "hsl(277 62% 57%)",
  "Koppa Mining Site": "hsl(76 62% 57%)",
  "Lilypad Islands": "hsl(10 62% 61%)",
  "Outpost Zero": "hsl(186 62% 57%)",
  "Purple Vents": "hsl(100 62% 57%)",
  "Sparse Arctic": "hsl(6 62% 53%)",
  "Thermal Spires": "hsl(189 62% 53%)",
  "Tree Spires": "hsl(280 62% 61%)",
  "Twisty Bridges": "hsl(98 62% 53%)",
  "West Arctic": "hsl(43 62% 53%)",
  "World Edge": "hsl(151 62% 53%)",
};

function hashHue(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h) % 360;
}

/** Stable fill color for a biome title. `game` selects the curated palette. */
export function biomeColor(title: string, game: "subnautica" | "below-zero"): string {
  const table = game === "below-zero" ? BELOW_ZERO : SUBNAUTICA;
  return table[title] ?? `hsl(${hashHue(title)} 62% 56%)`;
}
