# The catalog and the tests

## Catalog

Hosted at **`https://french-tech-homies.github.io/design-system/`**, published
at each release by `.github/workflows/pages.yml`. That is the kit's
documentation: every component with its variants, plus the Foundations pages
(colour, typography, shape & elevation, motion, interaction states) rendered
straight from `tokens/resolved.json`.

`npm run storybook` opens the component catalog, organised the way
m3.material.io is — `MD3/Foundations` (color, typography, shape & elevation,
motion, interaction states — rendered from `tokens/resolved.json`), then
`Actions`, `Communication`, `Containment`, `Navigation`, `Selection`. Every
component story shows at least three variants; stories live in
`stories/`. CI (`.github/workflows/checks.yml`) builds the
catalog and fails if `resolved.json` is stale. `conventions.md` is the
contract new components follow.

### Your project's theme in the catalog

A project that took the kit from the registry has the components and the
generator, and no Storybook. The catalog is where it sees every story under
its own theme: open the page **`MD3/Your theme`**
(`https://french-tech-homies.github.io/design-system/?path=/story/md3-your-theme--page`,
or `npm run storybook` in this repository) and hand it what the project
generated, by the file picker or by dropping the files on the page:

- **`theme/theme.css` and `theme/theme.v4.css` together**, the two files the
  project's entry CSS imports, or
- **the project's `DESIGN.md` alone**: the catalog runs `tokens/design-md.mjs`
  in the browser, the module the project's own command runs, and lists its
  warnings on the page.

Every story then draws under that theme, in light and in dark, across stories
and reloads. The toolbar's **Preset** reads "Your theme (handed)" while it
does, so a picture of the catalog is not taken for the kit's default. Preset →
Material puts the default back and keeps the theme; "Forget this theme" on the
page drops it.

**Nothing is uploaded.** The files are read in the browser and kept in that
browser's `localStorage`, nowhere else. A handed file is never inserted into
the page: it is parsed in a stylesheet that styles nothing, and only custom
properties under the theme's own names (`--md-sys-color-*`, the type, corner,
elevation, state and motion scales, `--md3-duration-*`, the `--font-*` hooks)
are set, one by one. A value that names an address (`url(…)`, an `@import`) is
left out and listed on the page, so no file can make the catalog fetch
anything or restyle anything but the theme.

What a handed theme does not move, said on the page too:

- **Fonts.** The catalog loads Inter and fetches no face by a name read from
  a file. A family the theme names draws if the machine has it installed,
  otherwise the stack behind it does.
- **The dark switch.** A handed theme obeys the toolbar's Theme switch,
  whether its DESIGN.md chose `class` or `system`.
- **Hand edits to `theme.v4.css` outside its `--md-sys-*` and
  `--md3-duration-*` values** (a Tailwind namespace mapping, an `@utility`
  block): the catalog's utilities were compiled when it was built.
- **`MD3/Foundations`**, which documents the shipped theme from
  `tokens/resolved.json`, and the **Editorial preset**, which is off while a
  handed theme draws.

A DESIGN.md in the format's own words is drawn too: one with no `scheme` and
no `colors.seed`, which are the kit's keys and not the format's, and with the
format's short sizes (`title-md`, `rounded.sm`). The scheme is read from the
file's ground (`colors.background`, else `colors.surface`) and the seed from
`colors.primary`; the page lists each as assumed, with the token it was read
from, beside what it ignored. A file with neither a ground nor a primary is
still refused, in words that say what to write.

`theme.css` or `theme.v4.css` alone is refused, in words that say to hand
both: half a theme under the name "Your theme" would mislead. The machinery
is `.storybook/handed-theme/`; its tests are the hidden stories of
`stories/YourTheme.stories.tsx`.

## Tests — every story is one

```bash
npm run test-storybook                        # the whole catalog, once
npm run test-storybook:watch                  # while working
```

