/* =============================================================================
   Rule checks for the one install (scripts/check-install.mjs).

     npm run registry:check-install     # node's test runner

   The first test is the rule itself, on the registry and the skills as
   shipped. The others are fixtures that must be refused: the shipped
   registry with one thing taken out, or a skill text with one thing put in.
   ========================================================================== */

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  OWN_SKILLS,
  RANGES_OUTSIDE_PACKAGE,
  checkInstall,
  readKit,
} from "./check-install.mjs";

const kit = readKit();

/** The shipped kit with one change made to a deep copy of it. */
const changed = (change) => {
  const copy = {
    ...kit,
    registry: structuredClone(kit.registry),
    texts: { ...kit.texts },
    docs: { ...kit.docs },
  };
  change(copy);
  return copy;
};

const item = (k, name) => k.registry.items.find((i) => i.name === name);

/** The check refuses, and one of its problems matches every pattern. */
const refuses = (k, ...patterns) => {
  const problems = checkInstall(k);
  assert.ok(problems.length > 0, "the check passed a fixture it must refuse");
  for (const pattern of patterns) {
    assert.ok(
      problems.some((p) => pattern.test(p)),
      `no problem matches ${pattern}:\n  ${problems.join("\n  ")}`,
    );
  }
};

/** Runs `check` while the kit holds a range for a package its package.json
    does not: a made-up one, since the kit has none today. */
const withOutsidePackage = (check) => {
  RANGES_OUTSIDE_PACKAGE["made-up-css"] = "^1.4.0";
  try {
    check();
  } finally {
    delete RANGES_OUTSIDE_PACKAGE["made-up-css"];
  }
};

const THEME_SKILL = "built/skills/ds-identity/SKILL.md";
const UPDATE_SKILL = "built/skills/ds-update/SKILL.md";

test("the shipped registry and skills: the one install is whole", () => {
  assert.deepEqual(checkInstall(kit), []);
});

const PAGER = "pager-block";
const PAGER_SOURCE = "blocks/pager/Pager.tsx";

test("the shipped kit holds a block, and it passes", () => {
  assert.equal(item(kit, PAGER).type, "registry:block");
  assert.ok(kit.texts[PAGER_SOURCE].includes('"@/registry/ds/ui/ds"'));
});

test("a block the whole install reaches is refused: an update would replace it", () => {
  refuses(
    changed((k) => {
      item(k, "ds").registryDependencies.push(`@ds/${PAGER}`);
    }),
    /block "pager-block" is reached by `ds`/,
  );
});

test("a block that depends on a kit item is refused: it would bring newer kit files", () => {
  refuses(
    changed((k) => {
      item(k, PAGER).registryDependencies.push("@ds/menu");
    }),
    /block "pager-block" depends on @ds\/menu/,
  );
});

test("a block's file placed under the kit's folder is refused", () => {
  refuses(
    changed((k) => {
      item(k, PAGER).files[0].target = "@ui/ds/blocks/Pager.tsx";
    }),
    /block "pager-block": blocks\/pager\/Pager\.tsx is registry:component with the target @ui\/ds\/blocks\/Pager\.tsx/,
  );
});

test("a block that imports the kit by a relative path, or by this repository's name, is refused", () => {
  refuses(
    changed((k) => {
      k.texts[PAGER_SOURCE] = k.texts[PAGER_SOURCE].replace(
        '"@/registry/ds/ui/ds"',
        '"../../index"',
      );
    }),
    /Pager\.tsx imports "\.\.\/\.\.\/index"/,
  );
  refuses(
    changed((k) => {
      k.texts[PAGER_SOURCE] = k.texts[PAGER_SOURCE].replace(
        '"@/registry/ds/ui/ds"',
        '"@french-tech-homies/design-system"',
      );
    }),
    /Pager\.tsx imports "@french-tech-homies\/design-system"/,
  );
});

