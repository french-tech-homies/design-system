# CLAUDE.md

Guidance for an agent working in this repository.

## What this repository is

The MD3 kit: Material Design 3 components on React Aria Components and
Tailwind CSS 4, with a `DESIGN.md` at its centre. MIT, copyright
french-tech-homies.
What the kit is is said once: `docs/what-this-kit-is.md`. Which components
are its own is listed once: `README.md`, "The kit's own".

- **This repository is the kit's source.** The kit is changed here, and
  nowhere else.
- **The registry is the only distribution.** There is no npm package:
  `package.json` is `private` and exists to run the catalog, the tests and the
  registry build. A project installs with `npx shadcn add @ds/ds` and the
  files land under its `<ui>/ds/`, with the DESIGN.md generator and three
  skills in its `.claude/skills/`.
- **Served from GitHub Pages**: the Storybook catalog at the site root and the
  registry at `/r/{name}.json`, published by `.github/workflows/pages.yml`
  after `.github/workflows/checks.yml` passed on the same commit.
- **Only a release publishes**, to every project that installs the kit: a
  push to `main` that moves the version in every place a release writes it.
  Any other merge is checked whole and publishes nothing. The rule is said
  once: `CONTRIBUTING.md`, "Publishing this repository".
- **A release is a pull request the repository keeps open**, "Release
  x.y.z", rebuilt from `main` by `.github/workflows/release-pr.yml` from the
  labels of the pull requests merged since the last `v*` tag; its merge
  publishes, and is then tagged. How: `CONTRIBUTING.md`, "Releasing
  (maintainers)".

## Layout

- `components/`, `primitives/`, `adapters/`, `icons.tsx`, `utils.ts`,
  `render-props.ts`, `motion.ts`, `glide.tsx`, `glide-features.ts`, `recipe.ts`,
  `recipes-provider.tsx`, `index.ts`: the kit, as a project receives it. Imports
  between kit files are relative, and only the two `glide` files import Motion.
- `tokens/`: the theme (`theme.css`, `theme.v4.css`), the DESIGN.md
  derivation and generator (`design-md.mjs`, `generate-theme.mjs`), the
  shadcn bridge, the Editorial preset, the resolved snapshot.
- `DESIGN.md`: the kit's neutral default, the one hand-edited source of the
  theme.
- `blocks/`: parts neither Material nor React Aria describes (a pager),
  built from the kit and copied into a project's own components to be
  edited: `blocks/<name>/`, a `registry:block` each, outside the one install
  and never updated. They import the kit as `@/registry/ds/ui/ds`.
- `stories/`: the catalog, titled `MD3/<Category>/<Component>`, and
  `stories/interactions/`, the behaviour tests, of what the kit adds and not
  of React Aria. Every story is a test, run once, under Material. The
  Editorial preset is an example and is not tested.
- `screenshots/`: the committed baseline of each catalog and identity story,
  `material/<story-id>.dark.png`, one a story, in dark, compared by the story
  tests inside the Playwright image or on a machine that matches it
  (`.storybook/screenshot.setup.ts`). A
  behaviour test and `MD3/Your theme` have none (`scripts/pictured.mjs`).
- `skills/`: what a project's agent reads (`ds-identity`, `ds-build`,
  `ds-spec`, `ds-update`). A line on one component is in
  `skills/<skill>/parts/<component>.md`, named as its registry item, and the
  skill's page marks where it goes (`scripts/skill-pages.mjs` says how).
- `scripts/`: the registry build, the assembler of the skills' pages
  (`skill-pages.mjs`) and the rule checks, the test that two component
  branches merge (`merge.check.mjs`) among them, the publish
  decision (`decide-publish.mjs`) and the release from labels
  (`release.mjs`), the doc-comment check
  (`check-docs.mjs`), the check of the ranges the docs write
  (`check-doc-ranges.mjs`), the check of the CHANGELOG's commands
  (`changelog.check.mjs`), and a worktree's own Storybook
  (`storybook-serve.mjs`).
- `changed.mjs`: what a project runs before an update, to list the kit files
  it changed since it installed them.
