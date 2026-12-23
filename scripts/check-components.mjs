#!/usr/bin/env node
/* =============================================================================
   Every component is Material's or one of the kit's own, and says which

     node scripts/check-components.mjs
     npm run registry:check-install     # the same rules, as tests

   The kit is Material 3's implementation. Beside what Material's
   specification describes it ships a named group of components of its own,
   Material-derived, each joining on the need of a screen of the coverage
   corpus or of a project, named in one place: the list in README.md between `<!-- own-components -->`
   and `<!-- /own-components -->`. This checks, on the README and the
   component files as they are in the kit, that:

   - the list is there, once, and names no component twice;
   - every name in the list has a file `<Name>.tsx` under components/, and that
     file carries the sentence "Material 3 does not describe this component.";
   - no other component file carries the sentence: a component joins the
     group in the README, by a change that names the project that needs it,
     or not at all;
   - every other component file cites a page of m3.material.io. A file that
     says neither is how a component ends up in the kit uncounted.

   And one rule on every source file under components/ and primitives/, style
   modules included: none names the mono face (`font-mono`, `--font-mono`,
   `--md-sys-typescale-mono-font`). It is a face a project reaches for and
   puts where it wants; a component that used it would change a screen that
   did not ask.

   And which files are client files. A component whose look a project changes
   is drawn by a client part, since the project's recipe reaches it through a
   React context (`useRecipe`). Where a server page may pass that component
   another component or a function, or call a function its file exports, the
   component's own file is a server-safe front (SERVER_SAFE below) and hands
   plain nodes to `<Name>View.tsx`, the client part beside it. So:

   - a file under components/ that makes a context or reads a recipe opens
     with "use client";
   - each file of SERVER_SAFE is there, does not open with "use client", calls
     no hook, makes no context, and imports nothing that only a client file
     may (React Aria Components, motion.ts, render-props.ts). With the
     directive on it, a server page that passes it an icon answers 500, and
     no story can show that, since Storybook draws in the browser.

   A `<Name>View.tsx` whose front is in SERVER_SAFE is that component's, and
   is neither counted nor held to the rule on citations.

   `checkComponents` is pure (the README and the component files in, a list
   of problems out) so the rule checks in check-components.check.mjs can hand
   it a kit with one thing wrong. Run from the kit's folder or from anywhere;
   the paths are the script's own.
   ========================================================================== */

import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";

export const README = "README.md";
export const COMPONENTS = "components";
export const OPEN = "<!-- own-components -->";
export const CLOSE = "<!-- /own-components -->";
export const SENTENCE = "Material 3 does not describe this component.";

const CITATION = /https:\/\/m3\.material\.io\/[a-z]/;

/** A file's text with each comment's line breaks and their ` * ` or `//`
    taken out, so a sentence wrapped over two comment lines is still found. */
const unwrapped = (text) => text.replace(/\s*\n\s*(?:\*(?!\/)|\/\/)?\s*/g, " ");

/** The files a server page may hand a component or a function, or call a
    function of: kept free of what only a client file may hold. */
export const SERVER_SAFE = [
  `${COMPONENTS}/Badge.tsx`,
  `${COMPONENTS}/Card.tsx`,
  `${COMPONENTS}/DialogContent.tsx`,
  `${COMPONENTS}/EmptyState.tsx`,
  `${COMPONENTS}/MenuItem.tsx`,
  "primitives/StateLayer.tsx",
  "primitives/Typography.tsx",
];

/** Whether `path` is the client part of a front SERVER_SAFE names. */
const isView = (path) =>
  path.endsWith("View.tsx") && SERVER_SAFE.includes(path.replace(/View\.tsx$/, ".tsx"));

/** `components/color/ColorArea.tsx` → `ColorArea`. */
const nameOf = (path) => posix.basename(path, ".tsx");

