import path from "node:path";
import { fileURLToPath } from "node:url";

import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import type { BrowserCommand } from "vitest/node";
import { defineConfig } from "vitest/config";

import { PICTURED_PRESET } from "./scripts/pictured.mjs";
import { storyTabs } from "./scripts/story-tabs.mjs";

const dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Where the pictures live: `screenshots/material/<story-id>.dark.png`,
 * committed, and the actual and diff images of a failed comparison under
 * `.vitest-attachments/screenshots/`, which the CI keeps on a failure. Which
 * stories keep one is `scripts/pictured.mjs`. See
 * `.storybook/screenshot.setup.ts`, and `scripts/screenshots.mjs` for the one
 * command that updates them.
 */
type Picture = { arg: string; ext: string; root: string };
const pictureIn =
  (dir: string) =>
  ({ arg, ext, root }: Picture) => {
    // The setup file names a picture `<story-id with "--" as "__">/<theme>`,
    // since Vitest's own name for it keeps only word characters and single
    // hyphens: a story id's `--` is written back here.
    const [id = arg, theme] = arg.split("/");
    return path.join(root, dir, PICTURED_PRESET, `${id.replaceAll("__", "--")}.${theme}${ext}`);
  };

/** Holds the page still for its screenshot: the kit's moving parts honour it. */
const reducedMotion: BrowserCommand<[on: boolean]> = async ({ page }, on) => {
  await page.emulateMedia({ reducedMotion: on ? "reduce" : "no-preference" });
};

/**
 * Holds the network still for the screenshots: a story's picture from another
 * site (the Card's and Carousel's photographs) is drawn as one fixed image,
 * and any other request leaving the test server is refused. A picture then
 * changes with the kit, never with what a host served that day.
 */
const PHOTO = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="#7d8fa3"/><path d="M0 800 L1200 0 V800 Z" fill="#3d4a57"/></svg>`;
const held = new WeakSet<object>();
const holdTheNetwork: BrowserCommand<[]> = async ({ page, context }) => {
  if (held.has(context)) return;
  held.add(context);
  const origin = new URL(page.url()).origin;
  await context.route(
    (url) => /^https?:$/.test(url.protocol) && url.origin !== origin,
    (route) =>
      route.request().resourceType() === "image"
        ? route.fulfill({ contentType: "image/svg+xml", body: PHOTO })
        : route.abort(),
  );
};

/**
 * The kit's quality net: every story is a test.
 *
 * `storybookTest` turns each story in `stories/` into a Vitest test — it
 * renders the story and, where the story has one, runs its `play` function.
 * `@storybook/addon-a11y` is configured in `.storybook/preview.ts` with
 * `test: "error"`, so axe runs against every rendered story too and a
 * violation fails the run.
 *
 * It runs in a real Chromium through Playwright rather than jsdom, for two
 * reasons that matter here: React Aria's overlays, focus management and
 * pointer handling need a real browser to behave like the product, and axe
 * cannot check colour contrast without layout.
 *
 *     npm run test-storybook
 *
 * Once, under the shipped Material tokens: what is tested is the kit's
 * defaults on React Aria's states, and a project's look over those defaults
 * (the `Project identity` stories). The Editorial preset is an example, in
 * the catalog's toolbar, and nothing here runs under it. A project answers
 * for the contrast of its own colours, with the generator's warning.
 *
 * Inside the Playwright image (`MD3_SCREENSHOTS`, set by the CI and by
 * `npm run screenshots`), a catalog or identity story's page is also compared
 * to its baseline in `screenshots/`: see `pictureIn` above and
 * `.storybook/screenshot.setup.ts`.
 */
export default defineConfig({
  plugins: [
    storybookTest({ configDir: path.join(dirname, ".storybook") }),
  ],
  test: {
    // One browser, one tab, unless `MD3_STORY_TABS` asks for more
    // (`scripts/story-tabs.mjs`). Left to itself Vitest opens a tab a core, up
    // to 12: two such runs at once took a 20 GB WSL box down on 2026-08-28.
    //
    // Measured on the CI's runner, GitHub's standard public one (4 cores,
    // 16 GB), in the Playwright image with the screenshots compared
    // (2026-12-24, 151 files / 874 tests; RAM is the whole machine's, about
    // 1.8 GB before the tests start):
    //
    //     tabs   wall             peak RAM         peak load
    //     1      775s             3.9 GB           2.4
    //     2      379s             5.1 GB           3.0
    //     3      269s             5.7 GB           4.1
    //     4      248s and 298s    6.4 and 5.5 GB   5.8 and 6.6
    //     6      239s and 220s    6.9 and 7.3 GB   8.2 and 9.1
    //
    // Past 3 tabs the four cores are full: little is gained, and what a story
    // does late on a busy machine shows. So the CI cuts the files into two
    // shards, each on a runner of its own at 2 tabs: 174s to 221s a shard over
    // eight runs. The two were measured at 3 tabs too: 126s and 195s.
    //
    // The knob is the variable, not `--maxWorkers`: the browser pool reads the
    // count off the project's own config, which sets it here.
    maxWorkers: storyTabs(process.env),
    // Storybook's add-on turns the test server's file writing off unless this
    // file sets it, and a failed comparison then ends in "Couldn't write file
    // to fs" and leaves no actual or diff picture.
    api: { allowWrite: true },
    // A catalog story's screenshot, after it played and passed axe. Compared only
    // inside the Playwright image (`MD3_SCREENSHOTS`), where the baselines
    // were made: see `.storybook/screenshot.setup.ts`. An array, never a
    // string: `storybookTest` copies a string into its own list, the merge
    // adds it again, and every hook in it then runs twice.
    // `focus.setup.ts` first: hooks run last-registered first, so its walk
    // of each story's tab stops comes after the pictures are taken. Between
    // them, `motion.setup.ts` reads what the story would animate, before a
    // key of that walk closes what it left open.
    setupFiles: [
      "./.storybook/focus.setup.ts",
      "./.storybook/motion.setup.ts",
      "./.storybook/screenshot.setup.ts",
    ],
    provide: { md3Screenshots: Boolean(process.env.MD3_SCREENSHOTS) },
    // One project, by the name `--project=material` asks for.
    projects: [{ extends: true, test: { name: "material" } }],
    browser: {
      enabled: true,
      headless: true,
      // One zone for every run, so the day `screenshot.setup.ts` pins is the
      // same day wherever the tests run.
      provider: playwright({ contextOptions: { timezoneId: "UTC" } }),
      instances: [{ browser: "chromium" }],
      commands: { reducedMotion, holdTheNetwork },
      expect: {
        toMatchScreenshot: {
          resolveScreenshotPath: pictureIn("screenshots"),
          resolveDiffPath: pictureIn(".vitest-attachments/screenshots"),
        },
      },
    },
  },
});
