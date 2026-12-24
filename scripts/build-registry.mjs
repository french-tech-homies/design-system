#!/usr/bin/env node
/* =============================================================================
   Generate registry.json for the MD3 kit → then `shadcn build` → r/

     npm run registry:build

   The kit is distributed as a shadcn registry under the `@ds` namespace:

     // consumer's components.json
     "registries": { "@ds": "https://french-tech-homies.github.io/design-system/r/{name}.json" }
     npx shadcn add @ds/button        # one component (+ its deps)
     npx shadcn add @ds/ds           # the whole kit

   Everything is derived from the kit's own files so the registry cannot drift from
   the source: component items point `files[].path` at the kit files
   themselves, the `tokens` item carries the theme files whole, and the
   `theme` item's cssVars are parsed from tokens/bridge-shadcn.css.

   No item writes a palette value into a project's entry CSS. The theme
   travels as files (`tokens`) the entry CSS imports, so a project that
   generated a theme of its own from its DESIGN.md imports that one instead,
   and no `add` can put the kit's default back over it. `ds`, the one install
   and every update, writes nothing at all into that file. What `theme` and
   `base` still write, asked for by name, is the shadcn bridge: references to
   the roles (`--background: var(--md-sys-color-background)`), the same under
   any theme. The bridge is also a file (`tokens/bridge-shadcn.css`), and
   importing it is how a project that installed `ds` gets it.

   Kit files import each other with relative paths, which the shadcn
   transformer leaves untouched, so every file carries an explicit `target`
   that mirrors the kit tree under the consumer's ui alias (`@ui/ds/…`).

   Everything written here is a build output, ignored by git: registry.json,
   RELEASE.json, releases/, built/skills/ and, by `shadcn build`, r/. A file
   that digests every other would conflict whenever two branches change
   anything. Node builtins only: scripts/decide-publish.mjs runs this script
   on a bare checkout of a commit, with no node_modules.
   ========================================================================== */

import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

import { RECORD, digests, itemRecord, landedText } from "../changed.mjs";
import { kitRange } from "./ranges.mjs";
import { BUILT_SKILLS, writeSkills } from "./skill-pages.mjs";

const KIT = ".";
const NS = "@ds";
const UI = "@ui/ds"; // resolved from the consumer's components.json aliases

const RAC = "react-aria-components";

// The kit's version, stamped into every generated item so a consumer can tell
// which release their copy came from. package.json is the only source of
// truth; `.github/workflows/checks.yml` fails if a generated item
// disagrees with it. It rides in `meta` because `version` is not a field of
// shadcn's registry-item schema, and `meta` is the schema's free-form slot —
// which is also where the licence is declared, so the terms are readable from
// any item's JSON before a single file is copied.
const PACKAGE = JSON.parse(readFileSync(`${KIT}/package.json`, "utf8"));
const VERSION = PACKAGE.version;

/** `name@range`, the range read from the kit's own package.json (or, for a
    package it does not hold, RANGES_OUTSIDE_PACKAGE in
    scripts/ranges.mjs), so an install takes what the kit is built and
    tested on. Every npm dependency of every item goes through it: `shadcn
    add` installs a bare name at its latest version, whatever major that is. */
const pinned = (name) => {
  const range = kitRange(PACKAGE, name);
  if (!range) throw new Error(`${name} has no range in the kit's package.json`);
  return `${name}@${range}`;
};
const stamp = { meta: { kit: "french-tech-homies/design-system", version: VERSION, license: "MIT" } };

/* ---- the licence rides with the code ---------------------------------- */

// MIT asks for the notice to travel with "all copies or substantial portions
// of the Software", and this kit is copy-distributed: `shadcn add` writes the
// source into someone else's tree, where nothing else would carry the terms.
// So the notice is a registry item, not merely a file in this repo. It is a
// `registry:file` landing beside the copied kit — `@ui/ds/LICENSE`, the same
// alias-relative target every source file uses, so the folder a consumer ends
// up with mirrors this one — and *every* item below depends on it. `add
// @ds/button` therefore delivers the licence exactly as `add @ds/ds` does;
// re-adding it is a no-op, because an identical file is skipped.
const LICENSE = "license";

const licenseItem = {
  name: LICENSE,
  type: "registry:file",
  title: "MIT licence",
  description:
    "The kit's MIT notice, landed next to the copied files at <ui>/ds/LICENSE. Every other item depends on it, so any install carries the licence with the code.",
  files: [
    {
      path: "LICENSE",
      type: "registry:file",
      target: `${UI}/LICENSE`,
    },
  ],
  ...stamp,
};

/* ---- the update check -------------------------------------------------- */

// `changed.mjs` lists the kit files a project changed since it installed
// them, read against the release record (`RELEASE.json`, written at the end
// of this script). The check is an item of its own, which `ds` depends on, so
// a copy installed before there was a record can add this one file and be
// told plainly that the check cannot speak for it. The record is carried by
// `ds` alone: only the whole install replaces it, so an `add` of one item at
// a newer release never makes it say a release the other files are not at.
// An item `ds` does not bring carries a record of its own instead: see "the
// release record" at the end of this script.
const CHANGED = "changed";

const changedItem = {
  name: CHANGED,
  type: "registry:file",
  title: "Update check",
  description:
    "Lists the kit files a project changed since it installed them, before an update overwrites them: `node <ui>/ds/changed.mjs`. Reads the release record the whole install brings (<ui>/ds/RELEASE.json) and the record each adapter or preset brings (<ui>/ds/releases/); writes nothing, merges nothing. Names the files changed or missing, the optional items left at an earlier release, and prints the update command for what the project holds. Exit 0: none differs. 1: some do, or a file of what the project holds is missing. 2: it cannot tell (no record: a copy installed before 0.3.0).",
  files: [
    {
      path: "changed.mjs",
      type: "registry:file",
      target: `${UI}/changed.mjs`,
    },
  ],
  registryDependencies: [`${NS}/${LICENSE}`],
  ...stamp,
};

/* ---- the theme, as files ---------------------------------------------- */

const read = (p) => readFileSync(`${KIT}/${p}`, "utf8");
const dirnameOf = (p) => p.slice(0, p.lastIndexOf("/"));

// The kit's default theme and the DESIGN.md it is generated from, landed
// under `<ui>/ds/` exactly as they sit here. A project imports the two
// stylesheets from its entry CSS until it generates its own; the generator
// (`design-md` below) reads `theme.v4.css` beside itself as its template.
// The project's own DESIGN.md and theme folder are never a target: an `add`
// cannot reach them.
const TOKENS = "tokens";

