#!/usr/bin/env node
/* =============================================================================
   The one install is whole, and its skills are the kit's

     node scripts/check-install.mjs
     npm run registry:check-install     # the same rules, as tests

   A project runs `npx shadcn add @ds/ds` and opens its agent. This checks,
   on registry.json and the skills as `npm run registry:build` last wrote
   them, that what it then holds needs nothing else from the kit:

   - `ds` writes nothing into a project's entry CSS: it carries no `cssVars`
     and no `css`, and neither does anything an update names or reaches;
   - `ds` reaches the DESIGN.md generator, with its template beside it;
   - `ds` reaches every file under built/skills/, landed in the project's
     `.claude/skills/`;
   - every file a skill names (`<kit>/…`, `.claude/skills/…`, a file beside
     it) is one the install brings;
   - every npm dependency of every item carries the range the kit is built
     and tested on: the one its own package.json gives (devDependencies, then
     dependencies), or for a package it does not hold, the one written with
     its reason in RANGES_OUTSIDE_PACKAGE (scripts/ranges.mjs). `shadcn add` installs what
     registry.json names, as it names it: a name with no range is its latest
     version, whatever major that is;
   - the item that carries a script declares what the script imports, and the
     generator's item declares the package of every `npx` command a skill
     names;
   - no skill file names anything of this repository;
   - every skill opens with a frontmatter that parses as strict YAML and
     names the skill as its folder does, with a description that opens with
     when to load it ("Use when") and is no longer than a listing keeps;
   - the update command is written one way in the README, docs/ and the skills:
     `npx shadcn add @ds/ds`, each optional item held, `--overwrite -y`;
     its preview the same way, ending `--dry-run` or `--diff <path>`;
   - no item lands a skill that is not one of the kit's own four, named
     here and not read from what skills/ holds, and Adobe's React Aria skill is named, never shipped: its
     install command is in the `ds-build` skill and once in the README and
     docs/ together, nowhere else an install reaches, and its MCP server nowhere at all.

   `checkInstall` is pure (the kit in, a list of problems out) so the rule
   checks in check-install.check.mjs can hand it a kit with one thing wrong.
   Run from the kit's folder or from anywhere; the paths are the script's own.
   ========================================================================== */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";

import { parse } from "yaml";

import { RANGES_OUTSIDE_PACKAGE, kitRange } from "./ranges.mjs";
import { BUILT_SKILLS } from "./skill-pages.mjs";

export { RANGES_OUTSIDE_PACKAGE, kitRange };

const ENTRY = "ds";
const NS = "@ds/";
const KIT_TARGET = "@ui/ds/";
const SKILLS_TARGET = "~/.claude/skills/";
/** The skill a path is of: assembled, or a source carried as it is. */
const skillOf = (path) => /^(?:built\/)?skills\/([^/]+)\//.exec(path)?.[1] ?? null;
const GENERATOR = "tokens/generate-theme.mjs";
const GENERATOR_FILES = [GENERATOR, "tokens/design-md.mjs"];
const TEMPLATE = "tokens/theme.v4.css";

/** `npx <command>` → the package that provides it. `null`: nothing to
    declare, the project has it already (the CLI the kit is installed with). */
const COMMANDS = {
  tsx: "tsx",
  designmd: "@google/design.md",
  shadcn: null,
  // Adobe's React Aria skill is installed by the person who wants it, with
  // the `skills` CLI: the kit names the command and declares nothing.
  skills: null,
};

/** The kit's own skills, by folder. A fixed list, not what skills/ holds: a
    skill of someone else's copied into that folder is then refused, where a
    listing would take it for the kit's. A new skill of the kit's joins here. */
export const OWN_SKILLS = ["ds-identity", "ds-build", "ds-spec", "ds-update"];

/** Adobe's React Aria skill: how it is installed, where the kit may say so,
    and the MCP server the kit names nowhere an install reaches. */
const ARIA_SKILL = /\bnpx\s+skills\s+add\b/g;
const ARIA_SKILL_IN = `${BUILT_SKILLS}/ds-build/SKILL.md`;
const ARIA_MCP = /@react-aria\/mcp|react[- ]aria[^\n]{0,40}\bMCP\b|\bMCP\b[^\n]{0,40}react[- ]aria/i;

