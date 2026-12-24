/* =============================================================================
   Two branches that change different components merge

     npm run registry:check-install     # node's test runner

   Many changes to the kit are in flight at once. Two that touch different
   components must land one after the other with nobody's hands on a conflict,
   so each writes files of its own: its skill lines in
   skills/<skill>/parts/, its theming entry in docs/theming/, and no
   generated file, since a file that digests every other conflicts whenever
   two branches change anything.

   The first test makes two such branches of this tree in a temporary
   repository and merges them. The three code lists every component joins
   (SHARED) may conflict: they are merged by union there, so a conflict in any
   other file fails the merge by itself. The second holds this repository:
   the fixture's own cannot show a generated file somebody added by force.
   ========================================================================== */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const kit = dirname(dirname(fileURLToPath(import.meta.url)));

/** The code lists every component joins, where a conflict is accepted. */
const SHARED = ["index.ts", "scripts/build-registry.mjs", "recipes-provider.tsx"];

/** What `npm run registry:build` writes, beside r/. */
const GENERATED = ["registry.json", "RELEASE.json", "releases", "built"];

const run = (cwd, command, ...args) => {
  const { status, stdout, stderr } = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  assert.equal(status, 0, `${command} ${args.join(" ")}:\n${stdout.slice(-4000)}${stderr}`);
  return stdout;
};

/** This tree as it stands, committed on `main` in a repository of its own:
    what git tracks here, and what it would. The pictures are left out. */
function copyOfTree(t) {
  const root = mkdtempSync(join(tmpdir(), "ds-merge-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const files = run(kit, "git", "ls-files", "-z", "--cached", "--others", "--exclude-standard")
    .split("\0")
    .filter((path) => path && !path.startsWith("screenshots/") && existsSync(join(kit, path)));
  for (const path of new Set(files)) {
    cpSync(join(kit, path), join(root, path), { recursive: true, verbatimSymlinks: true });
  }
  const git = (...args) =>
    run(
      root,
      "git",
      "-c", "user.name=check",
      "-c", "user.email=check@example.invalid",
      "-c", "commit.gpgsign=false",
      ...args,
    );
  git("init", "-q", "-b", "main");
  mkdirSync(join(root, ".git/info"), { recursive: true });
  writeFileSync(
    join(root, ".git/info/attributes"),
    SHARED.map((path) => `/${path} merge=union\n`).join(""),
  );
  git("add", "-A");
  git("commit", "-q", "-m", "this tree");
  return { root, git };
}

/** What a run that adds a component writes, then builds and commits. */
function addComponent({ root, git }, { name, Name }) {
  const edit = (path, change) => {
    const before = readFileSync(join(root, path), "utf8");
    const after = change(before);
    assert.notEqual(after, before, `the fixture changed nothing in ${path}`);
    writeFileSync(join(root, path), after);
  };
  const add = (path, text) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  git("checkout", "-q", "-b", name, "main");
  add(`components/${Name}.tsx`, `export const ${Name} = () => null;\n`);
  edit("index.ts", (text) => `${text}export { ${Name} } from "./components/${Name}";\n`);
  // On one line: a union would mix two entries that share a line.
  edit("scripts/build-registry.mjs", (text) =>
    text.replace(
      "const components = [\n",
      (list) =>
        `${list}  item({ name: "${name}", title: "${Name}", description: "${Name}.", files: [file("components/${Name}.tsx")] }),\n`,
    ),
  );
  add(`skills/ds-build/parts/${name}.md`, `<!-- motion -->\n- **${Name} moves by itself.**\n`);
  add(`skills/ds-identity/parts/${name}.md`, `<!-- recipes -->\n| \`${name}\` | \`${Name}.tsx\` | none | none |\n`);
  add(`docs/theming/${name}.md`, `# ${Name}\n\nIts recipe's key is \`${name}\`.\n`);
  run(root, process.execPath, "scripts/build-registry.mjs");
  git("add", "-A");
  git("commit", "-q", "-m", `add ${Name}`);
}

test("two branches that each add a component merge, and the build holds both", (t) => {
  const repo = copyOfTree(t);
  const added = [
    { name: "merge-one", Name: "MergeOne" },
    { name: "merge-two", Name: "MergeTwo" },
  ];
  for (const component of added) addComponent(repo, component);
  repo.git("checkout", "-q", "main");
  for (const { name } of added) repo.git("merge", "-q", "--no-ff", "-m", `merge ${name}`, name);

  run(repo.root, process.execPath, "scripts/build-registry.mjs");
  const read = (path) => readFileSync(join(repo.root, path), "utf8");
  const record = JSON.parse(read("RELEASE.json"));
  for (const { name, Name } of added) {
    assert.ok(read("built/skills/ds-build/SKILL.md").includes(`**${Name} moves by itself.**`), Name);
    assert.ok(read("built/skills/ds-identity/SKILL.md").includes(`| \`${name}\` |`), Name);
    assert.ok(record.kit[`components/${Name}.tsx`], Name);
  }
});

test("git tracks nothing the registry build writes", () => {
  assert.equal(run(kit, "git", "ls-files", "--", ...GENERATED), "");
});