- `spec-version.json`: the m3.material.io version each component was last
  audited against, read by `npm run md3 -- check`.
- What `npm run registry:build` writes is never committed, and git ignores
  it: `registry.json`, the index; `RELEASE.json`, the release record;
  `releases/<item>.json`, the record each item outside the one install
  carries (the adapters, the preset); `built/skills/`, the skills as a
  project receives them, their parts put into their pages; and `r/`, the
  built items. A fresh checkout has none of them: build before you run a
  check that reads them.
- `.claude/settings.json`: the commands an agent may run here without being
  asked.
- `.mcp.json`: the browser a session works the catalog with: Playwright's
  MCP server, `playwright`, run from `node_modules` (`@playwright/mcp`,
  pinned), headless Chromium. Its `${TMPDIR:-/tmp}` is expanded by Claude
  Code. At 0.0.74 it carries a Playwright of its own, and so uses a Chromium
  of its own (revision 1223), apart from the one the story tests use: it is
  installed once, by its own command (see "Commands").
- `.claude/skills/`: the skills this repository's own agents load.
  `ds-spec` is a link to `skills/ds-spec`, never a copy. `react-aria` is
  Adobe's, with its record in `skills-lock.json`.
- `README.md`: the front page, and the list of the kit's own components that
  `scripts/check-components.mjs` reads between its markers. `docs/`: one page
  a topic, linked from the README's "Learn more", and `docs/theming/`, one
  page a component: its recipe's key, parts, axes and defaults.
  `CONTRIBUTING.md`: releasing and publishing, for maintainers.
- `NOTICE` and `LICENSES/`: the credit for what is here and is not the
  kit's, and each such licence in full (`LICENSES/Apache-2.0.txt`).

## Read first

`conventions.md` is the contract every component follows: tokens, anatomy,
interaction states, accessibility and the quality bar a new component has to
clear. `README.md` is what a consumer reads first, and `docs/` the rest:
install, update, retheming. `CONTRIBUTING.md` is releasing and publishing.
`CHANGELOG.md` records every release, its section generated from the pull
requests it holds, with the notes for a project that must act.

## Commands

```bash
npm ci                          # install, from the lockfile
npm run storybook               # a person's own catalog, on :6006
npm run storybook:serve         # this worktree's catalog, on a port of its own: prints its address
npm run storybook:stop          # stops the one this worktree served
npm run lint && npm run typecheck
npm run theme:generate          # DESIGN.md → tokens/theme.css, theme.v4.css, DESIGN.resolved.md
npm run design:lint             # the format's linter on both DESIGN.md files
npm run theme:check             # the derivation's rule checks
npm run theme:resolve           # refresh tokens/resolved.json
npm run registry:build          # registry.json, RELEASE.json, releases/, built/skills/, then the items into r/
npm run registry:check-version  # every item carries package.json's version
npm run registry:check-install  # the one install is whole; two component branches merge
npm run storybook:check         # serve and stop keep to their worktree; the browser server answers
npm run docs:check              # every exported component carries its doc comment; the docs' ranges are the kit's; the CHANGELOG's commands do what they say (needs rg)
npm run registry:publishes -- --event push --base <sha> --ref refs/heads/main  # would this push publish? Publishes nothing
npm run build-storybook
npx playwright install chromium # once: the story tests' browser
node node_modules/@playwright/mcp/node_modules/playwright-core/cli.js install chromium  # once: the browser server's own
npm run test-storybook          # every story, rendered, played and axe-checked, once, under Material
npm run screenshots             # the same, each pictured story's screenshot compared: on this machine where it matches the CI's Playwright image, else in it (Docker)
npm run screenshots:update -- <story file>   # re-baseline what changed on purpose, in the same place
npm run md3 -- page <component> guidelines   # the live Material 3 spec
npx playwright screenshot <url> <file>       # the fallback picture of one story (see "Seeing a story")
```

`build-storybook` and `test-storybook` each take several GB of memory. Run
them one at a time, in the foreground, and stop any server you started.

## Checks

The cheap checks take about half a minute together and no server. Run them
before a change is handed on, each typed as it is here, in this order:

