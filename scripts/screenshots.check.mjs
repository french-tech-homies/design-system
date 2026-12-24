/* =============================================================================
   Rule checks for the screenshot baselines (scripts/screenshots.mjs,
   scripts/check-screenshots.mjs, scripts/screenshots-report.mjs).

     npm run storybook:check     # node's test runner, with the serve checks

   No story is drawn and no Docker runs here: the image a baseline is made in,
   the one the CI compares in, which machine draws as it does, and what counts
   as a missing or left-behind picture. In the CI, which runs in the image, the
   record of it is held to the image, whose browser starts for that.
   ========================================================================== */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { compare, comparedStories, listed } from "./check-screenshots.mjs";
import { failures } from "./screenshots-report.mjs";
import { differences, drawingEnv, imageFor, machine, placeFor, userFor } from "./screenshots.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const read = (file) => readFileSync(join(root, file), "utf8");

test("the baselines are made in the image the CI compares in", () => {
  const image = imageFor(JSON.parse(read("package.json")));
  const ci = [...read(".github/workflows/checks.yml").matchAll(/^\s+image:\s*(\S+)\s*$/gm)];
  assert.ok(ci.length, "checks.yml names no container image");
  for (const [, container] of ci) {
    assert.equal(container, image, "a container of checks.yml is not the image package.json's playwright pins");
  }
});

test("the image follows the Playwright that is installed", () => {
  const pkg = JSON.parse(read("package.json"));
  const lock = JSON.parse(read("package-lock.json"));
  assert.equal(lock.packages["node_modules/playwright"].version, pkg.devDependencies.playwright);
});

test("a Playwright range has no image: it is refused", () => {
  assert.throws(() => imageFor({ devDependencies: { playwright: "^1.60.0" } }), /not pinned/);
  assert.equal(
    imageFor({ devDependencies: { playwright: "1.60.0" } }),
    "mcr.microsoft.com/playwright:v1.60.0-noble",
  );
});

test("the container writes as the caller, except under rootless Docker, whose root is the caller", () => {
  assert.deepEqual(userFor(["name=seccomp,profile=builtin"], 1000, 1000), ["--user", "1000:1000"]);
  assert.deepEqual(userFor(["name=seccomp,profile=builtin", "name=rootless"], 1000, 1000), []);
  assert.deepEqual(userFor(["name=seccomp,profile=builtin"], undefined, undefined), []);
});

const image = JSON.parse(read("scripts/screenshots-image.json"));
const [aFont] = Object.keys(image.fonts);
const without = (files, path) => Object.fromEntries(Object.entries(files).filter(([file]) => file !== path));

test("the record is of the image package.json's playwright pins", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.equal(image.image, imageFor(pkg));
  assert.equal(image.playwright, pkg.devDependencies.playwright);
});

test(
  "the record is what the image holds",
  { skip: process.env.GITHUB_ACTIONS !== "true" && "only the CI is known to run in the image" },
  async () => assert.deepEqual(await machine(), image),
);

for (const [name, here, about] of [
  ["a matching machine", image, []],
  ["another system", { image: image.image, system: "darwin arm64" }, ["system"]],
  ["no browser", { ...image, chromium: "none" }, ["chromium"]],
  ["another Playwright", { ...image, playwright: "1.0.0" }, ["playwright"]],
  ["a record of another image", { ...image, image: "playwright:next" }, ["image"]],
  ["a font missing", { ...image, fonts: without(image.fonts, aFont) }, ["fonts"]],
  ["a font more", { ...image, fonts: { ...image.fonts, "/home/a/.fonts/Own.ttf": "0" } }, ["fonts"]],
  ["a font of another version", { ...image, fonts: { ...image.fonts, [aFont]: "0" } }, ["fonts"]],
  ["a font setting more", { ...image, fontconfig: { ...image.fontconfig, "/etc/fonts/local.conf": "0" } }, ["fontconfig"]],
]) {
  test(`${name}: ${about.length ? "Docker draws, or nothing does" : "it draws, Docker or not"}`, () => {
    const differs = differences(here, image);
    assert.deepEqual(differs.map((line) => line.split(":")[0]), about);
    assert.equal(placeFor(differs, true), about.length ? "docker" : "here");
    assert.equal(placeFor(differs, false), about.length ? "nowhere" : "here");
  });
}

