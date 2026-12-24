# Installing the kit

The kit is not an npm package. shadcn's CLI copies its files into your
project, under your `ui` folder as `ds/`, and they are yours from then on.

- **You need:** React 19, Tailwind CSS 4.1 or later, and an `@/*` path alias.
- **You get:** every component, the default theme, the theme generator and
  four skills for your coding agent.
- **Already installed?** See [Update](../README.md#update).

## Install from the registry

### 1. Check Tailwind and the alias

`create-next-app` ships both. `create-vite` ships neither, and `init` refuses
without them ("No Tailwind CSS configuration found", "Could not find valid
path aliases"). On Vite, first:

```bash
npm install tailwindcss @tailwindcss/vite
```

- Add `@import "tailwindcss";` to `src/index.css`.
- Add the `@tailwindcss/vite` plugin and an `"@"` → `./src` alias to
  `vite.config.ts`.
- Add `paths` to `tsconfig.json` and `tsconfig.app.json`, **without**
  `baseUrl`: TypeScript 6 refuses `baseUrl` (TS5101).

### 2. Declare the registry

In `package.json` (the only place `init` reads it from):

```jsonc
{ "registries": { "@ds": "https://french-tech-homies.github.io/design-system/r/{name}.json" } }
```

The registry serves the latest release only. To read which one:

```bash
curl -s https://french-tech-homies.github.io/design-system/r/ds.json | jq -r .meta.version
```

### 3. Initialise and install

```bash
npx shadcn@latest init @ds/base     # aria-nova style, lucide icons, theme files and utils
npx shadcn add @ds/ds               # everything, under <ui>/ds/ and .claude/skills/
```

After `init`, `add` asks whether to install a new style: answer yes.

To take less: `npx shadcn add @ds/button` brings one component with what it
needs, and `npx shadcn add @ds/theme` only the theme files.

### 4. Import the theme

The install writes nothing into your entry CSS, and the project does not
build until these lines are there ("Cannot apply unknown utility class
`border-border`"). Under `@import "tailwindcss";`:

```css
@import "tailwindcss";
@import "./components/ui/ds/tokens/theme.css";
@import "./components/ui/ds/tokens/bridge-shadcn.css"; /* only beside stock shadcn components */
@import "./components/ui/ds/tokens/theme.v4.css";
```

- The path goes from your entry CSS to your `ui` folder. From
  `src/styles/globals.css` to `src/app/_components/ui`, it is
  `../app/_components/ui/ds/tokens/theme.css`.
- Keep every `@import` above `@source` and `@custom-variant`. Vite silently
  drops an `@import` that comes after another at-rule.
- The bridge line makes stock shadcn components follow the kit's colours.
  Leave it out if you have none.

### 5. Add a router adapter, if your buttons are links

Without one, `Button href`, `Chip href` and menu items with `href` do full
page loads.

```bash
npx shadcn add @ds/next-adapter           # Next.js
npx shadcn add @ds/react-router-adapter   # React Router
```

On another router, write the same few lines against React Aria's
`RouterProvider`: the adapter file shows how.

### 6. Give it your own look

Ask your coding agent ("make it look like cyberpunk"): the `ds-identity` skill
does the steps below. By hand:

```bash
cp src/components/ui/ds/DESIGN.md DESIGN.md      # then edit it: its seed, a font
npx tsx src/components/ui/ds/tokens/generate-theme.mjs DESIGN.md --out theme
```

Then point the two theme imports at `theme/` instead. The install never
writes your `DESIGN.md` or your `theme/` folder, so no update puts the
kit's default back over them.

## What the install brings

| What | Where |
| --- | --- |
| Every component and primitive, and the barrel `index.ts` | `<ui>/ds/` |
| The default theme: `theme.css`, `theme.v4.css`, `bridge-shadcn.css`, and the `DESIGN.md` they come from | `<ui>/ds/tokens/`, `<ui>/ds/DESIGN.md` |
| The theme generator | `<ui>/ds/tokens/` |
| Four skills: `ds-identity` (the look), `ds-build` (building with the kit), `ds-spec` (Material 3's spec), `ds-update` (taking a release) | `.claude/skills/` |
| The update check and the release record it reads | `<ui>/ds/changed.mjs`, `<ui>/ds/RELEASE.json` |
| The MIT notice | `<ui>/ds/LICENSE` |

- **Dependencies it adds:** `react-aria-components`, `tailwind-variants`,
  `clsx`, `tailwind-merge`, `motion` (for `Chip`, `GridList`, `Table` and `Tree`),
  `react-phone-number-input` (for `PhoneField`),
  and four dev dependencies for the generator.
- **Not included, asked for by name:** `@ds/next-adapter`,
  `@ds/react-router-adapter`, `@ds/react-hook-form-adapter` and
  `@ds/preset-editorial`.
- **No icon library:** any component taking `{ size, className }` drops in.
- **Editing React Aria code?** Adobe publishes its documentation as a skill:
  `npx skills add https://react-aria.adobe.com`.

## What an install and an update ask of your project

Seven things the install does not do for you.

**1. In a monorepo, tell the root where the skills are.** Everything lands
beside `components.json` (`apps/web/.claude/skills/` when the app is
`apps/web`). A session started at the repository's root does not see them, so
say it in the root's `CLAUDE.md` or `AGENTS.md`, with your own paths:

```md
This project has a design system: Material 3 components copied into `apps/web/src/components/ui/ds/`. Before writing or reviewing any UI, load the `ds-build` skill (`apps/web/.claude/skills/ds-build/SKILL.md`); to change a colour, the type or anything in `DESIGN.md`, `ds-identity`; for what Material 3 says of a component, `ds-spec`.
```

**2. Keep Tailwind from scanning the copy's non-component files.** They hold
no classes and can produce junk utilities. Below every `@import`, with the
path from your entry CSS to the copy:

```css
@source not "../app/_components/ui/ds/tokens";
@source not "../app/_components/ui/ds/releases";
@source not "../app/_components/ui/ds/DESIGN.md";
@source not "../app/_components/ui/ds/RELEASE.json";
@source not "../app/_components/ui/ds/changed.mjs";
@source not "../app/_components/ui/ds/LICENSE";
```

Do not exclude `motion.ts`, `glide.tsx` or `utils.ts`: they hold classes the
components use.

**3. Keep the copy and the skills out of your linter and formatter.** An
update compares each file with the release it came from, which only works if
the files were left as shipped. In an ESLint flat config:

```js
{ ignores: ["src/components/ui/ds/**", ".claude/skills/**"] },
```

and in `.prettierignore` (the same lines serve oxfmt and Biome):

```
src/components/ui/ds/
.claude/skills/
```

**4. An update names every item you hold.** Adapters and the Editorial
preset are items of their own. The check's last line is the command to run:

```bash
node src/components/ui/ds/changed.mjs
npx shadcn add @ds/ds @ds/next-adapter @ds/react-hook-form-adapter --overwrite -y
```

**5. Read which release you hold and which is published**, then
`CHANGELOG.md` between the two:

```bash
jq -r .version src/components/ui/ds/RELEASE.json
curl -s https://french-tech-homies.github.io/design-system/r/ds.json | jq -r .meta.version
```

**6. Read `git diff package.json` after an install or an update.** The CLI
installs dependencies with your package manager, which can rewrite a range
you already had (seen: `tsx` from `^4.19.1` to `^4.23.15`), and writes the
kit's two exact pins with a caret. Put your ranges back, write
`@google/design.md` as `0.5.0` and `@material/material-color-utilities` as
`0.4.0`, and install again from your lockfile.

**7. The install runs your project's install scripts.** A `postinstall` or
`prepare` that needs an environment variable or a database fails the step
(exit 1, no file written): set what it needs and run the install again.

Re-running `add` never replaces a file that differs unless you pass
`--overwrite`; it cannot tell your edit from the kit's change. See
[Versioning and updates](updating.md).

## Install by copying the folder

For a project that does not use shadcn's CLI.

**1. Build it, then copy the kit's folder.** In your checkout of the kit, run

```bash
npm ci && npm run registry:build
```

which writes what git does not hold: `RELEASE.json`, the release your copy is
from, and the skills as your agent reads them, in `built/skills/` (copy those
into your `.claude/skills/`, not `skills/`, whose pages are not put together
yet). Then copy the folder, without its `node_modules/`, its `.git` and its
`.gitignore`, anywhere in your source tree, as `ds/` (`src/ds`, `app/ui/ds`).
Its imports are relative, so any path works. The kit's `.gitignore` would keep
`RELEASE.json` out of your repository, and the update check reads it.

**2. Install the dependencies**, at the ranges the kit is tested on:

```bash
npm install "react-aria-components@^1.20.0" "tailwind-variants@^4.0.2" "tailwind-merge@^3.6.0" "clsx@^2.1.1" "motion@^15.0.3"
```

`PhoneField` also needs `react-phone-number-input@^3.4.9`; delete the
component if you have no phone input.

Tested against: `react-aria-components` ^1.20.0, `tailwind-variants` ^4.0.2,
`tailwind-merge` ^3.6.0, `motion` ^15.0.3, `tailwindcss` ^4.1.4,
`react` ^19.2.0. No Tailwind plugin is needed, and Tailwind 3 is not
supported.

**3. Wire up Tailwind**, in your entry CSS, every `@import` first:

```css
@import "tailwindcss";
@import "./ds/tokens/theme.css";         /* the colour variables, light and dark */
@import "./ds/tokens/bridge-shadcn.css"; /* only beside stock shadcn components */
@import "./ds/tokens/theme.v4.css";      /* maps them to utilities */

/* leave this out when your DESIGN.md follows the system setting */
@custom-variant dark (&:where(.dark, .dark *));
```

**4. Toggle dark mode** with a `.dark` class on `<html>`, by any means
(`next-themes`, a `classList.toggle`, a server-rendered class).

**5. Beside stock shadcn components**, the bridge supplies the variables
(`--background`, `--card`, `--border`, `--ring`…). Keep a small
`@theme inline` of your own for shadcn's utilities (`--color-card:
var(--card)`). One collision is deliberate: `bg-primary` and `bg-secondary`
are the kit's roles, so shadcn's `variant="secondary"` draws as a filled
secondary until you restyle it.