Vitest renders every story in a real Chromium (Playwright), runs its `play`
function where it has one, and runs **axe** over the result, once, under the
shipped Material tokens. What is tested is what the kit adds itself:
Material's defaults on React Aria's states, and a project's look over those
defaults (the `Project identity` stories). CI runs the same command; a regression
fails the build.

It runs one story file at a time, in one tab, since each tab costs memory.
`MD3_STORY_TABS=2 npm run test-storybook` runs two side by side; the CI does,
with the files cut into two shards, each on a machine of its own. What each
count costs is measured in `vitest.config.ts`.

Three things are not tested:

- **React Aria.** Its keyboard, focus, selection and ARIA are trusted as they
  are. A component wired wrongly to it could then ship with a dead keyboard:
  that risk is accepted.
- **The Editorial preset** (`tokens/preset-editorial.css`). It is an example of
  another identity, to look at from the toolbar's **Preset**.
- **A project's own colours.** The kit proves that its own default is
  accessible. A project answers for the contrast of the colours it writes, and
  the generator warns it of each pair under 4.5:1.

Behaviour tests live in `stories/interactions/` (`MD3/Interactions/*`),
apart from the visual catalog. There is one only where the kit adds behaviour
to React Aria's (a key it handles, a state it holds, a default it changes, a
name or a text it gives, a focus or a state it draws), and it asserts the
**keyboard** path. The bar a new component has to clear is in
`conventions.md`, "The quality bar".

One axe rule is switched off, on two stories, with the reason next to it: MD3's
disabled content is `on-surface` at 38 % and never reaches 4.5:1 (WCAG 1.4.3
exempts inactive components) — `InteractionStates/Disabled` and
`ImageField/Disabled`. Nothing is disabled globally.

Running the tests the first time downloads a Chromium build:
`npx playwright install chromium`.

### Focus — every control shows the keyboard

After a story's pictures are taken, its page is walked as a keyboard user
walks it: Tab to each stop, and one arrow key inside a toolbar, a list, a
grid or a menu. Each control reached is read while it holds the focus (its
outline, fills, borders, state layer, underline, and those of what wraps it)
and again once a key has moved the focus on. The two readings must differ, or
the story fails naming the control. axe cannot see this and a picture is
taken with nothing focused: a `Menu` whose rows showed nothing under the
arrow keys passed both.

- **What a story does not show at rest** (a menu's rows, a select's options)
  is asked the same question by a `play` function, with `expectVisibleFocus`
  from `stories/interactions/visible-focus.ts`: the tests of
  `MD3/Interactions/Focus` open each by the keyboard and move onto a row.
- **A field that takes typed text** is not read: its indicator is the text
  cursor.
- **A story whose controls are not to be walked** carries the tag
  `no-focus-check` and its reason in `parameters.focus.reason`.

The walk is `.storybook/focus.setup.ts`. It adds about two thirds to the
suite's time.

### Motion — nothing outlasts the rule

What each story would animate is read once it has played, twice: as it is, and under `prefers-reduced-motion: reduce`. Read are the
computed transition and animation of every element, of its `::before` and
`::after`, and of what an overlay does as it leaves. A story fails, naming the
element, on a change that lasts past 350 ms with its delay, that repeats or
that overshoots outside the parts below, and on anything that would still move
under reduced motion. The rule is `DESIGN.md`, "Motion". Each read first
proves that it can see, on a 400 ms transition of its own: a style sheet that
stopped every transition would otherwise pass every story.

- **Four parts may repeat**, and are named by `data-slot` in the reader:
  `loading-indicator`, `progress-indicator` with no value, `skeleton` and
  `button-spinner`. Under reduced motion they are held to the rule as well.
- **A few parts may bounce**, by `data-slot` and by property, in the reader's
  `MAY_BOUNCE`: a button's corners, not its colour nor its press dip. The
  exception is the element's own, not its children's or its `::before`'s, and
  is for whatever curve the theme gives. `transition: all` and a keyframe
  animation that overshoot are refused there too, and the 350 ms limit holds.
- **A story that moves longer on purpose** carries the tag `no-motion-check`
  and its reason in `parameters.motion.reason`: the demonstrations of the
  duration tokens.