```bash
npm run theme:generate
git diff --exit-code -- tokens/theme.css tokens/theme.v4.css tokens/DESIGN.resolved.md
npm run design:lint
npm run theme:check
npm run theme:resolve
git diff --exit-code -- tokens/resolved.json
npm run registry:build
npm run registry:check-version
npm run registry:check-install
npm run storybook:check
npm run docs:check
npm run lint
npm run typecheck
```

The two `git diff --exit-code` lines are the stale checks: a generator that
leaves a difference means its output was not committed. The registry has none:
its build is not committed, and the checks after it read what it just wrote.

`npm run build-storybook` and `npm run test-storybook` are the heavy checks.
`.github/workflows/checks.yml` runs both, after the cheap ones, on every pull
request, inside the Playwright image, with each pictured story's screenshot
compared to `screenshots/`. `npm run screenshots` is the same comparison locally, and
as heavy: on this machine where its system, browser and fonts are the image's,
else in the image through Docker. Run one locally only where a change needs it to be trusted: one at a
time, in the foreground, never beside a running Storybook: run
`npm run storybook:stop` first.

## Seeing a story

A change to a component or a story is checked in this worktree's own
Storybook, worked in a browser as a person would:

```bash
npm run storybook:serve      # prints this worktree's address, such as http://localhost:41234/
# <address>index.json holds the story ids
# work each story the change touches with the `playwright` browser's tools
npm run storybook:stop       # says the port is free
```

- **Serve.** `npm run storybook:serve` starts `storybook dev` on a port the
  system gives as free, detached, so any step, or a person, serves and goes
  on. Run again, it prints the same address and starts nothing. Two
  worktrees serve at once, each on its own port.
- **Open each story the change touches**, with the `playwright` browser
  (`.mcp.json`): the story's page in the Storybook UI,
  `<address>?path=/story/<story-id>`, or the story alone,
  `<address>iframe.html?id=<story-id>&viewMode=story`. `<story-id>` is the
  story's id in `<address>index.json`, such as
  `md3-actions-button--filled`.
- **Light and dark.** Dark is `&globals=theme:dark`. The Editorial preset,
  `&globals=preset:editorial`, is an example: a change is not checked under it. A browser's own dark scheme does not
  switch the kit's theme.
- **Work it as a person would**: click, type, Tab and the arrow keys, hover,
  open and close what opens. Hold what it does against what Material's page
  asks (`npm run md3 -- page <component> …`).
- **Wait for the story** before judging it (`browser_wait_for` its text):
  the first load of a story compiles, and shows a spinner meanwhile.
- **A picture is for your own eyes.** `browser_take_screenshot` is given no
  filename: without one it lands in the server's output directory, outside
  the tree; with one it is written into the worktree. A picture is never
  written into the tree.
- **A change that repaints a story on purpose re-baselines it**:
  `npm run screenshots:update -- <story file>` (or `-t`), the
  pictures committed with the change, and the closeout names them. Look at
  the new pictures before committing: a baseline holds whatever it is given.
  It needs no Docker on a machine that matches the CI's image. On one that
  does not, it says what differs and uses Docker; with neither, it writes
  nothing, and the CI's `screenshots-1` and `screenshots-2` artifacts hold
  each changed picture (`docs/catalog-and-tests.md`, "Screenshots").
- **Stop.** `npm run storybook:stop` stops the process group its own record
  names, waits until the port is free and says so. Never stop a Storybook
  any other way: not by a name or a port pattern (`pkill`, `killall`, a
  `kill` of whatever listens on a port), since another worktree's may be the
  one that answers. Stop before a heavy command runs and before you finish,
  and say that the port is free.
- **The record** is `.storybook-serve.json`, and the server's output
  `.storybook-serve.log`, both at the root and ignored by git. A record whose
  process is gone, or whose pid another process now holds, is cleared
  without a signal.
- **Where no browser tool is at hand**, a still picture is the fallback:
  `npx playwright screenshot --viewport-size=640,360
  "--wait-for-selector=#storybook-root>*"
  "<address>iframe.html?id=<story-id>&viewMode=story" <file>.png`, the file
  outside the tree. It shows a hover, a focus or an open overlay only where a
  story renders it.

