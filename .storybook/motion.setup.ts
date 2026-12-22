/**
 * Every story keeps the kit's motion rule (`DESIGN.md`, "Motion").
 *
 * After a story has rendered, played, passed axe and had its pictures taken
 * (`screenshot.setup.ts`), what the page would animate is read twice: as it
 * is, where nothing may last past 350 ms or repeat but the four named
 * exceptions, and under `prefers-reduced-motion: reduce`, where nothing may
 * move at all. `stories/interactions/motion-reading.ts` says how that is
 * read.
 *
 * Under both presets, unlike the focus walk: a preset writes its own
 * durations and curves.
 *
 * A story that moves longer on purpose says so with the tag
 * `no-motion-check` and its reason in `parameters.motion.reason`.
 *
 * It is listed between `focus.setup.ts` and `screenshot.setup.ts` in
 * `vitest.config.ts`: hooks run last-registered first, so this one runs after
 * the pictures and before the walk, whose keys may close what a story left
 * open.
 */
import { afterEach } from "vitest";
import { commands } from "vitest/browser";

import { motionMisses } from "../stories/interactions/motion-reading";

type StoryInContext = {
  id: string;
  tags: string[];
  parameters: { motion?: { reason?: string } };
};

/** Misses written out in one failure: a page of buttons repeats one line. */
const SAID = 8;

afterEach(async (context) => {
  const story = (context as { story?: StoryInContext }).story;
  if (!story) return;
  // A story that already failed has said what is wrong.
  if (context.task.result?.errors?.length) return;
  if (story.tags.includes("no-motion-check")) {
    if (!story.parameters.motion?.reason) {
      throw new Error(
        `${story.id} is tagged no-motion-check without saying why: give parameters.motion.reason`,
      );
    }
    return;
  }

  const misses = motionMisses();
  await commands.reducedMotion(true);
  try {
    misses.push(...motionMisses(document.body, { reduced: true }));
  } finally {
    await commands.reducedMotion(false);
  }
  if (misses.length) {
    const more = misses.length - SAID;
    throw new Error(
      `MOTION ${story.id}: ${misses.slice(0, SAID).join("; ")}${more > 0 ? `; and ${more} more` : ""}`,
    );
  }
});