- **What is not read**: a part no story leaves on the page, and a transition
  written under a hover alone.
- **What a dialog's, a pop-up's, the tabs', the calendar's, a press's, a
  leaving snackbar's, a leaving badge's, a FAB menu's and the navigation
  indicator's frames are** is asked by the tests of `MD3/Interactions/Motion`,
  which hold the first and the last, and the furthest of what bounces. A press
  at the edge of each kind of control is read there half-way
  too. A rail's as it expands, collapses and turns back are asked by
  `MD3/Interactions/Rail motion`, which holds each part to the width's progress.
- **What Motion moves is not read there.** It writes one inline style after
  another (`glide.tsx`), so nothing computed says how long it lasts. A
  component that uses it has its own tests with
  `stories/interactions/motion-moves.ts`: `movesOf(parts, act)` plays the act
  on a clock the test holds and gives each part's path, peak, end and time, and
  `movesMisses` lists what breaks the rule, an act that moved nothing included.
  `MD3/Interactions/Chip motion` is the example, and proves that the reader
  refuses; `MD3/Interactions/Row motion` asks it of lists, tables and trees.
- **What a swipe does** to a bottom sheet and a navigation drawer is asked by
  `MD3/Interactions/Swipe`. Its pointer events are synthetic and carry
  written times, so a speed is exact. They cannot show the browser giving up
  a scroll to the swipe: work that by hand, with real touch.

The check is `.storybook/motion.setup.ts`, and its reader
`stories/interactions/motion-reading.ts`.

### Screenshots — every catalog story has a baseline

```bash
npm run screenshots                                          # compare, as CI does
npm run screenshots:update -- stories/actions/Button.stories.tsx  # re-baseline what changed on purpose
```

After a catalog or identity story has played and passed axe, its page is
compared to `screenshots/material/<story-id>.dark.png`: one committed picture
a story, in dark. A repaint that shows only in light is not seen by it. The
behaviour tests (`MD3/Interactions/*`) and `MD3/Your theme` have no picture,
and `scripts/pictured.mjs` is where that is said. A baseline cannot tell right
from wrong, only changed from unchanged: a part repainted by accident fails
its pull request with that story's diff, and whether a change is right stays
a person's look in the catalog.

The pictures are made and compared on one ground, the Playwright image for the
version `package.json` pins (`mcr.microsoft.com/playwright:v<version>-noble`):
CI runs in it. `npm run screenshots` runs the story tests, with whatever Vitest
arguments follow `--`, in the first of these that can:

1. **On this machine, with no Docker**, where it matches the image: the system,
   the pinned Playwright and its Chromium, every font file and the font
   configuration, as `scripts/screenshots-image.json` records them.
2. **In the image, through Docker**, on any other machine (macOS, Windows, other
   fonts, no pinned browser), after saying what differs.
3. **Nowhere**, without either: it says what differs, exits 1 and writes no
   baseline. The pictures are then CI's, as below.

A change of the pinned Playwright records its image again, by the command in
the header of `scripts/screenshots.mjs`; CI holds the record to the image. A plain
`npm run test-storybook` compares no pictures, since a machine's own fonts
and rendering would make every one differ. What moves is held still: the page
is drawn under `prefers-reduced-motion: reduce` with Playwright finishing any
animation, a photograph from another site is drawn as one fixed image, and the
catalog serves its typefaces itself (`.storybook/fonts.css`). A story that
still cannot be drawn the same way twice is left out with the tag
`no-screenshot` and its reason in `parameters.screenshot.reason`.

When a comparison fails, CI keeps the expected, actual and diff images in the
run's `screenshots-1` or `screenshots-2` artifact, by the shard that drew them,
and lists the stories in its summary. Where neither this machine nor Docker can
draw them, a picture there that was
changed on purpose becomes the baseline as it is: `<name>-actual.png` (or `-reference.png`, for a new story) renamed to
`screenshots/material/<name>.png`. CI also fails on a picture no
story keeps (`scripts/check-screenshots.mjs`).