const tokensItem = {
  name: TOKENS,
  type: "registry:file",
  title: "MD3 theme files",
  description:
    "The kit's default theme as files under <ui>/ds/: tokens/theme.css (the 49 Material color roles, light + dark), tokens/theme.v4.css (the Tailwind v4 @theme inline mapping: type, shape, elevation, motion, state layers), tokens/bridge-shadcn.css, the complete tokens/DESIGN.resolved.md, and the kit's neutral DESIGN.md they are generated from. Import theme.css and theme.v4.css from your entry CSS, or the ones generated from your own DESIGN.md.",
  files: [
    "tokens/theme.css",
    "tokens/theme.v4.css",
    "tokens/bridge-shadcn.css",
    "tokens/DESIGN.resolved.md",
    "DESIGN.md",
  ].map((path) => ({
    path,
    type: "registry:file",
    target: `${UI}/${path}`,
  })),
  registryDependencies: [`${NS}/${LICENSE}`],
  ...stamp,
};

/* ---- the DESIGN.md generator ------------------------------------------ */


// DESIGN.md → theme. Two files beside the template they read, so the command
// is the same in a project as here: `npx tsx <ui>/ds/tokens/generate-theme.mjs
// DESIGN.md --out theme`. Dev dependencies, because a theme is generated at
// authoring time: the colour library and `yaml` are what the derivation
// imports, `tsx` runs it (the colour library's ESM has extension-less imports
// Node refuses), and `@google/design.md` is the format's linter (`designmd`).
const designMdItem = {
  name: "design-md",
  type: "registry:file",
  title: "DESIGN.md generator",
  description:
    "Turns a project's DESIGN.md into its theme and writes the complete file back: tokens/design-md.mjs (the derivation) and tokens/generate-theme.mjs (the command), under <ui>/ds/. Run with `npx tsx <ui>/ds/tokens/generate-theme.mjs DESIGN.md --out theme`; lint with `npx designmd lint DESIGN.md`.",
  devDependencies: [
    "@material/material-color-utilities",
    "yaml",
    "tsx",
    "@google/design.md",
  ].map(pinned),
  files: ["tokens/design-md.mjs", "tokens/generate-theme.mjs"].map((path) => ({
    path,
    type: "registry:file",
    target: `${UI}/${path}`,
  })),
  registryDependencies: [`${NS}/${TOKENS}`, `${NS}/${LICENSE}`],
  ...stamp,
};

/* ---- the shadcn bridge → registry:theme ------------------------------- */

/** `selector {` block body from a CSS file. */
function block(css, selector) {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`no "${selector}" block`);
  const open = css.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") depth++;
    if (css[i] === "}" && --depth === 0) return css.slice(open + 1, i);
  }
  throw new Error(`unterminated "${selector}" block`);
}

/** `--name: value;` declarations → { name: value } (no leading dashes).
    Comments are stripped first: the token files explain themselves in prose
    that quotes declarations, and a match inside a comment runs on to the next
    real `;` and eats the declaration that follows it. */
function declarations(body) {
  const out = {};
  for (const m of body
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .matchAll(/--([a-z0-9-]+):\s*([^;]+);/gis)) {
    out[m[1]] = m[2].replace(/\s+/g, " ").trim();
  }
  return out;
}

const bridge = declarations(block(read("tokens/bridge-shadcn.css"), ":root,\n.dark"));

// Bridge only. Every value is a `var(--md-sys-color-*)` reference (and the
// radius base), so it reads whichever theme the entry CSS imports and is the
// same in both schemes. Nothing here names a colour: the palette, the
// `@theme inline` mapping, the utilities, the ambient `color` and the dark
// variant line all live in the theme files.
const themeItem = {
  name: "theme",
  type: "registry:theme",
  title: "MD3 theme",
  description:
    "The kit's theme files (through `tokens`) and the shadcn variable bridge. Writes only the bridge into your CSS (--background: var(--md-sys-color-background), …), never a palette value: import <ui>/ds/tokens/theme.css and theme.v4.css, or your own generated ones, from your entry CSS.",
  registryDependencies: [`${NS}/${TOKENS}`, `${NS}/${LICENSE}`],
  cssVars: { light: bridge, dark: bridge },
  ...stamp,
};

/* ---- presets ---------------------------------------------------------- */

// A preset is layer 1 (tokens) shipped as one more file: it is class-scoped
// (`.preset-editorial`), it redefines the `--md-sys-*` system tokens, and it
// carries the anatomy block that a style-module fork would otherwise provide.
// Adding it never touches the palette a project already has — the consumer
// opts in by importing the file and setting the class.
const presets = [
  {
    name: "preset-editorial",
    type: "registry:file",
    title: "Editorial preset",
    description:
      "A deliberately un-Material identity for the kit: hand-written 49-role palette, 2px corners instead of pills, a serif face, 1px hairlines instead of elevation shadows, quicker motion and stacked field labels. Import it after tokens/theme.v4.css and put `preset-editorial` on <html>.",
    files: [
      {
        path: "tokens/preset-editorial.css",
        type: "registry:file",
        target: `${UI}/tokens/preset-editorial.css`,
      },
    ],
    // The theme files, not the `theme` item: an update names this item
    // beside `ds`, and nothing an update names may reach an item that writes
    // into the project's CSS (`scripts/check-install.mjs`).
    registryDependencies: [`${NS}/${TOKENS}`, `${NS}/${LICENSE}`],
    ...stamp,
  },
];

/* ---- files → registry items ------------------------------------------ */

const file = (rel, type = "registry:ui") => ({
  path: rel,
  type,
  target: `${UI}/${rel}`,
});

const item = ({
  name,
  title,
  description,
  type = "registry:ui",
  files,
  dependencies = [],
  deps = [],
}) => ({
  name,
  type,
  title,
  description,
  ...(dependencies.length ? { dependencies: dependencies.map(pinned) } : {}),
  // The licence is appended to every item's dependencies — see licenseItem.
  registryDependencies: [...deps, LICENSE].map((d) => `${NS}/${d}`),
  files,
  ...stamp,
});

