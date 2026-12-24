#!/usr/bin/env node
/**
 * The story tests with their screenshots compared, on the ground the CI runs
 * on: the same Chromium, system and fonts, so a baseline made here is the
 * CI's to the pixel.
 *
 *     npm run screenshots                       # compare every pictured story, as the CI does
 *     npm run screenshots -- stories/actions/Button.stories.tsx
 *     npm run screenshots:update -- stories/actions/Button.stories.tsx
 *     npm run screenshots:update -- stories/actions/Button.stories.tsx -t Filled
 *
 * Whatever follows `--` is Vitest's: a file filter, `-t`. The
 * update writes the baselines of what it ran into `screenshots/`: run it on
 * what was changed on purpose, and commit the pictures with the change.
 *
 * Where it runs, the first that can:
 *
 * 1. On this machine, with no Docker, where it matches the Playwright image
 *    the CI runs in: the system, the pinned Playwright and its Chromium, every
 *    font file and the font configuration. What the image holds is recorded in
 *    `scripts/screenshots-image.json`.
 * 2. In that image, through Docker, on any other machine, after saying what
 *    differs. Its own Linux `node_modules` is kept apart from this checkout's,
 *    under `node_modules/.cache/md3-screenshots/`, and installed again only
 *    when the lockfile moves.
 * 3. Nowhere, without either: it says what differs, exits 1 and writes no
 *    baseline. The CI is then the way: a failed comparison keeps its actual
 *    image in the run's `screenshots-<shard>` artifact, and that image,
 *    renamed to the baseline's name, is the new baseline.
 *
 * The record moves with the Playwright package.json pins. In the new image:
 *
 *     docker run --rm -v "$PWD:/work" -w /work <image> \
 *       node scripts/screenshots.mjs --machine > scripts/screenshots-image.json
 *
 * `npm run storybook:check` holds the record to the pin, and in the CI, which
 * runs in the image, to the image itself.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** The Playwright image for the version package.json pins: the CI's too. */
export function imageFor(pkg) {
  const version = pkg.devDependencies?.playwright ?? "";
  if (!/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error(`playwright is not pinned to one version in package.json (${version}): no image could match it`);
  }
  return `mcr.microsoft.com/playwright:v${version}-noble`;
}

/**
 * Docker's `--user`, so what the container writes into the checkout is the
 * caller's. Not under rootless Docker: there the container's root is already
 * the caller, and any other user of its own cannot write to the mounted
 * folder. Nor where the system has no user ids (Windows).
 */
export function userFor(securityOptions, uid, gid) {
  if (uid === undefined || securityOptions.includes("name=rootless")) return [];
  return ["--user", `${uid}:${gid}`];
}

/**
 * What decides how a picture is drawn, read off the machine this runs on, in
 * the shape of `screenshots-image.json`. What cannot be read is left empty,
 * with why in `chromium`, and so differs.
 */
export async function machine() {
  const pkg = readJson("package.json");
  const here = { image: imageFor(pkg), system: `${process.platform} ${process.arch}` };
  if (process.platform !== "linux") return here;

  const release = readFileSync("/etc/os-release", "utf8");
  const field = (name) => release.match(new RegExp(`^${name}="?([^"\n]*)`, "m"))?.[1] ?? "";
  here.system = `${field("ID")} ${field("VERSION_ID")} ${process.arch}`;
  here.playwright = "none";
  here.chromium = "none";
  try {
    here.playwright = readJson("node_modules/playwright/package.json").version;
    // Started as the story tests start it, so the answer is the browser they
    // would draw with, and that this system can run it.
    const { chromium } = await import("playwright");
    const browser = await chromium.launch();
    here.chromium = browser.version();
    await browser.close();
  } catch (error) {
    here.chromium = `none that starts (${error.message.split("\n")[0]})`;
  }
  here.fonts = digests(lines("fc-list", ["--format", "%{file}\n"]));
  // The files fontconfig reads, a user's own included: `+ <path>: <what for>`.
  here.fontconfig = digests(
    lines("fc-conflist", []).flatMap((line) => line.match(/^\+ (.+?): /)?.[1] ?? []),
  );
  return here;
}

function readJson(file) {
  return JSON.parse(readFileSync(join(root, file), "utf8"));
}

/** What a command prints, a line each; nothing where it is not installed. */
function lines(command, args) {
  return (spawnSync(command, args, { encoding: "utf8" }).stdout ?? "").split("\n").filter(Boolean);
}

/** Each file by the digest of what it holds, sorted by path. */
function digests(files) {
  return Object.fromEntries(
    [...new Set(files)].sort().map((file) => [file, createHash("sha256").update(readFileSync(file)).digest("hex")]),
  );
}