/** A `shadcn add` that overwrites, as far as its line or its code span
    goes, and the one form it has: see rule 8. */
const UPDATE_COMMAND = /(?:\bnpx\s+)?\bshadcn(?:@[^\s`]+)?\s+add\b[^`\n]*--overwrite[^`\n]*/g;
const UPDATE_FORM = /^npx shadcn add @ds\/ds((?: @ds\/[a-z0-9-]+)*) --overwrite -y$/;

/** A `shadcn add` that previews, and its form: the update's, ending on the
    preview. A diff names its file: without one, the CLI shows the first five
    of the install's files, not the ones that change. */
const PREVIEW_COMMAND = /(?:\bnpx\s+)?\bshadcn(?:@[^\s`]+)?\s+add\b[^`\n]*--(?:dry-run|diff)\b[^`\n]*/g;
const PREVIEW_FORM = /^npx shadcn add @ds\/ds((?: @ds\/[a-z0-9-]+)*) (?:--dry-run|--diff \S+)$/;

/** What a harness's skill listing keeps of a description: the Agent Skills
    format's limit. The description is all a session reads before it decides
    to load the skill, so it opens with when to. */
const DESCRIPTION_MAX = 1024;
const DESCRIPTION_OPENS = "Use when";

/** The type of an item that is a block, and how its source names the kit. */
const BLOCK = "registry:block";
const BLOCK_KIT_IMPORT = "@/registry/ds/ui/ds";

/** Bare file names a skill may use for a file of the project, not the kit. */
const PROJECT_FILES = new Set([
  "DESIGN.md",
  "DESIGN.resolved.md",
  "theme.css",
  "theme.v4.css",
  "components.json",
  "package.json",
  "spec-version.json",
]);

/** Words of this repository. A skill is read in any project, where none of
    them means anything. */
const REPOSITORY_WORDS = [/french-tech-homies/];

/** `name@range` → [name, range]; the name may be scoped. */
const splitDependency = (d) => {
  const at = d.lastIndexOf("@");
  return at > 0 ? [d.slice(0, at), d.slice(at + 1)] : [d, ""];
};

/** The package of an import specifier, or null for a builtin or a relative. */
const packageOf = (specifier) => {
  if (specifier.startsWith(".") || specifier.startsWith("node:")) return null;
  const [first, second] = specifier.split("/");
  return first.startsWith("@") ? `${first}/${second}` : first;
};

const imports = (source) =>
  [
    ...source.matchAll(/\bfrom\s+["']([^"']+)["']/g),
    ...source.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g),
    ...source.matchAll(/^\s*import\s+["']([^"']+)["']/gm),
  ].map((m) => m[1]);

/**
 * @param {object} kit
 * @param {object} kit.registry    registry.json, parsed
 * @param {object} kit.pkg         the kit's package.json, parsed
 * @param {string[]} kit.skillFiles every file under built/skills/, kit-relative
 * @param {Record<string, string>} kit.texts kit-relative path → content, for
 *   every skill file and every file the registry carries
 * @param {string} kit.readme     the kit's README.md
 * @param {Record<string, string>} [kit.docs] kit-relative path → content,
 *   for every page of docs/
 * @returns {string[]} problems; empty when the install is whole
 */
