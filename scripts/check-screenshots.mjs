#!/usr/bin/env node
/**
 * The baselines in `screenshots/` are the catalog's, one for one: every story
 * that keeps a picture (`scripts/pictured.mjs`) has its one, in dark, and
 * nothing else is there: no picture left behind by a story renamed or
 * removed, none of a behaviour test, of another preset or in light.
 *
 *     node scripts/check-screenshots.mjs storybook-static/index.json
 *
 * Reads the index `npm run build-storybook` writes, so the CI runs it after
 * the build. A missing picture also fails its story's comparison; a picture
 * left behind fails nowhere else.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { isPictured, PICTURED_PRESET, PICTURED_THEME } from "./pictured.mjs";

/** The ids of the stories whose pictures are compared. */
export function comparedStories(index) {
  return Object.values(index.entries)
    .filter((e) => e.type === "story" && e.tags.includes("test") && !e.tags.includes("no-screenshot"))
    .filter((e) => isPictured(e.id))
    .map((e) => e.id);
}

/** What is missing and what is left behind, as paths under `screenshots/`. */
export function compare(ids, files) {
  const expected = new Set(ids.map((id) => `${PICTURED_PRESET}/${id}.${PICTURED_THEME}.png`));
  const present = new Set(files);
  return {
    missing: [...expected].filter((f) => !present.has(f)).sort(),
    orphaned: [...present].filter((f) => !expected.has(f)).sort(),
  };
}

/** Every file under `dir`, whatever its folder: a preset's that is gone too. */
export function listed(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => relative(dir, join(e.parentPath, e.name)).split(sep).join("/"));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [indexPath] = process.argv.slice(2);
  if (!indexPath) {
    console.error("usage: node scripts/check-screenshots.mjs <storybook-static/index.json>");
    process.exit(2);
  }
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const ids = comparedStories(JSON.parse(readFileSync(indexPath, "utf8")));
  const { missing, orphaned } = compare(ids, listed(join(root, "screenshots")));
  for (const f of missing) console.error(`missing: screenshots/${f} (npm run screenshots:update)`);
  for (const f of orphaned) console.error(`no story keeps it: screenshots/${f} (delete it)`);
  if (missing.length || orphaned.length) process.exit(1);
  console.log(`${ids.length} pictured stories, one baseline each, none left behind`);
}