test("the generator out of reach of `ds` is refused", () => {
  refuses(
    changed((k) => {
      const all = item(k, "ds");
      all.registryDependencies = all.registryDependencies.filter(
        (d) => !["@ds/design-md", "@ds/identity-skill"].includes(d),
      );
    }),
    /tokens\/generate-theme\.mjs/,
    /tokens\/design-md\.mjs/,
  );
});

test("`ds` writing into a project's CSS is refused: no `cssVars`, no `css`", () => {
  // The one install is also every update: what it carries in either field,
  // the CLI writes into the project's entry CSS, each time.
  refuses(
    changed((k) => {
      item(k, "ds").cssVars = { light: { ring: "var(--x)" }, dark: {} };
    }),
    /item "ds" carries `cssVars`/,
  );
  refuses(
    changed((k) => {
      item(k, "ds").css = { '@import "made-up-css"': {} };
    }),
    /item "ds" carries `css`/,
  );
  // An update names each optional item a project holds beside `ds`: none
  // may reach an item that writes into the CSS.
  refuses(
    changed((k) => {
      item(k, "preset-editorial").registryDependencies.push("@ds/theme");
    }),
    /item "theme" carries `cssVars`, and "preset-editorial", which an update names, reaches it/,
  );
  refuses(
    changed((k) => {
      item(k, "next-adapter").css = { "@layer base": {} };
    }),
    /item "next-adapter" carries `css`/,
  );
  // `theme` and `base` are asked for by name, once: they keep the bridge.
  assert.ok(item(kit, "theme").cssVars);
  assert.ok(item(kit, "base").cssVars);
});

test("a generator dependency its item does not declare is refused", () => {
  const without = (name) =>
    changed((k) => {
      const generator = item(k, "design-md");
      generator.devDependencies = generator.devDependencies.filter(
        (d) => !d.startsWith(`${name}@`),
      );
    });
  refuses(without("yaml"), /design-md.*imports "yaml"/);
  refuses(
    without("@material/material-color-utilities"),
    /imports "@material\/material-color-utilities"/,
  );
  refuses(without("tsx"), /`npx tsx`.*"tsx"/);
  refuses(without("@google/design.md"), /`npx designmd`.*"@google\/design\.md"/);
});

test("a dependency declared at another range than the kit's own is refused", () => {
  refuses(
    changed((k) => {
      const generator = item(k, "design-md");
      generator.devDependencies = generator.devDependencies.map((d) =>
        d.startsWith("yaml@") ? "yaml@^1.0.0" : d,
      );
    }),
    /yaml@\^1\.0\.0.*package\.json/,
  );
});

test("every registry dependency carries the kit's own range", () => {
  // `shadcn add` installs a name with no range at its latest version: while
  // the kit was on tailwind-variants 1, a fresh install took 4, and `tsc -b`
  // failed in utils.ts.
  for (const found of kit.registry.items) {
    for (const d of [...(found.dependencies ?? []), ...(found.devDependencies ?? [])]) {
      assert.match(d, /.@[^@]+$/, `item "${found.name}" declares "${d}" with no range`);
    }
  }
  assert.ok(item(kit, "utils").dependencies.includes("tailwind-variants@^4.0.2"));
  assert.ok(
    item(kit, "phone-field").dependencies.includes(
      "react-phone-number-input@^3.4.9",
    ),
  );
});

test("no item asks for tw-animate-css: the kit moves by its own transitions", () => {
  assert.deepEqual(
    kit.registry.items
      .filter((i) => JSON.stringify(i).includes("tw-animate-css"))
      .map((i) => i.name),
    [],
  );
});