test("this machine draws in the image's locale, whatever the caller's", () => {
  const caller = { LANG: "fr_FR.UTF-8", LC_ALL: "fr_FR.UTF-8", LANGUAGE: "fr", FC_LANG: "fr", MD3_STORY_TABS: "2" };
  assert.deepEqual(drawingEnv(caller), {
    LANG: "C.UTF-8", LC_ALL: "C.UTF-8", CI: "1", MD3_SCREENSHOTS: "1", MD3_STORY_TABS: "2",
  });
});

// The commands the script may start stand in a folder that is the whole PATH:
// with no fc-list there, the machine has none of the image's fonts.
for (const [name, dockerRuns] of [["no Docker: nothing is drawn or written", false], ["Docker: it draws there", true]]) {
  test(`an update on a machine that does not match, with ${name}`, () => {
    const bin = mkdtempSync(join(tmpdir(), "md3-bin-"));
    const stub = (command, body) => writeFileSync(join(bin, command), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
    stub("npx", `: > "${bin}/drew-here"`);
    if (dockerRuns) stub("docker", `if [ "$1" = info ]; then echo '[]'; else echo "$@" > "${bin}/drew-in-docker"; fi`);
    const story = "stories/actions/Button.stories.tsx";
    const update = spawnSync(process.execPath, [join(root, "scripts/screenshots.mjs"), "--update=all", story], {
      env: { ...process.env, PATH: bin },
      encoding: "utf8",
    });
    assert.equal(update.status, dockerRuns ? 0 : 1, update.stderr);
    assert.equal(existsSync(join(bin, "drew-here")), false);
    assert.equal(existsSync(join(bin, "drew-in-docker")), dockerRuns);
    if (dockerRuns) {
      assert.ok(readFileSync(join(bin, "drew-in-docker"), "utf8").trimEnd().endsWith(`--update=all ${story}`));
    } else {
      assert.match(update.stderr, /screenshots-1/);
    }
  });
}

test("a catalog story has one picture, a behaviour test none, and nothing else is kept", () => {
  const index = {
    entries: {
      "a--one": { type: "story", id: "a--one", tags: ["dev", "test"] },
      "a--moving": { type: "story", id: "a--moving", tags: ["dev", "test", "no-screenshot"] },
      "a--untested": { type: "story", id: "a--untested", tags: ["dev"] },
      "a-project-identity--cut": { type: "story", id: "a-project-identity--cut", tags: ["dev", "test"] },
      "md3-interactions-fields--types": { type: "story", id: "md3-interactions-fields--types", tags: ["dev", "test"] },
      "md3-your-theme--page": { type: "story", id: "md3-your-theme--page", tags: ["dev", "test"] },
      "a--docs": { type: "docs", id: "a--docs", tags: ["dev", "test"] },
    },
  };
  const ids = comparedStories(index);
  assert.deepEqual(ids, ["a--one", "a-project-identity--cut"]);
  const whole = ["material/a--one.dark.png", "material/a-project-identity--cut.dark.png"];
  assert.deepEqual(compare(ids, whole), { missing: [], orphaned: [] });
  const left = [
    "editorial/a--one.dark.png",
    "material/a--gone.dark.png",
    "material/a--one.light.png",
    "material/md3-interactions-fields--types.dark.png",
  ];
  assert.deepEqual(compare(ids, [...whole.slice(1), ...left]), {
    missing: ["material/a--one.dark.png"],
    orphaned: left,
  });
});

test("a picture is found in whatever folder it was left", () => {
  const dir = mkdtempSync(join(tmpdir(), "md3-shots-"));
  for (const preset of ["material", "editorial"]) {
    mkdirSync(join(dir, preset));
    writeFileSync(join(dir, preset, "a--one.dark.png"), "");
  }
  assert.deepEqual(listed(dir).sort(), ["editorial/a--one.dark.png", "material/a--one.dark.png"]);
});

test("a failed comparison is found by its actual image, a story with no baseline by its new one", () => {
  const dir = mkdtempSync(join(tmpdir(), "md3-shots-"));
  mkdirSync(join(dir, "material"));
  for (const f of ["x--y.dark-actual.png", "x--y.dark-diff.png", "x--z.light-reference.png"]) {
    writeFileSync(join(dir, "material", f), "");
  }
  assert.deepEqual(failures(dir), [
    { preset: "material", name: "x--y.dark", actual: "x--y.dark-actual.png" },
    { preset: "material", name: "x--z.light", actual: "x--z.light-reference.png" },
  ]);
  assert.deepEqual(failures(join(dir, "none")), []);
});