## Rules

- **A change lands as a branch and a pull request**, never as a push to
  `main`: every project that installs the kit receives what `main` holds at
  the next release, and a push that moves the version publishes at once.
- **No change touches the version, nor writes a section of
  `CHANGELOG.md`.** A release is the pull request "Release x.y.z" that
  `.github/workflows/release-pr.yml` keeps open, its one commit written by
  `scripts/release.mjs`: `npm version <bump> --no-git-tag-version` and the
  CHANGELOG's section. Its merge is the owner's.
- **Generated files are never edited by hand**: `tokens/theme.css`,
  `tokens/theme.v4.css`, `tokens/DESIGN.resolved.md` and
  `tokens/resolved.json`. Edit the source (`DESIGN.md`, `tokens/`), run the
  command, commit both. CI refuses a stale one. What the registry build
  writes is not edited either, nor committed: edit its source (the kit's
  files, `skills/`, `scripts/build-registry.mjs`). One exception:
  `tokens/theme.v4.css` is also the template the generator reads, and the generator sets the value of a
  declaration that exists and adds none. So a new declaration (a token, a
  mapping) is added to it by hand, at the value `DESIGN.md` gives; a value is
  never changed by hand, and `npm run theme:generate` must then leave the
  file as it is. The one thing the generator adds is the marked block at the
  end of a project's `theme.v4.css` that maps its static colours
  (`<name>-key`), and the kit's own file has none.
- **What is said of one component goes in the component's own file**, so two
  branches that change two components never meet: its skill lines in
  `skills/<skill>/parts/<component>.md`, its theming entry in
  `docs/theming/<component>.md`. What names several components is a rule, and
  stays on the page. `docs/handoff-identity-seams.md` is frozen: nothing is
  added to it.
- **A skill's text is the kit's, read in any project.** It names kit files as
  `<kit>/…`, only files the install brings, and nothing of this repository.
  `npm run registry:check-install` holds all three.
- **Design tokens are role utilities** (`bg-primary`, `text-on-surface`,
  `text-title-medium`), never a hex value or a palette class. The CSS
  variables are Material's (`--md-sys-*`) and are not renamed.
- **Component work** starts from the spec and the primitives' docs: the
  `ds-spec` skill (`npm run md3 -- page <component> guidelines`, and the
  `overview`, `specs` and `accessibility` pages) and the React Aria
  Components documentation, read through the `react-aria` skill. Review a
  component against the four m3.material.io pages before calling it done.
- **Adobe's skill is never edited.** `.claude/skills/react-aria/` and
  `skills-lock.json` are what `npx skills add https://react-aria.adobe.com`
  wrote; they are refreshed only by `npx skills update`, in a change that
  holds nothing else. What is here and is not the kit's is credited in
  `NOTICE`, with its licence in `LICENSES/`.
- **Requirements**: React 19, Tailwind CSS 4.1 or later, React Aria
  Components. Do not widen or narrow a dependency range without saying why in
  the pull request's note for a project.
- **Every pull request carries one release label**: `feature` (minor),
  `fix` (patch), `docs` (patch), `breaking` (minor while 0.x, major from
  1.0) or `internal` (no release: CI, stories, screenshots, scripts only).
  The "Release label" check refuses one without, and sets it where the files
  decide (only `README.md` or `docs/**`: `docs`; only `.github/**`,
  `stories/**`, `screenshots/**`, `scripts/**`: `internal`). Its title is
  its line in the release notes: say what a project receives.
- **A note for a project only when it must act**: the pull request
  template's section "For a project that installs the kit", filled when the
  change asks something of a project (what to look for, run or edit), left
  empty otherwise. It is copied, as written, into the release's section of
  `CHANGELOG.md`. Nothing is written under `[Unreleased]` any more (a
  release keeps the heading, empty, and carries whatever is under it into
  its section); a command a note gives is tested in
  `scripts/changelog.check.mjs`.
- Commit messages say what changed and why, in plain words.