test("a registry dependency with no range is refused, naming the range to write", () => {
  refuses(
    changed((k) => {
      const utils = item(k, "utils");
      utils.dependencies = utils.dependencies.map((d) =>
        d.startsWith("tailwind-variants@") ? "tailwind-variants" : d,
      );
    }),
    /item "utils" declares "tailwind-variants" with no range: write tailwind-variants@\^4\.0\.2/,
  );
  refuses(
    changed((k) => {
      const button = item(k, "button");
      button.dependencies = button.dependencies.map((d) =>
        d.startsWith("react-aria-components@") ? "react-aria-components" : d,
      );
    }),
    /item "button" declares "react-aria-components" with no range: write react-aria-components@\^1\.20\.0/,
  );
  // A package outside the kit's package.json: its range is the one written,
  // with its reason, in RANGES_OUTSIDE_PACKAGE.
  withOutsidePackage(() =>
    refuses(
      changed((k) => {
        item(k, "theme").dependencies = ["made-up-css"];
      }),
      /item "theme" declares "made-up-css" with no range: write made-up-css@\^1\.4\.0/,
    ),
  );
});

test("a registry dependency at another range than the kit's own is refused", () => {
  refuses(
    changed((k) => {
      const utils = item(k, "utils");
      utils.dependencies = utils.dependencies.map((d) =>
        d.startsWith("tailwind-variants@") ? "tailwind-variants@^5.0.0" : d,
      );
    }),
    /item "utils" declares tailwind-variants@\^5\.0\.0, but the kit's package\.json has tailwind-variants@\^4\.0\.2: write tailwind-variants@\^4\.0\.2/,
  );
  withOutsidePackage(() =>
    refuses(
      changed((k) => {
        item(k, "theme").dependencies = ["made-up-css@latest"];
      }),
      /item "theme" declares made-up-css@latest.*RANGES_OUTSIDE_PACKAGE has made-up-css@\^1\.4\.0: write made-up-css@\^1\.4\.0/,
    ),
  );
  // A package the kit holds no range for at all is refused, whatever its range.
  refuses(
    changed((k) => {
      item(k, "button").dependencies.push("left-pad@^1.3.0");
    }),
    /item "button" declares left-pad@\^1\.3\.0, a package with no range in the kit's package\.json nor in RANGES_OUTSIDE_PACKAGE/,
  );
});

test("a command a skill names that no package provides is refused", () => {
  refuses(
    changed((k) => {
      k.texts[THEME_SKILL] += "\nRun `npx prettier --write DESIGN.md`.\n";
    }),
    /`npx prettier`/,
  );
});

test("the template in another folder than the generator is refused", () => {
  refuses(
    changed((k) => {
      const template = item(k, "tokens").files.find(
        (f) => f.path === "tokens/theme.v4.css",
      );
      template.target = "@ui/ds/styles/theme.v4.css";
    }),
    /theme\.v4\.css.*beside/,
  );
});

test("a skill file no item of the install lands is refused", () => {
  refuses(
    changed((k) => {
      const skill = item(k, "identity-skill");
      skill.files = skill.files.filter(
        (f) => f.path !== "built/skills/ds-identity/design-md.md",
      );
    }),
    /skills\/ds-identity\/design-md\.md/,
  );
  refuses(
    changed((k) => {
      const all = item(k, "ds");
      all.registryDependencies = all.registryDependencies.filter(
        (d) => d !== "@ds/spec-skill",
      );
    }),
    /skills\/ds-spec\/SKILL\.md/,
    /skills\/ds-spec\/md3\.mjs/,
  );
});

test("a skill landed outside the project's .claude/skills is refused", () => {
  refuses(
    changed((k) => {
      const [first] = item(k, "build-skill").files;
      first.target = "@ui/ds/skills/ds-build/SKILL.md";
    }),
    /skills\/ds-build\/SKILL\.md.*~\/\.claude\/skills\/ds-build\/SKILL\.md/,
  );
});

test("a file a skill names that the install does not bring is refused", () => {
  const naming = (text) =>
    changed((k) => {
      k.texts[THEME_SKILL] += `\n${text}\n`;
    });
  refuses(
    naming("Import `<kit>/tokens/nope.css`."),
    /skills\/ds-identity\/SKILL\.md:\d+.*<kit>\/tokens\/nope\.css/,
  );
  refuses(
    naming("See `.claude/skills/ds-identity/nope.md`."),
    /\.claude\/skills\/ds-identity\/nope\.md/,
  );
  refuses(naming("The rules are in `conventions.md`."), /conventions\.md/);
  // The kit's own resolver is a kit file, and no item carries it.
  refuses(
    naming("Then run `<kit>/tokens/resolve-theme.mjs`."),
    /<kit>\/tokens\/resolve-theme\.mjs/,
  );
});