export function checkInstall({ registry, pkg, skillFiles, texts, readme, docs = {} }) {
  const problems = [];
  const items = new Map(registry.items.map((i) => [i.name, i]));

  // What `add @ds/ds` installs: the item and everything it depends on.
  const closure = new Map();
  const walk = (name) => {
    if (closure.has(name)) return;
    const found = items.get(name);
    if (!found) {
      problems.push(`registry: no item "${name}"`);
      return;
    }
    closure.set(name, found);
    for (const d of found.registryDependencies ?? []) {
      if (d.startsWith(NS)) walk(d.slice(NS.length));
    }
  };
  walk(ENTRY);

  /** kit-relative path → { item, target } for every file of the install. */
  const landed = new Map();
  for (const found of closure.values()) {
    for (const f of found.files ?? []) {
      landed.set(f.path, { item: found, target: f.target });
    }
  }
  const targets = [...landed.values()].map((l) => l.target);
  /** A named path is brought when it is a file's target or a folder of one. */
  const brought = (target) =>
    targets.some((t) => t === target || t.startsWith(`${target}/`));

  // 0. The one install is also every update, and the CLI writes what an
  //    item carries in `cssVars` or `css` into the project's entry CSS each
  //    time it is asked for. The shadcn bridge is a file the project imports.
  //    An update names `ds` and each optional item the project holds (an
  //    adapter, a preset: every item with files that `ds` does not reach),
  //    so none of those may carry either field, nor reach an item that does.
  const reaching = (name, seen = new Set()) => {
    if (seen.has(name)) return seen;
    seen.add(name);
    for (const d of items.get(name)?.registryDependencies ?? []) {
      if (d.startsWith(NS)) reaching(d.slice(NS.length), seen);
    }
    return seen;
  };
  const updated = [
    ENTRY,
    ...registry.items
      .filter((i) => !closure.has(i.name) && i.files?.length)
      .map((i) => i.name),
  ];
  for (const named of updated) {
    for (const name of reaching(named)) {
      for (const field of ["cssVars", "css"]) {
        if (items.get(name)?.[field] === undefined) continue;
        problems.push(
          `item "${name}" carries \`${field}\`${name === named ? "" : `, and "${named}", which an update names, reaches it`}: the CLI would write it into a project's entry CSS at every install and update. The bridge is tokens/bridge-shadcn.css, imported`,
        );
      }
    }
  }

  // 1. The generator, and the template it reads beside itself.
  for (const path of GENERATOR_FILES) {
    if (!landed.has(path)) {
      problems.push(
        `"${ENTRY}" does not reach the generator: no item it installs carries ${path}`,
      );
    }
  }
  const generator = landed.get(GENERATOR);
  const template = landed.get(TEMPLATE);
  if (generator) {
    if (
      !template ||
      posix.dirname(template.target) !== posix.dirname(generator.target)
    ) {
      problems.push(
        `${TEMPLATE} must land beside ${GENERATOR}, which reads it as its template: it lands at ${template?.target ?? "nowhere"}, the generator at ${generator.target}`,
      );
    }
  }

  // 2. Every skill file, in the project's own skills folder.
  for (const path of skillFiles) {
    const expected = SKILLS_TARGET + path.slice(`${BUILT_SKILLS}/`.length);
    const found = landed.get(path);
    if (!found) {
      problems.push(
        `"${ENTRY}" does not reach a skill: no item it installs carries ${path}`,
      );
    } else if (found.target !== expected) {
      problems.push(
        `${path} lands at ${found.target}, not ${expected} (the project's skills folder)`,
      );
    }
  }

  // 3. Every npm dependency of every item, at the kit's own range: what an
  //    install takes is read from here, as the CLI reads it.
  for (const found of registry.items) {
    for (const d of [
      ...(found.dependencies ?? []),
      ...(found.devDependencies ?? []),
    ]) {
      const [name, range] = splitDependency(d);
      const own = kitRange(pkg, name);
      if (own === undefined) {
        problems.push(
          `item "${found.name}" declares ${d}, a package with no range in the kit's package.json nor in RANGES_OUTSIDE_PACKAGE (scripts/ranges.mjs): add it to one, with the range the kit is tested on`,
        );
      } else if (!range) {
        problems.push(
          `item "${found.name}" declares "${name}" with no range: write ${name}@${own}, the kit's own (an install takes a bare name at its latest version)`,
        );
      } else if (range !== own) {
        problems.push(
          `item "${found.name}" declares ${name}@${range}, but the kit's ${name in RANGES_OUTSIDE_PACKAGE ? "RANGES_OUTSIDE_PACKAGE" : "package.json"} has ${name}@${own}: write ${name}@${own}`,
        );
      }
    }
  }

  // 3b. What a script imports is declared by the item that carries it.
  const declares = (found, name) =>
    [...(found.dependencies ?? []), ...(found.devDependencies ?? [])]
      .map(splitDependency)
      .some(([n]) => n === name)
      ? "declared"
      : "missing";
  for (const [path, { item: found, target }] of landed) {
    if (!path.endsWith(".mjs")) continue;
    for (const specifier of imports(texts[path] ?? "")) {
      if (specifier.startsWith(".")) {
        const beside = posix.join(posix.dirname(target), specifier);
        if (!targets.includes(beside)) {
          problems.push(
            `${path} imports "${specifier}", which the install does not land at ${beside}`,
          );
        }
        continue;
      }
      const name = packageOf(specifier);
      if (name && declares(found, name) === "missing") {
        problems.push(
          `item "${found.name}" carries ${path}, which imports "${name}", and does not declare it`,
        );
      }
    }
  }

  // 4. What the skills name.
  for (const path of skillFiles.filter((p) => p.endsWith(".md"))) {
    const folder = posix.dirname(path);
    (texts[path] ?? "").split("\n").forEach((line, index) => {
      const at = `${path}:${index + 1}`;

      for (const m of line.matchAll(/<kit>\/([A-Za-z0-9._/-]*[A-Za-z0-9_-])/g)) {
        if (!brought(KIT_TARGET + m[1])) {
          problems.push(
            `${at}: names <kit>/${m[1]}, which "${ENTRY}" does not install`,
          );
        }
      }
      for (const m of line.matchAll(
        /\.claude\/skills\/([A-Za-z0-9._/-]*[A-Za-z0-9_-])/g,
      )) {
        if (!brought(SKILLS_TARGET + m[1])) {
          problems.push(
            `${at}: names .claude/skills/${m[1]}, which "${ENTRY}" does not install`,
          );
        }
      }
      // A bare file name in code: a file beside the skill, or the project's.
      for (const m of line.matchAll(/`([A-Za-z0-9._-]+\.(?:md|mjs|json))`/g)) {
        if (PROJECT_FILES.has(m[1])) continue;
        if (!skillFiles.includes(`${folder}/${m[1]}`)) {
          problems.push(
            `${at}: names ${m[1]}, which is not beside the skill and is not a file of the project. Name a kit file as <kit>/…`,
          );
        }
      }
      for (const m of line.matchAll(/\bnpx\s+([a-z0-9@/._-]+)/g)) {
        const command = m[1];
        if (!(command in COMMANDS)) {
          problems.push(
            `${at}: names \`npx ${command}\`, a command no package of the install provides (COMMANDS in scripts/check-install.mjs)`,
          );
          continue;
        }
        const name = COMMANDS[command];
        if (name && generator && declares(generator.item, name) === "missing") {
          problems.push(
            `${at}: names \`npx ${command}\`, and item "${generator.item.name}" does not declare "${name}"`,
          );
        }
      }
    });
  }

  // 5. Nothing of this repository in a file that is read in any project.
  for (const path of skillFiles) {
    (texts[path] ?? "").split("\n").forEach((line, index) => {
      for (const word of REPOSITORY_WORDS) {
        const m = line.match(word);
        if (m) {
          problems.push(
            `${path}:${index + 1}: "${m[0]}" is this repository's, and a skill is read in any project`,
          );
          break;
        }
      }
    });
  }

  // 6. A skill's frontmatter is what a harness lists it by: it parses, as
  //    strict YAML, to the skill's own name and a description.
  for (const path of skillFiles.filter((p) => p === `${BUILT_SKILLS}/${skillOf(p)}/SKILL.md`)) {
    const folder = skillOf(path);
    const block = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(texts[path] ?? "");
    if (!block) {
      problems.push(
        `${path}: frontmatter is missing: the file must open with a \`---\` block`,
      );
      continue;
    }
    let data;
    try {
      data = parse(block[1]);
    } catch (error) {
      problems.push(
        `${path}: frontmatter does not parse as YAML (${String(error.message).split("\n")[0]}). Quote a value that holds ": "`,
      );
      continue;
    }
    if (data === null || typeof data !== "object" || Array.isArray(data)) {
      problems.push(`${path}: frontmatter does not parse to a mapping`);
      continue;
    }
    if (data.name !== folder) {
      problems.push(
        `${path}: frontmatter names the skill "${data.name}", and its folder is "${folder}"`,
      );
    }
    if (typeof data.description !== "string" || !data.description.trim()) {
      problems.push(`${path}: frontmatter has no description that is text`);
      continue;
    }
    // The kit's own: a skill of anyone else's is refused by rule 7.
    if (!OWN_SKILLS.includes(folder)) continue;
    if (!data.description.startsWith(`${DESCRIPTION_OPENS} `)) {
      problems.push(
        `${path}: the description does not open with "${DESCRIPTION_OPENS}": it is the one thing a session reads before it decides to load the skill`,
      );
    }
    if (data.description.length > DESCRIPTION_MAX) {
      problems.push(
        `${path}: the description is ${data.description.length} characters, more than the ${DESCRIPTION_MAX} a skill listing keeps`,
      );
    }
  }

  // 7. A skill the install lands is one of the kit's own, whole item by
  //    item; Adobe's React Aria skill is named, in two places, and its MCP
  //    server in none.
  const own = new Set(OWN_SKILLS);
  for (const folder of new Set(skillFiles.map(skillOf))) {
    if (!own.has(folder)) {
      problems.push(
        `skills/${folder}/ is not one of the kit's own skills (${OWN_SKILLS.join(", ")}): the kit ships no skill of anyone else's. A new skill of the kit's is named in OWN_SKILLS (scripts/check-install.mjs)`,
      );
    }
  }
  for (const found of registry.items) {
    for (const f of found.files ?? []) {
      const lands = f.target?.startsWith(SKILLS_TARGET)
        ? f.target.slice(SKILLS_TARGET.length).split("/")[0]
        : null;
      for (const folder of [lands, skillOf(f.path)]) {
        if (folder !== null && !own.has(folder)) {
          problems.push(
            `item "${found.name}" carries ${f.path} (${f.target}), a skill "${folder}" that is not one of the kit's own (${[...own].join(", ")}): the kit ships no skill of anyone else's`,
          );
        }
      }
    }
  }
  const carried = new Set([
    ...skillFiles,
    ...registry.items.flatMap((i) => i.files ?? []).map((f) => f.path),
  ]);
  for (const path of carried) {
    const text = texts[path] ?? "";
    if (path !== ARIA_SKILL_IN && text.match(ARIA_SKILL)) {
      problems.push(
        `${path}: names \`npx skills add\`. Of what an install brings, only ${ARIA_SKILL_IN} says how Adobe's React Aria skill is installed`,
      );
    }
    const mcp = text.match(ARIA_MCP);
    if (mcp) {
      problems.push(
        `${path}: names React Aria's MCP server ("${mcp[0]}"), which nothing an install brings may name`,
      );
    }
  }
  if (!(texts[ARIA_SKILL_IN] ?? "").match(ARIA_SKILL)) {
    problems.push(
      `${ARIA_SKILL_IN}: does not name \`npx skills add\`, the command that installs Adobe's React Aria skill`,
    );
  }
  const pages = [readme ?? "", ...Object.values(docs)];
  const inPages = pages.reduce((n, text) => n + (text.match(ARIA_SKILL)?.length ?? 0), 0);
  if (inPages !== 1) {
    problems.push(
      `README.md and docs/: name \`npx skills add\` ${inPages} times. Together they name Adobe's React Aria skill once`,
    );
  }

  // 8. The update is one command, written one way wherever a project reads
  //    it: the whole install, then each optional item held, by its name in
  //    the registry, then `--overwrite -y`. Without `-y` the CLI asks; one
  //    item alone leaves the release record at the old release.
  const commands = [
    ["README.md", readme ?? ""],
    ...Object.entries(docs),
    ...skillFiles.filter((p) => p.endsWith(".md")).map((p) => [p, texts[p] ?? ""]),
  ];
  //    Its preview, `--dry-run` or `--diff <path>`, is written the same way.
  const forms = [
    [UPDATE_COMMAND, UPDATE_FORM, "the update command", "npx shadcn add @ds/ds --overwrite -y"],
    [PREVIEW_COMMAND, PREVIEW_FORM, "the update's preview", "npx shadcn add @ds/ds --dry-run` or `--diff <path>"],
  ];
  for (const [path, text] of commands) {
    text.split("\n").forEach((line, index) => {
      for (const [pattern, form, what, shape] of forms) {
        for (const m of line.matchAll(pattern)) {
          const at = `${path}:${index + 1}`;
          // A shell comment after the command is not part of it.
          const command = m[0].replace(/\s+#.*$/, "").trim();
          const said = form.exec(command);
          if (!said) {
            problems.push(
              `${at}: writes ${what} as \`${command}\`. It is \`${shape}\`, with each optional item held named after \`@ds/ds\``,
            );
            continue;
          }
          for (const named of said[1].trim().split(/\s+/).filter(Boolean)) {
            if (!items.has(named.slice(NS.length))) {
              problems.push(
                `${at}: ${what} names ${named}, an item the registry does not hold`,
              );
            }
          }
        }
      }
    });
  }

  // 9. A block is the project's once it lands. It is copied into the
  //    project's components to be edited, so nothing may make an update
  //    replace it, and adding one to an older install may bring no newer kit
  //    file with it:
  //    - `ds` does not reach it, and it reaches no kit item but the licence;
  //    - its files name no place under the kit's folder: the CLI lands a
  //      `registry:component` in the project's components;
  //    - what it needs of the kit it imports from the kit's barrel, written
  //      `@/registry/ds/ui/ds`, which the CLI rewrites to the project's own
  //      `ui` alias. A relative import would point nowhere once it lands.
  for (const found of registry.items.filter((i) => i.type === BLOCK)) {
    if (closure.has(found.name)) {
      problems.push(
        `block "${found.name}" is reached by \`${ENTRY}\`: an update would replace what a project edited`,
      );
    }
    for (const d of found.registryDependencies ?? []) {
      if (d !== `${NS}license`) {
        problems.push(
          `block "${found.name}" depends on ${d}: adding it to an older install would bring that item's files at this release. A block depends on the licence alone`,
        );
      }
    }
    for (const f of found.files ?? []) {
      if (f.type !== "registry:component" || f.target !== undefined) {
        problems.push(
          `block "${found.name}": ${f.path} is ${f.type}${f.target ? ` with the target ${f.target}` : ""}. A block's file is a registry:component with no target, landed in the project's components`,
        );
      }
      for (const specifier of imports(texts[f.path] ?? "")) {
        if (specifier === BLOCK_KIT_IMPORT) continue;
        if (specifier.startsWith(".") || REPOSITORY_WORDS.some((w) => w.test(specifier))) {
          problems.push(
            `block "${found.name}": ${f.path} imports "${specifier}". A block imports the kit as "${BLOCK_KIT_IMPORT}" and nothing else of this repository`,
          );
        }
      }
    }
  }

  return [...new Set(problems)];
}

/** The kit as it is on disk, in the shape `checkInstall` takes. */
export function readKit() {
  const kit = dirname(dirname(fileURLToPath(import.meta.url)));
  const read = (p) => readFileSync(join(kit, p), "utf8");
  for (const path of ["registry.json", BUILT_SKILLS]) {
    if (!existsSync(join(kit, path))) {
      throw new Error(`${path} is not built: run 'npm run registry:build'`);
    }
  }
  /** Every file under a folder, at any depth, kit-relative. */
  const under = (folder) =>
    readdirSync(join(kit, folder), { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) =>
        posix.join(e.parentPath.slice(kit.length + 1).replaceAll("\\", "/"), e.name),
      )
      .sort();
  const registry = JSON.parse(read("registry.json"));
  const skillFiles = under(BUILT_SKILLS);
  const carried = registry.items
    .flatMap((i) => i.files ?? [])
    .map((f) => f.path);
  const texts = Object.fromEntries(
    [...new Set([...skillFiles, ...carried])].map((p) => [p, read(p)]),
  );
  return {
    registry,
    pkg: JSON.parse(read("package.json")),
    skillFiles,
    texts,
    readme: read("README.md"),
    docs: Object.fromEntries(
      under("docs")
        .filter((path) => path.endsWith(".md"))
        .map((path) => [path, read(path)]),
    ),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const kit = readKit();
  const problems = checkInstall(kit);
  if (problems.length) {
    console.error(
      `\`shadcn add @ds/${ENTRY}\` would not bring a whole install — ${problems.length} problem(s):`,
    );
    for (const p of problems) console.error(`  ${p}`);
    console.error(
      `\nFix scripts/build-registry.mjs or the skill, then run 'npm run registry:build'. A line of ${BUILT_SKILLS}/ is written in skills/: in the skill's page, or in one of its parts/.`,
    );
    process.exit(1);
  }
  console.log(
    `ok: @ds/${ENTRY} brings the generator, ${kit.skillFiles.length} skill files and every file they name`,
  );
}