/**
 * What of a machine is not the image's, a line each; none where it draws as
 * the CI does. On another system the rest differs with it, and is not listed.
 */
export function differences(here, image) {
  const not = (keys) =>
    keys.filter((key) => here[key] !== image[key]).map((key) => `${key}: ${here[key]}, not ${image[key]}`);
  if (here.system !== image.system) return not(["image", "system"]);
  const found = not(["image", "playwright", "chromium"]);
  for (const kind of ["fonts", "fontconfig"]) {
    const paths = [...new Set([...Object.keys(image[kind]), ...Object.keys(here[kind])])];
    const of = (what, keep) => {
      const some = paths.filter(keep);
      if (!some.length) return;
      const more = some.length > 5 ? ` and ${some.length - 5} more` : "";
      found.push(`${kind}: ${what} ${some.slice(0, 5).join(", ")}${more}`);
    };
    of("missing", (path) => !here[kind][path]);
    of("not in the image", (path) => !image[kind][path]);
    of("another version of", (path) => here[kind][path] && image[kind][path] && here[kind][path] !== image[kind][path]);
  }
  return found;
}

/** Where the pictures are drawn: `here`, in `docker`, or `nowhere`. */
export function placeFor(differs, dockerRuns) {
  if (!differs.length) return "here";
  return dockerRuns ? "docker" : "nowhere";
}

/**
 * The environment the story tests draw in on this machine: the caller's, in
 * the image's locale. Chromium takes its language, and fontconfig the font it
 * falls back to, from the locale, and a date field is drawn by it.
 */
export function drawingEnv(env) {
  const { LANGUAGE: _language, FC_LANG: _fcLang, ...rest } = env;
  return { ...rest, LANG: "C.UTF-8", LC_ALL: "C.UTF-8", CI: "1", MD3_SCREENSHOTS: "1" };
}

/** What `docker info` lists, or null where Docker is not there or not running. */
function securityOptions() {
  const info = spawnSync("docker", ["info", "--format", "{{json .SecurityOptions}}"], { encoding: "utf8" });
  if (info.status !== 0) return null;
  return JSON.parse(info.stdout) ?? [];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const here = await machine();
  if (args[0] === "--machine") console.log(JSON.stringify(here, null, 2));
  else process.exitCode = run(here, args);
}

function run(here, args) {
  const differs = differences(here, readJson("scripts/screenshots-image.json"));
  const options = differs.length ? securityOptions() : null;
  const place = placeFor(differs, options !== null);

  if (place === "here") {
    console.log(`Story tests with screenshots, on this machine: it matches ${here.image}`);
    return spawnSync("npx", ["vitest", "run", ...args], { cwd: root, env: drawingEnv(process.env), stdio: "inherit" }).status ?? 1;
  }

  console.error(`This machine does not draw as ${here.image} does:\n${differs.map((line) => `  ${line}\n`).join("")}`);
  if (place === "docker") return runInDocker(here.image, options, args);
  console.error(
    "Docker is not running here either, so nothing was compared and no baseline was written.\n" +
      "Push the branch: the CI run's screenshots-1 and screenshots-2 artifacts hold each changed\n" +
      'picture (docs/catalog-and-tests.md, "Screenshots").',
  );
  return 1;
}

function runInDocker(image, options, args) {
  const modules = join(root, "node_modules", ".cache", "md3-screenshots", "node_modules");
  mkdirSync(modules, { recursive: true });

  const user = userFor(options, process.getuid?.(), process.getgid?.());
  const inside = [
    "set -e",
    // Installed again only when the lockfile moved since the last install.
    "if ! cmp -s package-lock.json node_modules/.md3-lock; then",
    "  npm ci --no-audit --no-fund --ignore-scripts",
    "  cp package-lock.json node_modules/.md3-lock",
    "fi",
    'exec npx vitest run "$@"',
  ].join("\n");

  console.log(`Story tests with screenshots, in ${image}`);
  const docker = spawnSync(
    "docker",
    [
      "run", "--rm", "--init", "--ipc=host",
      ...user,
      "-e", "HOME=/tmp/home",
      "-e", "CI=1",
      "-e", "MD3_SCREENSHOTS=1",
      // Handed on only where the caller set it: one tab otherwise.
      "-e", "MD3_STORY_TABS",
      "-v", `${root}:/work`,
      "-v", `${modules}:/work/node_modules`,
      "-w", "/work",
      image,
      "bash", "-c", inside, "screenshots", ...args,
    ],
    { stdio: "inherit" },
  );
  return docker.status ?? 1;
}