test("a skill that names something of this repository is refused", () => {
  for (const [text, word] of [
    ["Hosted by french-tech-homies.", "french-tech-homies"],
    [
      "The source is github.com/french-tech-homies/design-system.",
      "french-tech-homies",
    ],
  ]) {
    const k = changed((c) => {
      c.texts["built/skills/ds-build/SKILL.md"] += `\n${text}\n`;
    });
    const line = k.texts["built/skills/ds-build/SKILL.md"].split("\n").length - 1;
    refuses(
      k,
      new RegExp(
        `built/skills/ds-build/SKILL\\.md:${line}: "${word}" is this repository's`,
      ),
    );
  }
  // The script of a skill is read too, not only its prose.
  refuses(
    changed((k) => {
      k.texts["built/skills/ds-spec/md3.mjs"] += "\n// french-tech-homies\n";
    }),
    /skills\/ds-spec\/md3\.mjs:\d+: "french-tech-homies"/,
  );
});

test("a skill whose frontmatter does not parse is refused", () => {
  const BUILD_SKILL = "built/skills/ds-build/SKILL.md";
  const rewritten = (rewrite) =>
    changed((k) => {
      const before = k.texts[BUILD_SKILL];
      k.texts[BUILD_SKILL] = rewrite(before);
      assert.notEqual(k.texts[BUILD_SKILL], before, "the fixture changed nothing");
    });
  // A colon and a space in a plain scalar: strict YAML reads a second mapping.
  refuses(
    rewritten((t) => t.replace(/^description: /m, "description: Build screens: ")),
    /skills\/ds-build\/SKILL\.md: frontmatter does not parse/,
  );
  // A name a harness would not find the skill under.
  refuses(
    rewritten((t) => t.replace(/^name: ds-build$/m, "name: build")),
    /skills\/ds-build\/SKILL\.md: frontmatter names the skill "build", and its folder is "ds-build"/,
  );
  // No block at all.
  refuses(
    rewritten((t) => t.replace(/^---\n[\s\S]*?\n---\n/, "")),
    /skills\/ds-build\/SKILL\.md: frontmatter is missing/,
  );
  // A description that is no text.
  refuses(
    rewritten((t) => t.replace(/^description: .*$/m, "description:")),
    /skills\/ds-build\/SKILL\.md: frontmatter has no description/,
  );
});

/* ---- the update command, and when a skill is loaded -------------------- */

test("the update command is written one way, in the README, the docs and every skill", () => {
  const UPDATE = "npx shadcn add @ds/ds --overwrite -y";
  // As shipped: the README and the two skills that speak of an update say it.
  assert.ok(kit.readme.includes(UPDATE));
  assert.ok(kit.texts[UPDATE_SKILL].includes(UPDATE));
  assert.ok(kit.texts["built/skills/ds-build/SKILL.md"].includes(UPDATE));
  const saying = (text) =>
    changed((k) => {
      k.texts[THEME_SKILL] += `\nThen run \`${text}\`.\n`;
    });
  // With the items a project holds, by their names in the registry: passes.
  assert.deepEqual(
    checkInstall(saying("npx shadcn add @ds/ds @ds/next-adapter @ds/preset-editorial --overwrite -y")),
    [],
  );
  // Without `-y` the CLI asks; an item the registry does not hold; one item
  // alone, which leaves the record at the old release; another runner.
  refuses(
    saying("npx shadcn add @ds/ds --overwrite"),
    /skills\/ds-identity\/SKILL\.md:\d+: writes the update command as `npx shadcn add @ds\/ds --overwrite`/,
  );
  refuses(
    saying("npx shadcn add @ds/ds @ds/nope --overwrite -y"),
    /skills\/ds-identity\/SKILL\.md:\d+: .*names @ds\/nope, an item the registry does not hold/,
  );
  refuses(saying("npx shadcn add @ds/button --overwrite -y"), /writes the update command as/);
  refuses(saying("shadcn add @ds/ds --overwrite -y"), /writes the update command as/);
  // The README is held to it too.
  refuses(
    changed((k) => {
      k.readme += "\n`npx shadcn@latest add @ds/ds --overwrite`\n";
    }),
    /README\.md:\d+: writes the update command as/,
  );
  // And every page of docs/.
  assert.ok(Object.keys(kit.docs).includes("docs/updating.md"), "the kit reads docs/");
  refuses(
    changed((k) => {
      k.docs["docs/updating.md"] += "\n`npx shadcn@latest add @ds/ds --overwrite`\n";
    }),
    /docs\/updating\.md:\d+: writes the update command as/,
  );
  // One in a folder of docs/ too: a component's theming page.
  assert.ok(Object.keys(kit.docs).includes("docs/theming/button.md"), "the kit reads docs/theming/");
  refuses(
    changed((k) => {
      k.docs["docs/theming/button.md"] += "\n`npx shadcn@latest add @ds/ds --overwrite`\n";
    }),
    /docs\/theming\/button\.md:\d+: writes the update command as/,
  );
});

