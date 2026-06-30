#!/usr/bin/env node
// mirror-tiles.mjs — OPTIONAL offline tile mirror for the Subnautica companion map.
//
// Downloads the content tile pyramid from mapgenie's public CDN into
//   public/tiles/<game>/<tileset>/{z}/{x}/{y}.jpg
// using the per-zoom content bounds from public/data/map-config.json, so we only
// fetch the ~21k content tiles per tileset (z9-15) instead of the whole world.
//
// Tiles are PUBLIC, no-auth (Fastly+S3 CDN). No Referer / cookie / token needed.
// This is NOT run as part of the build — it's here for going fully offline later.
//
// Usage:
//   node scripts/mirror-tiles.mjs <game> [minZoom] [maxZoom] [tilesetKey]
//   node scripts/mirror-tiles.mjs subnautica 9 13
//   node scripts/mirror-tiles.mjs below-zero 9 15
//   node scripts/mirror-tiles.mjs subnautica 9 13 caves   # single tileset only
//
// game     : a key under "games" in map-config.json (subnautica | below-zero)
// minZoom  : default 9
// maxZoom  : default 15
// tileset  : optional tileSet key; if omitted, mirrors every tileset for the game.
//
// Behavior: concurrency 16, skips files that already exist, logs progress.

import { readFile, mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const CONFIG_PATH = resolve(ROOT, "public/data/map-config.json");
const TILES_ROOT = resolve(ROOT, "public/tiles");

const CONCURRENCY = 16;

async function exists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

function buildTileList(game, tileSets, boundsPerZoom, minZoom, maxZoom) {
  const jobs = [];
  for (const ts of tileSets) {
    for (let z = minZoom; z <= maxZoom; z++) {
      const b = boundsPerZoom[String(z)];
      if (!b) {
        console.warn(`  (no bounds for z${z} — skipping)`);
        continue;
      }
      for (let x = b.xmin; x <= b.xmax; x++) {
        for (let y = b.ymin; y <= b.ymax; y++) {
          const url = ts.url
            .replace("{z}", z)
            .replace("{x}", x)
            .replace("{y}", y);
          const dest = resolve(TILES_ROOT, game, ts.key, String(z), String(x), `${y}.jpg`);
          jobs.push({ url, dest });
        }
      }
    }
  }
  return jobs;
}

async function downloadOne(job, counters) {
  if (await exists(job.dest)) {
    counters.skipped++;
    return;
  }
  try {
    const res = await fetch(job.url);
    if (!res.ok) {
      counters.failed++;
      console.warn(`  HTTP ${res.status} ${job.url}`);
      return;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    await mkdir(dirname(job.dest), { recursive: true });
    await writeFile(job.dest, buf);
    counters.downloaded++;
    counters.bytes += buf.length;
  } catch (err) {
    counters.failed++;
    console.warn(`  ERROR ${job.url}: ${err.message}`);
  }
}

async function runPool(jobs, counters) {
  let next = 0;
  let lastLog = Date.now();
  async function worker() {
    while (next < jobs.length) {
      const i = next++;
      await downloadOne(jobs[i], counters);
      const done = counters.downloaded + counters.skipped + counters.failed;
      if (Date.now() - lastLog > 1000 || done === jobs.length) {
        lastLog = Date.now();
        const pct = ((done / jobs.length) * 100).toFixed(1);
        process.stdout.write(
          `\r  ${done}/${jobs.length} (${pct}%)  ` +
            `dl=${counters.downloaded} skip=${counters.skipped} fail=${counters.failed}`
        );
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  process.stdout.write("\n");
}

async function main() {
  const [game, minZoomArg, maxZoomArg, tilesetArg] = process.argv.slice(2);
  if (!game) {
    console.error(
      "Usage: node scripts/mirror-tiles.mjs <game> [minZoom=9] [maxZoom=15] [tilesetKey]"
    );
    process.exit(1);
  }
  const minZoom = minZoomArg ? Number(minZoomArg) : 9;
  const maxZoom = maxZoomArg ? Number(maxZoomArg) : 15;

  const config = JSON.parse(await readFile(CONFIG_PATH, "utf8"));
  const g = config.games[game];
  if (!g) {
    console.error(
      `Unknown game "${game}". Available: ${Object.keys(config.games).join(", ")}`
    );
    process.exit(1);
  }

  let tileSets = g.tileSets;
  if (tilesetArg) {
    tileSets = tileSets.filter((ts) => ts.key === tilesetArg);
    if (tileSets.length === 0) {
      console.error(
        `Unknown tileset "${tilesetArg}" for game "${game}". ` +
          `Available: ${g.tileSets.map((t) => t.key).join(", ")}`
      );
      process.exit(1);
    }
  }

  console.log(
    `Mirroring ${game} [${tileSets.map((t) => t.key).join(", ")}] z${minZoom}-${maxZoom}`
  );

  const jobs = buildTileList(game, tileSets, g.tileBoundsPerZoom, minZoom, maxZoom);
  console.log(`  ${jobs.length} tiles queued -> ${resolve(TILES_ROOT, game)}`);

  const counters = { downloaded: 0, skipped: 0, failed: 0, bytes: 0 };
  const t0 = Date.now();
  await runPool(jobs, counters);
  const secs = (Date.now() - t0) / 1000;
  const mm = String(Math.floor(secs / 60)).padStart(2, "0");
  const ss = String(Math.floor(secs % 60)).padStart(2, "0");
  const elapsed = secs >= 60 ? `${mm}:${ss}` : `${secs.toFixed(1)}s`;

  console.log(
    `Done in ${elapsed}: downloaded=${counters.downloaded} ` +
      `skipped=${counters.skipped} failed=${counters.failed} ` +
      `(${(counters.bytes / 1024 / 1024).toFixed(1)} MB)`
  );
  if (counters.failed > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