/** The names the README's list holds, in order, or the reason it has none. */
function listed(readme) {
  const open = readme.indexOf(OPEN);
  const close = readme.indexOf(CLOSE);
  if (open < 0 || close < 0)
    return { problem: `${README}: no list between ${OPEN} and ${CLOSE}` };
  if (close < open)
    return { problem: `${README}: ${CLOSE} stands before ${OPEN}` };
  if (
    readme.indexOf(OPEN, open + 1) >= 0 ||
    readme.indexOf(CLOSE, close + 1) >= 0
  )
    return { problem: `${README}: more than one ${OPEN} … ${CLOSE} list` };
  const block = readme.slice(open + OPEN.length, close);
  return { names: [...block.matchAll(/`([^`]+)`/g)].map((m) => m[1]) };
}

/**
 * @param {{ readme: string, components: Record<string, string> }} kit
 *   `components` maps each `components/**\/*.tsx` path to its text.
 * @returns {string[]} what is wrong, empty when nothing is
 */
export function checkComponents({ readme, components }) {
  const { names, problem } = listed(readme);
  if (problem) return [problem];

  const problems = [];
  const where = `the list in ${README}`;
  const paths = Object.keys(components).filter((p) => !isView(p)).sort();

  const seen = new Set();
  for (const name of names) {
    if (seen.has(name)) problems.push(`${where} names ${name} twice`);
    seen.add(name);
  }
  if (seen.size === 0) problems.push(`${where} names no component`);

  for (const name of seen) {
    const files = paths.filter((p) => nameOf(p) === name);
    if (files.length === 0) {
      problems.push(
        `${where} names ${name}, and there is no ${COMPONENTS}/**/${name}.tsx`,
      );
      continue;
    }
    for (const path of files) {
      if (!unwrapped(components[path]).includes(SENTENCE))
        problems.push(
          `${where} names ${name}, and ${path} does not say "${SENTENCE}"`,
        );
    }
  }

  for (const path of paths) {
    if (seen.has(nameOf(path))) continue;
    const text = unwrapped(components[path]);
    if (text.includes(SENTENCE))
      problems.push(
        `${path} says "${SENTENCE}" and ${where} does not name ${nameOf(path)}: a component joins the group there, by a change that names the project that needs it`,
      );
    else if (!CITATION.test(text))
      problems.push(
        `${path} neither cites a page of m3.material.io nor says "${SENTENCE}": every component is Material's or one of the group ${where} names`,
      );
  }

  return problems;
}

export const SOURCES = [COMPONENTS, "primitives"];

/** The mono face, by each name a source could reach it with: the utility,
    its variable, the kit's token. */
const MONO = /font-mono|typescale-mono-font/;

/**
 * @param {{ sources: Record<string, string> }} kit
 *   `sources` maps each `.ts` / `.tsx` path under components/ and primitives/
 *   to its text.
 * @returns {string[]} what is wrong, empty when nothing is
 */
export function checkMonoFace({ sources }) {
  return Object.keys(sources)
    .sort()
    .flatMap((path) =>
      sources[path]
        .split("\n")
        .map((line, at) => [line, at + 1])
        .filter(([line]) => MONO.test(line))
        .map(
          ([line, at]) =>
            `${path}:${at} names the mono face (\`${MONO.exec(line)[0]}\`): it is the project's to put where it wants, and no kit component uses it`,
        ),
    );
}

/** A file's code, its comments taken out. A `//` after a `:` is an address. */
const codeOf = (text) =>
  text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

const DIRECTIVE = /^\s*["']use client["']/;
const CONTEXT = /\b(createContext|useRecipe)\s*(?:<[^()]*>)?\(/;
const HOOK = /\b(use[A-Z]\w*|createContext)\s*(?:<[^()]*>)?\(/;
const CLIENT_ONLY = /\bfrom\s+["'](react-aria-components|(?:\.{1,2}\/)+(?:motion|render-props))["']/;

/**
 * @param {{ sources: Record<string, string> }} kit  as `checkMonoFace`'s
 * @returns {string[]} what is wrong, empty when nothing is
 */
export function checkClientFiles({ sources }) {
  const problems = [];
  for (const path of Object.keys(sources).sort()) {
    const code = codeOf(sources[path]);
    const made = CONTEXT.exec(code);
    if (path.startsWith(`${COMPONENTS}/`) && made && !DIRECTIVE.test(code))
      problems.push(
        `${path} calls ${made[1]} and does not open with "use client": a recipe reaches a component through a React context, which only a client file may read`,
      );
  }
  for (const path of SERVER_SAFE) {
    if (!(path in sources)) {
      problems.push(`${path} is named server-safe, and is not there`);
      continue;
    }
    const code = codeOf(sources[path]);
    if (DIRECTIVE.test(code))
      problems.push(
        `${path} opens with "use client": a server page that passes it a component or a function would then answer 500`,
      );
    const hook = HOOK.exec(code);
    if (hook)
      problems.push(
        `${path} calls ${hook[1]}, which only a client file may: put it in the client part beside it`,
      );
    const imported = CLIENT_ONLY.exec(code);
    if (imported)
      problems.push(`${path} imports ${imported[1]}, which only a client file may`);
  }
  return problems;
}

/** The README, every component file and every source a component is made of,
    as they are in the kit. */
export function readKit(kit = join(dirname(fileURLToPath(import.meta.url)), "..")) {
  const components = Object.fromEntries(
    readdirSync(join(kit, COMPONENTS), { recursive: true })
      .map((p) => posix.join(COMPONENTS, p.split("\\").join("/")))
      .filter((p) => p.endsWith(".tsx"))
      .sort()
      .map((p) => [p, readFileSync(join(kit, p), "utf8")]),
  );
  const sources = Object.fromEntries(
    SOURCES.flatMap((folder) =>
      readdirSync(join(kit, folder), { recursive: true })
        .map((p) => posix.join(folder, p.split("\\").join("/")))
        .filter((p) => /\.tsx?$/.test(p)),
    )
      .sort()
      .map((p) => [p, readFileSync(join(kit, p), "utf8")]),
  );
  return {
    readme: readFileSync(join(kit, README), "utf8"),
    components,
    sources,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const kit = readKit();
  const held = [...checkMonoFace(kit), ...checkClientFiles(kit)];
  if (held.length) {
    console.error(`${held.length} problem(s):`);
    for (const p of held) console.error(`  ${p}`);
    process.exit(1);
  }
  const problems = checkComponents(kit);
  if (problems.length) {
    console.error(
      `The components and the group ${README} names do not agree — ${problems.length} problem(s):`,
    );
    for (const p of problems) console.error(`  ${p}`);
    console.error(
      `\nA component of Material's cites its page in its doc comment. Anything else is in the group only once ${README} names it.`,
    );
    process.exit(1);
  }
  const own = listed(kit.readme).names.length;
  const all = Object.keys(kit.components).filter((p) => !isView(p)).length;
  console.log(
    `ok: ${all} component files, ${own} the kit's own and named, ${all - own} citing Material`,
  );
}