test("the update's preview is written the update's way, and its diff names a file", () => {
  const DRY = "npx shadcn add @ds/ds --dry-run";
  const DIFF = "npx shadcn add @ds/ds --diff <path>";
  // As shipped: the README and the two skills that speak of an update say both.
  for (const text of [kit.readme, kit.texts[UPDATE_SKILL], kit.texts["built/skills/ds-build/SKILL.md"]]) {
    assert.ok(text.includes(DRY));
    assert.ok(text.includes(DIFF));
  }
  const saying = (text) =>
    changed((k) => {
      k.texts[THEME_SKILL] += `\nThen run \`${text}\`.\n`;
    });
  // With the items a project holds, and a file: passes.
  assert.deepEqual(
    checkInstall(saying("npx shadcn add @ds/ds @ds/next-adapter --dry-run")),
    [],
  );
  assert.deepEqual(
    checkInstall(saying("npx shadcn add @ds/ds @ds/preset-editorial --diff components/Tag.tsx")),
    [],
  );
  // A shell comment after it is not part of it.
  assert.deepEqual(
    checkInstall(saying("npx shadcn add @ds/ds --dry-run   # writes nothing")),
    [],
  );
  assert.deepEqual(
    checkInstall(saying("npx shadcn add @ds/ds --overwrite -y   # take it")),
    [],
  );
  refuses(saying("npx shadcn add @ds/ds --overwrite # -y"), /writes the update command as/);
  // A diff that names no file shows the first five of the install's files,
  // not the ones that change; one item alone; another runner; an item the
  // registry does not hold.
  refuses(
    saying("npx shadcn add @ds/ds --diff"),
    /skills\/ds-identity\/SKILL\.md:\d+: writes the update's preview as `npx shadcn add @ds\/ds --diff`/,
  );
  refuses(saying("npx shadcn add @ds/button --dry-run"), /writes the update's preview as/);
  refuses(saying("shadcn add @ds/ds --dry-run"), /writes the update's preview as/);
  refuses(
    saying("npx shadcn add @ds/ds @ds/nope --dry-run"),
    /skills\/ds-identity\/SKILL\.md:\d+: .*names @ds\/nope, an item the registry does not hold/,
  );
  // The README is held to it too.
  refuses(
    changed((k) => {
      k.readme += "\n`npx shadcn@latest add @ds/ds --diff`\n";
    }),
    /README\.md:\d+: writes the update's preview as/,
  );
  refuses(
    changed((k) => {
      k.docs["docs/installing.md"] += "\n`npx shadcn add @ds/ds --diff`\n";
    }),
    /docs\/installing\.md:\d+: writes the update's preview as/,
  );
});

test("a skill's description opens with when to load it, within what a listing keeps", () => {
  for (const folder of OWN_SKILLS) {
    assert.match(kit.texts[`built/skills/${folder}/SKILL.md`], /^---\nname: \S+\ndescription: "Use when /, folder);
  }
  const described = (description) =>
    changed((k) => {
      const before = k.texts[THEME_SKILL];
      k.texts[THEME_SKILL] = before.replace(/^description: .*$/m, `description: ${description}`);
      assert.notEqual(k.texts[THEME_SKILL], before, "the fixture changed nothing");
    });
  refuses(
    described("Give this project a look of its own on the MD3 kit."),
    /skills\/ds-identity\/SKILL\.md: the description does not open with "Use when"/,
  );
  refuses(
    described(`Use when ${"the look changes, ".repeat(70)}always.`),
    /skills\/ds-identity\/SKILL\.md: the description is \d+ characters, more than the 1024 a skill listing keeps/,
  );
});

/* ---- Adobe's React Aria skill: named, not shipped ---------------------- */

const BUILD_SKILL = "built/skills/ds-build/SKILL.md";
const ARIA_SKILL = "npx skills add https://react-aria.adobe.com";

test("the shipped kit names Adobe's skill in ds-build and once in the README and docs/", () => {
  assert.ok(kit.texts[BUILD_SKILL].includes(ARIA_SKILL));
  const pages = [kit.readme, ...Object.values(kit.docs)];
  assert.equal(pages.join("\n").split(ARIA_SKILL).length - 1, 1);
  assert.ok(kit.docs["docs/installing.md"].includes(ARIA_SKILL), "said where installing is");
  // The fallback, and where Material's pages are read.
  assert.match(kit.texts[BUILD_SKILL], /https:\/\/react-aria\.adobe\.com\/\w+\.md/);
  assert.match(kit.texts[BUILD_SKILL], /Material's pages with the `ds-spec` skill/);
  // Every file an item carries is read, not only the skills and the scripts.
  for (const { path } of kit.registry.items.flatMap((i) => i.files ?? [])) {
    assert.equal(typeof kit.texts[path], "string", path);
  }
});

test("`npx skills` is a command a skill may name only because COMMANDS lists it", () => {
  // The same sentence with a command of no list is refused (rule 4).
  refuses(
    changed((k) => {
      k.texts[BUILD_SKILL] = k.texts[BUILD_SKILL].replace(
        ARIA_SKILL,
        "npx skillz add https://react-aria.adobe.com",
      );
    }),
    /skills\/ds-build\/SKILL\.md:\d+: names `npx skillz`/,
  );
});

test("the kit's own skills are the four it names, and the folder holds no other", () => {
  assert.deepEqual(
    [...new Set(kit.skillFiles.map((p) => p.split("/")[2]))].sort(),
    [...OWN_SKILLS].sort(),
  );
});

test("an item that carries a skill that is not the kit's is refused", () => {
  const TARGET = "~/.claude/skills/react-aria/SKILL.md";
  // The kit as `readKit()` would hand it with the skill copied into skills/
  // and built like the kit's own: on disk, carried by an item, reached by
  // `ds`, landed in the project's skills folder. Rule 2 is content; only the
  // list of the kit's own skills refuses it.
  const copied = (files) =>
    changed((k) => {
      k.skillFiles = [...k.skillFiles, ...files.map((f) => `built/skills/react-aria/${f}`)].sort();
      for (const f of files) {
        k.texts[`built/skills/react-aria/${f}`] =
          f === "SKILL.md"
            ? "---\nname: react-aria\ndescription: Build accessible components.\n---\n"
            : "# Button\n";
      }
      k.registry.items.push({
        name: "aria-skill",
        type: "registry:file",
        files: files.map((f) => ({
          path: `built/skills/react-aria/${f}`,
          type: "registry:file",
          target: `~/.claude/skills/react-aria/${f}`,
        })),
      });
      item(k, "ds").registryDependencies.push("@ds/aria-skill");
    });
  for (const files of [["SKILL.md"], ["references/Button.md"], ["SKILL.md", "references/Button.md"]]) {
    const problems = checkInstall(copied(files));
    // Nothing else is wrong with it: every problem is the list's.
    assert.ok(problems.length > 0, `passed with ${files} copied into skills/`);
    for (const p of problems) {
      assert.match(p, /"react-aria" that is not one of the kit's own|skills\/react-aria\/ is not one of the kit's own skills/, p);
    }
    assert.ok(problems.some((p) => /^item "aria-skill" carries built\/skills\/react-aria\//.test(p)));
    assert.ok(problems.some((p) => /^skills\/react-aria\/ is not one of the kit's own skills \(ds-identity, ds-build, ds-spec, ds-update\)/.test(p)));
  }
  // On disk and carried by nothing: refused by the list (and by rule 2).
  refuses(
    changed((k) => {
      k.skillFiles = [...k.skillFiles, "built/skills/react-aria/SKILL.md"];
      k.texts["built/skills/react-aria/SKILL.md"] = "---\nname: react-aria\ndescription: x\n---\n";
    }),
    /^skills\/react-aria\/ is not one of the kit's own skills/,
  );
  // Under another path of the kit, landed as a skill.
  refuses(
    changed((k) => {
      item(k, "build-skill").files.push({
        path: "vendor/aria.md",
        type: "registry:file",
        target: TARGET,
      });
    }),
    /item "build-skill" carries vendor\/aria\.md .*"react-aria"/,
  );
  // From a skill folder that is not the kit's, landed in the kit's folder.
  refuses(
    changed((k) => {
      k.skillFiles = [...k.skillFiles, "built/skills/react-aria/references/Button.md"];
      k.texts["built/skills/react-aria/references/Button.md"] = "# Button\n";
      item(k, "ds").files.push({
        path: "built/skills/react-aria/references/Button.md",
        type: "registry:file",
        target: "@ui/ds/aria/Button.md",
      });
    }),
    /item "ds" carries built\/skills\/react-aria\/references\/Button\.md/,
  );
});

test("the command that installs Adobe's skill is said in ds-build and once in the README and docs/, nowhere else", () => {
  refuses(
    changed((k) => {
      k.texts[THEME_SKILL] += `\nRun \`${ARIA_SKILL}\`.\n`;
    }),
    /skills\/ds-identity\/SKILL\.md: names `npx skills add`/,
  );
  // A kit file an item carries, not a skill.
  refuses(
    changed((k) => {
      k.texts["components/Button.tsx"] += `\n// ${ARIA_SKILL}\n`;
    }),
    /components\/Button\.tsx: names `npx skills add`/,
  );
  refuses(
    changed((k) => {
      k.texts[BUILD_SKILL] = k.texts[BUILD_SKILL].replace(ARIA_SKILL, "");
    }),
    /skills\/ds-build\/SKILL\.md: does not name `npx skills add`/,
  );
  // Said again on the front page, or on another page of docs/.
  refuses(
    changed((k) => {
      k.readme += `\n${ARIA_SKILL}\n`;
    }),
    /README\.md and docs\/: name `npx skills add` 2 times/,
  );
  refuses(
    changed((k) => {
      k.docs["docs/using.md"] += `\n${ARIA_SKILL}\n`;
    }),
    /README\.md and docs\/: name `npx skills add` 2 times/,
  );
  refuses(
    changed((k) => {
      k.docs["docs/installing.md"] = k.docs["docs/installing.md"].replace(ARIA_SKILL, "");
    }),
    /README\.md and docs\/: name `npx skills add` 0 times/,
  );
});

test("React Aria's MCP server is named nowhere an install reaches", () => {
  for (const text of [
    "Or `npx @react-aria/mcp@latest`.",
    "The React Aria MCP server answers the same.",
    "Use the MCP server of react-aria.",
  ]) {
    refuses(
      changed((k) => {
        k.texts[BUILD_SKILL] += `\n${text}\n`;
      }),
      /skills\/ds-build\/SKILL\.md: names React Aria's MCP server/,
    );
  }
});