const components = [
  item({
    name: "utils",
    type: "registry:lib",
    title: "Kit utils",
    description:
      "twMergeConfig, cn, tv and focusRing bound to the MD3 scales (server-safe).",
    files: [file("utils.ts", "registry:lib")],
    dependencies: ["clsx", "tailwind-merge", "tailwind-variants"],
  }),
  item({
    name: "render-props",
    type: "registry:lib",
    title: "Render-prop helpers",
    description:
      "composeTailwindRenderProps for React Aria className render props (client-only).",
    files: [file("render-props.ts", "registry:lib")],
    dependencies: [RAC],
    deps: ["utils"],
  }),
  item({
    name: "recipe",
    type: "registry:lib",
    title: "Recipe helpers",
    description:
      "How a project's extension of a component's recipe is made and checked: a new value added, one of the same name replaced whole, a wrong name refused (server-safe).",
    files: [file("recipe.ts", "registry:lib")],
    deps: ["utils"],
  }),
  item({
    name: "recipes-provider",
    type: "registry:lib",
    title: "Recipes provider",
    description:
      "RecipesProvider: gives a project's recipes to every component under it at once, by component, and imports none of them (client-only).",
    files: [file("recipes-provider.tsx", "registry:lib")],
  }),
  item({
    name: "motion",
    type: "registry:lib",
    title: "Overlay and press motion",
    description:
      "How the overlays come and go: a dialog and a modal side sheet grow out of the control that opened them, a pop-up unrolls from the edge that touches its trigger, the others slide or fade; a bottom sheet and a modal navigation drawer follow a swipe; a closed snackbar and a cleared badge animate out; a compact control dips while it is pressed; and nothing moves under reduced motion (client-only).",
    files: [file("motion.ts", "registry:lib")],
  }),
  item({
    name: "glide",
    type: "registry:lib",
    title: "Layout motion",
    description:
      "How chips make room, rows glide to their new place and what is removed leaves, with Motion: its light form, its features loaded on demand, timed by the theme, and still under reduced motion (client-only).",
    files: [
      file("glide.tsx", "registry:lib"),
      file("glide-features.ts", "registry:lib"),
    ],
    dependencies: ["motion"],
  }),
  item({
    name: "icons",
    type: "registry:lib",
    title: "Icon contract",
    description:
      "IconComponent / IconProp types, renderIcon, and the kit's built-in SVGs.",
    files: [file("icons.tsx", "registry:lib")],
  }),
  item({
    name: "typography",
    title: "Typography",
    description:
      "Display, Headline, Title, Body and Label primitives on the MD3 type scale, across its two faces (brand for display/headline/title, plain for body/label).",
    files: [file("primitives/Typography.tsx")],
    deps: ["utils"],
  }),
  item({
    name: "state-layer",
    title: "State layer",
    description:
      "MD3 interaction state overlay (hover 8 %, focus/press 10 %, drag 16 %), whose opacities come from the theme's --md-sys-state-* tokens through the state-opacity-* utilities.",
    files: [file("primitives/StateLayer.tsx")],
    deps: ["utils"],
  }),
  item({
    name: "button",
    title: "Button",
    description:
      "Filled, tonal, outlined, text, elevated and FAB variants, in Material's five sizes and two shapes, optionally toggleable.",
    files: [file("components/Button.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "icons", "button-group", "loading-indicator-recipe"],
  }),
  item({
    name: "button-group",
    title: "Button group",
    description:
      "Standard and connected groups of buttons and icon buttons, with single or multiple selection.",
    files: [file("components/ButtonGroup.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider"],
  }),
  item({
    name: "segmented-button",
    title: "Segmented button",
    description: "Single- and multi-select segmented buttons.",
    files: [file("components/SegmentedButton.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "icons"],
  }),
  item({
    name: "split-button",
    title: "Split button",
    description: "A button and the menu of related actions beside it.",
    files: [file("components/SplitButton.tsx")],
    dependencies: [],
    deps: ["utils", "recipe", "recipes-provider", "icons", "button", "button-group", "menu"],
  }),
  item({
    name: "fab-menu",
    title: "FAB menu",
    description: "A FAB that opens two to six related actions.",
    files: [file("components/FabMenu.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "icons", "button"],
  }),
  item({
    name: "icon-button",
    title: "Icon button",
    description:
      "Standard, filled, tonal and outlined icon buttons in Material's five sizes, optionally toggleable.",
    files: [file("components/IconButton.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "icons", "button-group", "badge"],
  }),
  item({
    name: "chip",
    title: "Chip",
    description:
      "Assist, filter and input chips, and their sets, whose chips glide to make room for each other.",
    files: [file("components/Chip.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "glide", "icons", "typography"],
  }),
  item({
    name: "card",
    title: "Card",
    description: "Filled, outlined and elevated cards with CardContent.",
    files: [file("components/Card.tsx"), file("components/CardView.tsx")],
    deps: ["utils", "recipe", "recipes-provider", "typography"],
  }),
  item({
    name: "carousel",
    title: "Carousel",
    description:
      "Material 3 carousel in its six layouts (multi-browse, uncontained, uncontained multi-aspect ratio, hero, center-aligned hero, full-screen) on React Aria Button and Link: scroll snap, keyline sizing with parallax, reduced-motion fallback, arrow keys.",
    files: [file("components/Carousel.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider"],
  }),
  item({
    name: "table",
    title: "Table",
    description:
      "Data table on React Aria Table: sortable columns, optional row selection (checkbox column added), empty state, dense rows, cells cut to one line — M2 data-table measurements on M3 roles.",
    files: [file("components/Table.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "glide", "icons", "render-props", "checkbox", "tooltip"],
  }),
  item({
    name: "tag",
    title: "Tag",
    description:
      "Static label on a colour-role container (tonal / filled / outlined × neutral / primary / secondary / tertiary / error) — order numbers, plans, statuses.",
    files: [file("components/Tag.tsx")],
    deps: ["utils", "recipe", "recipes-provider", "typography"],
  }),
  item({
    name: "link",
    title: "Link",
    description:
      "Text link on React Aria Link, in a sentence or in a list of links: primary or inherited colour, underlined always or on hover and focus, routed through the router adapter.",
    files: [file("components/Link.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "render-props"],
  }),
  item({
    name: "context-menu",
    title: "ContextMenu",
    description:
      "The kit's menu asked for on something itself: an area that opens it at the pointer on a right click or a long press, and at the focused element from the keyboard.",
    files: [file("components/ContextMenu.tsx")],
    dependencies: [RAC],
    deps: ["menu"],
  }),
  item({
    name: "tree",
    title: "Tree",
    description:
      "A hierarchy opened level by level, on React Aria Tree: a list item's row at each level, 24dp of indent, selection by row or by checkbox, a dense variant.",
    files: [file("components/Tree.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "glide", "render-props", "icons", "checkbox"],
  }),
  item({
    name: "drop-zone",
    title: "DropZone and FileTrigger",
    description:
      "An area files are dropped onto, on React Aria DropZone (a dashed outlined box, or bare over an area with its own look), and FileTrigger, which opens the file chooser from a kit button.",
    files: [file("components/DropZone.tsx"), file("components/FileTrigger.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "render-props"],
  }),
  item({
    name: "popover",
    title: "Popover",
    description:
      "A surface for any content beside its trigger, on React Aria Popover and Dialog: not modal, focus kept in, closed by Escape or a press outside. The rich tooltip's container.",
    files: [file("components/Popover.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "render-props"],
  }),
  item({
    name: "grow-surface",
    title: "Grow surface",
    description:
      "A button, a FAB or an extended FAB that grows, where it stands, into a surface holding a short form or a confirmation, on React Aria Popover and Dialog: not modal, no scrim, focus kept in and given back.",
    files: [file("components/GrowSurface.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "icons", "icon-button"],
  }),
  item({
    name: "breadcrumbs",
    title: "Breadcrumbs",
    description:
      "The path to the current page on React Aria Breadcrumbs: links to each level above it and the page itself, with a mirrored chevron between two.",
    files: [file("components/Breadcrumbs.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "render-props", "icons", "link"],
  }),
  item({
    name: "badge",
    title: "Badge",
    description:
      "Material badge: a 6dp notification dot or a 16dp count on error (999+ at most), anchored on an icon's top trailing corner, and the words a host joins to its name.",
    files: [file("components/Badge.tsx"), file("components/BadgeView.tsx")],
    deps: ["utils", "recipe", "recipes-provider"],
  }),
  item({
    name: "avatar",
    title: "Avatar",
    description:
      "Round person picture with an initials fallback when the image is missing or fails, sized by `size`.",
    files: [file("components/Avatar.tsx")],
    deps: ["utils", "recipe", "recipes-provider", "icons"],
  }),
  item({
    name: "list-item",
    title: "List item",
    description:
      "Material list row with leading/trailing elements (use inside GridList).",
    files: [file("components/ListItem.tsx")],
    deps: ["utils", "recipe", "recipes-provider", "typography"],
  }),
  item({
    name: "grid-list",
    title: "List (GridList)",
    description:
      "React Aria GridList collection with MD3 state layers on items.",
    files: [file("components/GridList.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "glide", "render-props", "icons", "icon-button"],
  }),
  item({
    name: "menu-item",
    title: "Menu item",
    description: "Menu row with icons, supporting text and shortcut.",
    files: [file("components/MenuItem.tsx"), file("components/MenuItemView.tsx")],
    deps: ["utils", "recipe", "recipes-provider", "icons", "typography"],
  }),
  item({
    name: "menu",
    title: "Menu",
    description: "Popover menu from any trigger, items as data.",
    files: [file("components/Menu.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "menu-item"],
  }),
  item({
    name: "dialog-content",
    title: "Dialog content",
    description:
      "Icon, headline, supporting text and actions for a dialog.",
    files: [file("components/DialogContent.tsx"), file("components/DialogContentView.tsx")],
    deps: ["utils", "recipe", "recipes-provider", "icons", "typography", "button"],
  }),
  item({
    name: "dialog",
    title: "Dialog",
    description: "React Aria Dialog wrapping DialogContent.",
    files: [file("components/Dialog.tsx")],
    dependencies: [RAC],
    deps: ["dialog-content"],
  }),
  item({
    name: "modal",
    title: "Modal",
    description: "Modal overlay with MD3 enter/exit motion.",
    files: [file("components/Modal.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion"],
  }),
  item({
    name: "modal-dialog",
    title: "Modal dialog",
    description: "Dialog inside a modal overlay, driven by isOpen.",
    files: [file("components/ModalDialog.tsx")],
    deps: ["dialog", "modal"],
  }),
  item({
    name: "disclosure",
    title: "Disclosure",
    description:
      "Expand/collapse on React Aria Disclosure: one section, or a DisclosureGroup (the accordion, single or allowsMultipleExpanded). MD3 publishes no page for this component — the anatomy is a 56dp list row with a state layer, outline-variant hairlines and MD3 motion, documented in the doc comment.",
    files: [file("components/Disclosure.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "icons", "render-props"],
  }),
  item({
    name: "side-sheet",
    title: "Side sheet",
    description: "Standard (inline) or modal side sheet.",
    files: [file("components/SideSheet.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "icons", "icon-button", "typography"],
  }),
  item({
    name: "bottom-sheet",
    title: "Bottom sheet",
    description:
      "Standard or modal bottom sheet: surface-container-low with extra-large top corners, a drag handle that cycles partial and expanded heights by press, keyboard or swipe, a swipe down that closes it, and the modal form on React Aria ModalOverlay + Modal + Dialog.",
    files: [file("components/BottomSheet.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "icons", "icon-button", "typography"],
  }),
  item({
    name: "tooltip",
    title: "Tooltip",
    description: "Plain and rich tooltips.",
    files: [file("components/Tooltip.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "typography"],
  }),
  item({
    name: "preview-trigger",
    title: "Preview trigger",
    description:
      "A non-modal popover that opens on hover, focus and long press and may hold interactive content — React Aria PreviewTrigger on a Material container surface. MD3 has no page for it; the doc comment says so and points at the rich tooltip for the simpler case.",
    files: [file("components/PreviewTrigger.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion"],
  }),
  item({
    name: "tabs",
    title: "Tabs",
    description:
      "Material primary and secondary tabs on React Aria Tabs: 48dp rows (64dp with a stacked icon), the 1dp divider, a 3dp rounded indicator that hugs its label for primary and a 2dp full-width one for secondary, fixed or scrollable.",
    files: [file("components/Tabs.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "icons", "render-props", "typography", "badge"],
  }),
  item({
    name: "snackbar",
    title: "Snackbar",
    description:
      "One-at-a-time bottom snackbar on React Aria Toast: a global queue and snackbar(text, { action, close, timeout }) helper, auto-dismiss paused on hover / focus, persistent when actionable.",
    files: [file("components/Snackbar.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "icons", "render-props"],
  }),
  item({
    name: "bottom-navigation",
    title: "Bottom navigation",
    description:
      "Material navigation bar: a <nav> of three to five destinations as React Aria links or buttons, with aria-current on the active one and a pill indicator behind its icon.",
    files: [file("components/BottomNavigation.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "icons", "typography", "badge"],
  }),
  item({
    name: "top-app-bar",
    title: "Top app bar",
    description:
      "Material top app bar in the spec's four baseline types (small, center-aligned, medium, large) with a leading action, a heading title, an optional subtitle and trailing actions. No on-scroll collapse — documented in the doc comment.",
    files: [file("components/TopAppBar.tsx")],
    deps: ["utils", "recipe", "recipes-provider", "typography"],
  }),
  item({
    name: "toolbar",
    title: "Toolbar",
    description:
      "Material toolbar on React Aria Toolbar: docked (64dp, full width, square) or floating (64dp pill at elevation 3, horizontal or vertical), standard or vibrant colours painted onto the kit's icon buttons, and an optional FAB beside a floating one.",
    files: [file("components/Toolbar.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "render-props"],
  }),
  item({
    name: "search",
    title: "Search",
    description:
      "Material search: SearchBar on React Aria SearchField (56dp pill, Escape and a clear button empty it), and SearchView, the bar that opens a filtered list of suggestions on Autocomplete and ListBox, docked or full screen, divided or contained.",
    files: [file("components/Search.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "icons", "render-props"],
  }),
  item({
    name: "navigation-rail",
    title: "Navigation rail",
    description:
      "The vertical destination list of a medium or expanded window, in both spec states: collapsed at 96dp with vertical items and a 56x32 pill indicator, expanded at 220dp with horizontal items in a full-width pill. A <nav> of links or buttons, not a tab set.",
    files: [file("components/NavigationRail.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "icons", "typography", "bottom-navigation"],
  }),
  item({
    name: "navigation-drawer",
    title: "Navigation drawer",
    description:
      "The full-height destination list, standard (inline, elevation 0) and modal (scrim, focus trap, Escape, a swipe towards its edge, on React Aria Modal + Dialog). 360dp with 16dp trailing corners, 56dp full-pill active indicators, optional headlines and Divider-separated sections.",
    files: [file("components/NavigationDrawer.tsx")],
    dependencies: [RAC],
    deps: [
      "utils",
      "recipe",
      "recipes-provider",
      "motion",
      "icons",
      "typography",
      "divider",
      "bottom-navigation",
    ],
  }),
  item({
    name: "slider",
    title: "Slider",
    description: "Single or range slider.",
    files: [file("components/Slider.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider"],
  }),
  item({
    name: "empty-state",
    title: "Empty state",
    description: "Illustration, headline, supporting text and actions.",
    files: [file("components/EmptyState.tsx"), file("components/EmptyStateView.tsx")],
    deps: ["utils", "recipe", "recipes-provider", "typography"],
  }),
  item({
    name: "pressable",
    title: "Pressable",
    description:
      "A button, or a link, that holds anything (an avatar, a card's content, a line of text), with the state layer and the focus ring.",
    files: [file("components/Pressable.tsx")],
    deps: ["utils", "recipe", "recipes-provider", "render-props"],
  }),
  item({
    name: "skeleton",
    title: "Skeleton",
    description:
      "A placeholder the shape of content that is loading (a line of text, a rectangle, a circle), and the group that says \"Loading\" once for a region.",
    files: [file("components/Skeleton.tsx")],
    deps: ["utils", "recipe", "recipes-provider"],
  }),
  item({
    name: "divider",
    title: "Divider",
    description:
      "The 1dp outline-variant line: full-width, inset (16dp leading) and middle-inset, horizontal or vertical, decorative by default.",
    files: [file("components/Divider.tsx")],
    deps: ["utils", "recipe", "recipes-provider"],
  }),
  item({
    name: "progress-indicator",
    title: "Progress indicator",
    description:
      "Linear and circular progress indicators, each flat or wavy, determinate or indeterminate, on React Aria ProgressBar — primary active indicator, secondary-container track, a 4dp gap, and a stop indicator on the determinate linear bar. Carries its own keyframe; no animation library.",
    files: [file("components/ProgressIndicator.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "render-props"],
  }),
  item({
    name: "loading-indicator-recipe",
    type: "registry:lib",
    title: "Loading indicator recipe",
    description:
      "The client half of the loading indicator's recipe, with none of its outlines: the shapes' names, its classes, the recipe's type, its context, the provider's key `loadingIndicator`, and the hook a loading button draws the project's shapes by.",
    files: [file("components/loading-indicator-recipe.ts", "registry:lib")],
    deps: ["utils", "recipes-provider"],
  }),
  item({
    name: "loading-indicator",
    title: "Loading indicator",
    description:
      "Material 3 Expressive loading indicator on React Aria ProgressBar, always indeterminate: a looping morph through seven Material shapes, or through those a project chooses among them, default or contained, 24–240dp. Carries its own keyframes; no animation library.",
    files: [file("components/LoadingIndicator.tsx")],
    dependencies: [RAC],
    deps: ["recipe", "recipes-provider", "render-props", "loading-indicator-recipe"],
  }),
  item({
    name: "meter",
    title: "Meter",
    description:
      "A quantity within a known range (a quota, a disk's use) on React Aria Meter, drawn with the determinate linear progress indicator's anatomy: a colour-role active indicator, secondary-container track, a 4dp gap and a stop indicator. No motion. One of the kit's own: Material 3 does not describe a meter.",
    files: [file("components/Meter.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "render-props"],
  }),
  item({
    name: "color-area",
    title: "Color area",
    description: "React Aria ColorArea styled for MD3.",
    files: [file("components/color/ColorArea.tsx")],
    dependencies: [RAC],
  }),
  item({
    name: "color-field",
    title: "Color field",
    description: "Hex input for a color value.",
    files: [file("components/color/ColorField.tsx")],
    dependencies: [RAC],
  }),
  item({
    name: "color-slider",
    title: "Color slider",
    description: "Single-channel color slider.",
    files: [file("components/color/ColorSlider.tsx")],
    dependencies: [RAC],
  }),
  item({
    name: "color-swatch",
    title: "Color swatch",
    description: "Color preview swatch.",
    files: [file("components/color/ColorSwatch.tsx")],
    dependencies: [RAC],
  }),
  item({
    name: "color-picker",
    title: "Color picker",
    description: "Swatch trigger opening area, hue slider and hex field.",
    files: [file("components/color/ColorPicker.tsx")],
    dependencies: [RAC],
    deps: ["motion", "color-area", "color-field", "color-slider", "color-swatch"],
  }),
  item({
    name: "field-styles",
    type: "registry:lib",
    title: "Field styles",
    description:
      "The MD3 field container as tailwind-variants slots (filled / outlined, floating label, icons, supporting text) with a kind variant for typed, composite, segmented and trigger fields — the one style module behind TextField, NumberField, PhoneField, Select, ComboBox and the date and time pickers — and the client half that makes it a recipe a project extends for every field at once (extendFieldRecipe, the provider's key `field`).",
    files: [
      file("components/field-styles.ts", "registry:lib"),
      file("components/field-recipe.ts", "registry:lib"),
    ],
    deps: ["utils", "recipe", "recipes-provider"],
  }),
  item({
    name: "text-field",
    title: "Text field",
    description:
      "Filled and outlined text fields with floating label, icons, supporting text, error and character counter.",
    files: [file("components/TextField.tsx")],
    dependencies: [RAC],
    deps: ["utils", "icons", "render-props", "field-styles"],
  }),
  item({
    name: "number-field",
    title: "Number field",
    description:
      "Locale-aware number field: Intl.NumberFormat formatting, min / max / step, arrow-key and wheel stepping, optional trailing − / + steppers.",
    files: [file("components/NumberField.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "icons", "render-props", "field-styles"],
  }),
  item({
    name: "phone-field",
    title: "Phone field",
    description:
      "Phone number field: E.164 value, as-you-type international formatting and a flag + calling-code country picker in the leading slot (react-phone-number-input on the text-field container).",
    files: [file("components/PhoneField.tsx")],
    dependencies: [RAC, "react-phone-number-input"],
    deps: ["utils", "recipe", "recipes-provider", "motion", "icons", "render-props", "field-styles", "menu-item"],
  }),
  item({
    name: "image-field",
    title: "Image field",
    description:
      'Image upload: drop zone + tonal "Choose image" (React Aria DropZone + FileTrigger), preview with remove icon button and replace, size / type rejection. Value is a data URL.',
    files: [file("components/ImageField.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "icons", "button", "icon-button", "card"],
  }),
  item({
    name: "checkbox",
    title: "Checkbox",
    description:
      "Checkbox and CheckboxGroup with indeterminate, error and disabled states.",
    files: [file("components/Checkbox.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "icons", "render-props"],
  }),
  item({
    name: "switch",
    title: "Switch",
    description: "MD3 switch with growing handle and optional icons.",
    files: [file("components/Switch.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "icons", "render-props"],
  }),
  item({
    name: "radio",
    title: "Radio",
    description:
      "Radio and RadioGroup with label, supporting text, error and orientation.",
    files: [file("components/Radio.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "render-props"],
  }),
  item({
    name: "select",
    title: "Select",
    description:
      "Exposed dropdown menu: text-field-shaped trigger with floating label opening a menu of options.",
    files: [file("components/Select.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "icons", "render-props", "field-styles", "menu-item"],
  }),
  item({
    name: "date-picker-styles",
    type: "registry:lib",
    title: "Date picker styles",
    description:
      "The MD3 calendar as tailwind-variants slots: the docked popover, the month and year menu buttons, the weekday row, the day cell in every state (today, selected, outside month, disabled, a range's band), the year grid and the month and year menus — the style module behind DatePicker and DateRangePicker, and the recipe extendDatePickerRecipe extends.",
    files: [file("components/date-picker-styles.ts", "registry:lib")],
    deps: ["utils", "motion"],
  }),
  item({
    name: "picker-dialog-styles",
    type: "registry:lib",
    title: "Picker dialog styles",
    description:
      "The MD3 picker dialog as tailwind-variants slots: container, supporting text, headline, divider, actions and the full-screen layout — the style module behind the date and time pickers' dialogs — and the client half that makes it a recipe a project extends for all of them at once (extendPickerDialogRecipe, the provider's key `pickerDialog`).",
    files: [
      file("components/picker-dialog-styles.ts", "registry:lib"),
      file("components/picker-dialog-recipe.ts", "registry:lib"),
    ],
    deps: ["utils", "recipe", "recipes-provider"],
  }),
  item({
    name: "date-picker",
    title: "Date picker",
    description:
      "DatePicker (docked, modal, full screen, modal date input) and DateRangePicker (full screen, date input): a segmented text field whose calendar button opens the picker; Cancel / OK confirm a draft. Values are @internationalized/date values.",
    files: [file("components/DatePicker.tsx")],
    dependencies: [RAC, "@internationalized/date"],
    deps: [
      "utils",
      "recipe",
      "recipes-provider",
      "motion",
      "icons",
      "render-props",
      "field-styles",
      "date-picker-styles",
      "picker-dialog-styles",
      "button",
      "icon-button",
      "modal",
    ],
  }),
  item({
    name: "time-picker",
    title: "Time picker",
    description:
      "Modal time picker: a clock dial (12 or 24 hours, vertical or horizontal) or typed hour and minute, an AM / PM radio group, Cancel / OK, opened from a text-field-shaped trigger. The value is an @internationalized/date Time.",
    files: [file("components/TimePicker.tsx")],
    dependencies: [RAC, "@internationalized/date"],
    deps: [
      "utils",
      "recipe",
      "recipes-provider",
      "icons",
      "field-styles",
      "picker-dialog-styles",
      "button",
      "icon-button",
      "modal",
    ],
  }),
  item({
    name: "combo-box",
    title: "Combo box",
    description:
      'Autocomplete text field with a menu; selectionMode="multiple" renders the selection as input chips inline with the caret.',
    files: [file("components/ComboBox.tsx")],
    dependencies: [RAC],
    deps: ["utils", "recipe", "recipes-provider", "motion", "icons", "render-props", "field-styles", "select"],
  }),
  item({
    name: "react-hook-form-adapter",
    type: "registry:lib",
    title: "react-hook-form adapter",
    description:
      "FormTextField, FormNumberField, FormPhoneField, FormImageField, FormCheckbox, FormCheckboxGroup, FormSwitch, FormRadioGroup, FormSelect, FormChipGroup and FormComboBox: kit controls bound through Controller. Skip if not on react-hook-form.",
    files: [file("adapters/react-hook-form.tsx", "registry:lib")],
    dependencies: ["react-hook-form", RAC],
    deps: [
      "text-field",
      "number-field",
      "phone-field",
      "image-field",
      "checkbox",
      "switch",
      "radio",
      "select",
      "chip",
      "combo-box",
    ],
  }),
  item({
    name: "next-adapter",
    type: "registry:lib",
    title: "Next.js adapter",
    description:
      "Router provider for React Aria links and a next/image renderer for Card media. Skip if not on Next.js.",
    files: [file("adapters/next.tsx", "registry:lib")],
    dependencies: ["next", RAC],
    deps: ["card"],
  }),
  item({
    name: "react-router-adapter",
    type: "registry:lib",
    title: "React Router adapter",
    description:
      "Router provider for React Aria links (Button / Chip / Menu / ListItem href) on React Router; the same shape adapts to TanStack Router. Skip if not on React Router.",
    files: [file("adapters/react-router.tsx", "registry:lib")],
    dependencies: ["react-router", RAC],
  }),
];

/* ---- skills ----------------------------------------------------------- */

// Claude Code skills, landed in the project's own `.claude/skills/`: in a
// shadcn target `~/` is the project root (the CLI joins it to its cwd), never
// the person's home. They are project skills, so the agent opened in the
// project finds them and they are versioned with it. Every file of the
// skill's folder travels, so a skill can point at a file beside it. The
// files are the assembled ones, written here first: a page of skills/ holds
// marks where the lines of its parts/ go (scripts/skill-pages.mjs).
const builtSkills = writeSkills(`${KIT}/skills`, `${KIT}/${BUILT_SKILLS}`);
const skill = ({ name, folder, title, description, deps }) => ({
  name,
  type: "registry:file",
  title,
  description,
  files: builtSkills[folder].map((f) => ({
    path: `${BUILT_SKILLS}/${folder}/${f}`,
    type: "registry:file",
    target: `~/.claude/skills/${folder}/${f}`,
  })),
  registryDependencies: [...deps, LICENSE].map((d) => `${NS}/${d}`),
  ...stamp,
});

const skills = [
  skill({
    name: "spec-skill",
    folder: "ds-spec",
    title: "ds-spec skill",
    description:
      "Claude Code skill + script that reads Material 3 specs, Do/Don't guidelines, accessibility and component tokens straight from m3.material.io (no browser, cached per site version).",
    deps: [],
  }),
  skill({
    name: "identity-skill",
    folder: "ds-identity",
    title: "ds-identity skill",
    description:
      "Claude Code skill: give the project an identity of its own. Write its DESIGN.md from a brief, generate the theme with the kit's generator, write the recipes for what tokens cannot say, read the warnings and wire the entry CSS. Carries the DESIGN.md contract the kit reads.",
    deps: ["design-md"],
  }),
  skill({
    name: "update-skill",
    folder: "ds-update",
    title: "ds-update skill",
    description:
      "Claude Code skill: take a new release of the kit. The three commands, the check that names the kit files the project edited before they are overwritten, and what to put back and generate again.",
    deps: ["changed"],
  }),
  skill({
    name: "build-skill",
    folder: "ds-build",
    title: "ds-build skill",
    description:
      "Claude Code skill: build screens with the kit. Role utilities and their pairing, the type primitives, state layers, the resolved DESIGN.md as the reference for values, and what a project may change: an edit of a kit file is allowed, priced and rarely needed.",
    deps: [TOKENS],
  }),
];

// The one install: the components, the theme files, the DESIGN.md
// generator, the four skills, the update check and the release record the
// check reads. It is also what every update asks for, so it carries no
// `cssVars` and no `css`: the CLI writes those into the project's entry CSS
// each time the item is added (seen on two installs of 0.3.0: the bridge a
// second time, 19 self-referential lines in the project's `@theme`). The
// bridge is `tokens/bridge-shadcn.css`, which a project with stock shadcn
// components imports. `scripts/check-install.mjs` refuses either field here.
// It stays a `registry:style`, the type the CLI was seen to print `docs` for.
const everything = {
  ...item({
    name: "ds",
    type: "registry:style",
    title: "MD3 kit (everything)",
    description:
      "The one install: every component and primitive with the kit's barrel index, the theme files and the kit's DESIGN.md, the DESIGN.md generator, the ds-identity, ds-build and ds-spec skills for Claude Code, and the update check with the record of this release. Writes nothing into your CSS: the theme, and the shadcn bridge, are files your entry CSS imports.",
    files: [file("index.ts", "registry:lib"), file(RECORD, "registry:file")],
    deps: [
      ...components
        .filter(
          (c) =>
            ![
              "next-adapter",
              "react-router-adapter",
              "react-hook-form-adapter",
            ].includes(c.name),
        )
        .map((c) => c.name),
      TOKENS,
      designMdItem.name,
      ...skills.map((s) => s.name),
      CHANGED,
    ],
  }),
  // Printed by the CLI after the install, a first one or an update: which
  // release it took, and the one thing left to do by hand.
  docs: [
    `MD3 kit ${VERSION}, under <ui>/ds/ (the release is recorded in <ui>/ds/RELEASE.json). This install wrote nothing into your entry CSS.`,
    "",
    "A first install: import the theme from your entry CSS, with every @import above any other at-rule. The path is from that file to your ui folder: ./components/ui/ds/ from src/index.css to src/components/ui, ../app/_components/ui/ds/ from src/styles/globals.css to src/app/_components/ui.",
    "",
    '  @import "tailwindcss";',
    '  @import "./components/ui/ds/tokens/theme.css";',
    '  @import "./components/ui/ds/tokens/theme.v4.css";',
    "",
    "An update, or a theme of your own already imported (theme/theme.css, theme/theme.v4.css): keep your lines as they are.",
    "",
    "Stock shadcn components in the project read the Material roles through one more import, written after theme.css:",
    "",
    '  @import "./components/ui/ds/tokens/bridge-shadcn.css";',
    "",
    "For a look of your own, open your agent and ask for one: the ds-identity skill (.claude/skills/ds-identity) writes your DESIGN.md, generates your theme into theme/ and imports that instead.",
  ].join("\n"),
  ...stamp,
};

const base = {
  name: "base",
  type: "registry:base",
  title: "MD3 base",
  description:
    "Initialise a project on the MD3 kit: React Aria (aria-nova) stock components, lucide icons, the kit's theme files, the shadcn bridge and utils.",
  // "aria-nova" is what `shadcn init -b aria` picks by default; the style only
  // decides which stock components `shadcn add button` fetches.
  config: { style: "aria-nova", iconLibrary: "lucide" },
  registryDependencies: [`${NS}/theme`, `${NS}/utils`, `${NS}/${LICENSE}`],
  cssVars: themeItem.cssVars,
  ...stamp,
};

/* ---- blocks ------------------------------------------------------------ */

// A block is a part neither Material nor React Aria describes (a pager, a
// stepper), built from the kit's components and handed to a project to be
// edited: it is the project's from the moment it lands.
//
// - It lands outside the kit's folder, in the project's components, where
//   the CLI puts a `registry:component` of a `registry:block`.
// - It is no dependency of `ds`, and depends on no kit item but the
//   licence: adding one to an older install must not bring newer kit files
//   with it. What it needs of the kit, it imports from the kit's barrel,
//   written `@/registry/ds/ui/ds` in its source, which the CLI rewrites to
//   the project's `ui` alias.
// - It has no release record and is in none: `changed.mjs` does not name it
//   and an update does not replace it.
const BLOCK = "registry:block";
const blockItem = ({ name, title, description, path }) => ({
  name,
  type: BLOCK,
  title,
  description,
  registryDependencies: [`${NS}/${LICENSE}`],
  files: [{ path, type: "registry:component" }],
  ...stamp,
});

const blocks = [
  blockItem({
    name: "pager-block",
    title: "Pager (block)",
    description:
      "The pages of a list or a table: the range shown, previous and next, and a page-size menu. A block: copied into your components to be edited, and not updated with the kit. Needs the kit's IconButton, Button, Menu and Body.",
    path: "blocks/pager/Pager.tsx",
  }),
  blockItem({
    name: "stepper-block",
    title: "Stepper (block)",
    description:
      "Where a person is in a sequence of steps: done steps with a check, buttons to go back to them, the current step named. A block: copied into your components to be edited, and not updated with the kit. Needs the kit's Button, CheckIcon and Label.",
    path: "blocks/stepper/Stepper.tsx",
  }),
  blockItem({
    name: "radio-tile-block",
    title: "RadioTile (block)",
    description:
      "A choice of one among a few, each drawn as a tile around the kit's radio. A block: copied into your components to be edited, and not updated with the kit. Needs the kit's RadioGroup, Radio, Title and Body.",
    path: "blocks/radio-tile/RadioTile.tsx",
  }),
  blockItem({
    name: "reading-carousel-block",
    title: "ReadingCarousel (block)",
    description:
      "A row of things that are read (quotes, cards of text), a few in view, scrolled by touch, by its buttons and by the arrow keys. A block: copied into your components to be edited, and not updated with the kit. Needs the kit's IconButton, chevron icons and Body.",
    path: "blocks/reading-carousel/ReadingCarousel.tsx",
  }),
  blockItem({
    name: "site-header-block",
    title: "SiteHeader (block)",
    description:
      "The header of a public page: a brand link, a row of links that folds into a menu on a phone, and actions that stay in view. A block: copied into your components to be edited, and not updated with the kit. Needs the kit's Link, IconButton, Menu and Title.",
    path: "blocks/site-header/SiteHeader.tsx",
  }),
  blockItem({
    name: "app-shell-block",
    title: "AppShell (block)",
    description:
      "An application's frame with the navigation that fits its width: the navigation bar under 600dp, the rail from 600dp, the rail expanded from 1200dp, a skip link and a scrolling main. A block: copied into your components to be edited, and not updated with the kit. Needs the kit's BottomNavigation, NavigationRail and Link.",
    path: "blocks/app-shell/AppShell.tsx",
  }),
];

const registry = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "ds",
  homepage: "https://french-tech-homies.github.io/design-system/r",
  items: [
    base,
    themeItem,
    tokensItem,
    designMdItem,
    licenseItem,
    changedItem,
    ...presets,
    ...components,
    everything,
    ...skills,
    ...blocks,
  ],
};

/* ---- the release record ----------------------------------------------- */

/** A file's entry in a record: the digests of its text, and of the form the
    CLI lands where it has a second one. A source that opens with a comment
    has two forms in a project: the kit's own, and the one the CLI lands,
    from the first token on. Both are kept, so the check compares a
    project's text as it stands and hides no edit. */
const entry = (path, landed) => {
  const text = read(path);
  const second = landedText(text, landed);
  return second === null ? digests(text) : { ...digests(text), landed: digests(second) };
};

/** Where a file lands: under the kit's folder, or under the project's root. */
const placed = ({ path, target }) => {
  if (target.startsWith(`${UI}/`)) return ["kit", target.slice(UI.length + 1)];
  if (target.startsWith("~/")) return ["project", target.slice(2)];
  throw new Error(`${path}: a target the record cannot place, ${target}`);
};
const sorted = (object) =>
  Object.fromEntries(Object.entries(object).sort(([a], [b]) => (a < b ? -1 : 1)));

// The items the whole install does not bring, derived: every item that
// carries a file and that `ds` does not reach (the adapters, a preset). A
// project asks for each by name, so `RELEASE.json`, which `ds` alone brings,
// cannot say whether a project holds one or which release its file is from.
// Each therefore brings a record of its own, `releases/<item>.json`, landed
// beside the kit: its version and its files' digests. `changed.mjs` reads
// it to tell an item never installed from one whose file was deleted, and
// to name an item an update left at an earlier release.
const reached = new Set();
const reach = (name) => {
  if (reached.has(name)) return;
  reached.add(name);
  const found = registry.items.find((i) => i.name === name);
  for (const d of found?.registryDependencies ?? []) reach(d.slice(NS.length + 1));
};
reach(everything.name);
const optional = {};
const RECORDS = dirnameOf(itemRecord("x"));
rmSync(RECORDS, { recursive: true, force: true });
mkdirSync(RECORDS);
for (const found of registry.items) {
  if (reached.has(found.name) || !found.files?.length) continue;
  // A block is the project's once it lands: it carries no record.
  if (found.type === BLOCK) continue;
  const own = { item: found.name, version: VERSION, kit: {} };
  for (const f of found.files) {
    const [group, landed] = placed(f);
    if (group !== "kit") {
      throw new Error(`${found.name}: ${f.path} lands outside the kit's folder, where its record cannot name it`);
    }
    own.kit[landed] = entry(f.path, landed);
  }
  own.kit = sorted(own.kit);
  optional[found.name] = Object.keys(own.kit);
  const path = itemRecord(found.name);
  writeFileSync(path, JSON.stringify(own, null, 2) + "\n");
  found.files.push({ path, type: "registry:file", target: `${UI}/${path}` });
}

// The barrel names nothing the one install does not bring. `index.ts` lands
// in every project: a module it exports from that no item reached from `ds`
// carries is a file missing there, and a kit that does not type-check.
// (0.9.0 was published with `Skeleton` exported and in no item.)
{
  const brought = new Set(
    registry.items
      .filter((i) => reached.has(i.name))
      .flatMap((i) => i.files ?? [])
      .map((f) => f.path),
  );
  const missing = [];
  for (const [, spec] of readFileSync("index.ts", "utf8").matchAll(
    /from\s+"(\.\/[^"]+)"/g,
  )) {
    const path = spec.slice(2);
    const found = [`${path}.tsx`, `${path}.ts`, `${path}/index.ts`].some((c) =>
      brought.has(c),
    );
    if (!found) missing.push(spec);
  }
  if (missing.length) {
    throw new Error(
      `index.ts exports from ${missing.join(", ")}, which \`shadcn add @ds/ds\` does not bring: add an item for it`,
    );
  }
}

// What `changed.mjs` reads in a project: this version, the digests of
// every file every item carries (of both its forms where it has two), keyed
// by where it lands (under the kit's folder, or under the project's root),
// and the optional items with their files. Built here, where every file and
// its target is known, with the function the check itself uses. It records
// neither itself nor the items' own records.
const record = { version: VERSION, kit: {}, project: {}, optional: sorted(optional) };
for (const f of registry.items
  .filter((i) => i.type !== BLOCK)
  .flatMap((i) => i.files ?? [])) {
  if (f.path === RECORD || f.path.startsWith(`${RECORDS}/`)) continue;
  const [group, landed] = placed(f);
  record[group][landed] = entry(f.path, landed);
}
for (const group of ["kit", "project"]) record[group] = sorted(record[group]);
writeFileSync(RECORD, JSON.stringify(record, null, 2) + "\n");

writeFileSync("registry.json", JSON.stringify(registry, null, 2) + "\n");
console.log(
  `registry.json: ${registry.items.length} items @ v${VERSION} — ${Object.keys(bridge).length} bridge variables, ${tokensItem.files.length} theme files, ${skills.length} skills`,
);
