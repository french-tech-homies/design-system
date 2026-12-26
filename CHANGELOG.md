# Changelog

All notable changes to the MD3 kit. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

**Versioning while pre-1.0.** The kit is copy-distributed, so the thing being
versioned is *the source you copied*, not a runtime API. Until 1.0.0:

- **minor** (`0.x.0`) — may include breaking changes: a renamed style-module
  slot or variant, a removed component, a changed prop. Every one is listed
  under **Changed** or **Removed** below, and in a generated section under
  **Breaking**, with its note under **Action needed**.
- **patch** (`0.x.y`) — additive or corrective only. A file you have not edited
  can always be re-added with `shadcn add --overwrite`.

What "breaking" means per layer is defined in `docs/theming.md`, "Retheming —
the three layers": token *names* and style-module *slot
names* are the contract; what a slot contains is not.

Every generated registry item carries the version it was built from in
`meta.version`, so `curl https://french-tech-homies.github.io/design-system/r/button.json | jq .meta`
tells you which release a copy came from. `.github/workflows/checks.yml` fails
if a bump was not followed by `npm run registry:build`.

## Releasing

Nobody writes a section here by hand. A release is the pull request
"Release x.y.z" that `.github/workflows/release-pr.yml` keeps open: from the
labels of the pull requests merged since the last `v*` tag it takes the bump
(`npm version <bump> --no-git-tag-version`, `npm run registry:build`) and
writes the release's section, their titles grouped by label (**Breaking**,
**Added**, **Fixed**, **Docs**; `internal` left out), with the note each
pull request holds for a project that must act under **Action needed**, as
written. Its merge publishes, and the commit is tagged `vX.Y.Z` with a
GitHub release of the same section. How, for maintainers:
`CONTRIBUTING.md`, "Releasing (maintainers)".

The entries written by hand under `[Unreleased]` before releases were
generated go, as written, into the first generated section. The sections
before it stay as they were written.

---

## [Unreleased]

## [0.17.0] — 2026-12-26

### Action needed

#### tokens: a project's own named colour gives its four roles in both schemes ([#151](https://github.com/french-tech-homies/design-system/pull/151))

Look under `colors` in your `DESIGN.md` for a name ending in `-key` that is not one of `primary-key`, `secondary-key`, `tertiary-key`, `neutral-key`, `neutral-variant-key` and `error-key`. Until now it was ignored and listed as a warning. It now becomes a colour of your own, with four roles in the theme, and the generator refuses the file if its value is not a hex. Rename or remove it if that is not what you mean. The generator's last line names the static colours it wrote, so a misspelt Material key shows there.

### Added

- tokens: a project's own named colour gives its four roles in both schemes ([#151](https://github.com/french-tech-homies/design-system/pull/151))

### Fixed

- components: GrowSurface never widens the page while it grows ([#149](https://github.com/french-tech-homies/design-system/pull/149))

## [0.16.0] — 2026-12-24

### Action needed

#### components: The plain FAB takes Material's corners ([#146](https://github.com/french-tech-homies/design-system/pull/146))

- Every plain FAB (`Button variant="fab"` with an icon alone) changes its resting shape: 12, 16 or 28px corners by size, no longer round. The extended FAB has not changed.
- To keep it round: `extendButtonRecipe({ variants: { shape: { fab: "rounded-(--button-corner-full)" } }, compoundVariants: [{ shape: "fab", isExtended: true, class: "rounded-shape-large" }] })`.
- A `large` plain FAB draws its icon at 36px, not 24px.
- The FAB menu's corner measure `--fab-menu-corner` is now `--fab-corner`. Search for the old name in your recipes and classes.

### Added

- components: The plain FAB takes Material's corners ([#146](https://github.com/french-tech-homies/design-system/pull/146))

## [0.15.0] — 2026-12-24

### Action needed

#### tokens: Small parts may bounce, within 350 ms ([#116](https://github.com/french-tech-homies/design-system/pull/116))

Regenerate your theme after this update: it gains `--md-sys-motion-easing-expressive-fast-spatial`, the curve on which a few small parts may bounce. For a look with no bounce, write a flat curve for it in your `DESIGN.md`'s reference block, such as `cubic-bezier(0.4, 0, 0.2, 1)`.

#### components: Date picker months slide the way you go ([#118](https://github.com/french-tech-homies/design-system/pull/118))

- Right to left, the arrows of `DatePicker`'s calendar are now mirrored: each points the way it goes. This is a change of look; a screenshot of a right-to-left picker needs a new baseline.
- For 100 ms after a change of month or view, the old one is still on the page, `inert` and `aria-hidden`. A test that finds a day or a year by a selector or by its text may meet two: find it by its role, or wait for the old one to go.
- If you edited `date-picker-styles.ts`, take the new one and put your edit back: `DatePicker.tsx` needs its new slots `stage`, `view`, `leaving` and `days`.

#### components: The packages adopters install are current, and a Tabs panel always leaves ([#119](https://github.com/french-tech-homies/design-system/pull/119))

Nothing has to be edited for this release. When your own lockfile takes tailwind-merge 3.7, a `px-*` or `mx-*` you pass to a kit component replaces that component's `ps-*`, `pe-*` or `ms-*`, where before both stayed. Two places can look different: `px-*` in `classNames.leading` of an `xsmall` or `small` `SplitButton` now replaces both its side paddings, and `mx-*` on a `Divider` with `variant="inset"` now replaces its inset. To change one side only, pass `ps-*`, `pe-*`, `ms-*` or `me-*`. A `Tree` row keeps its indent: the classes you pass do not reach it.

#### components: Sheets and drawers can be flicked closed ([#121](https://github.com/french-tech-homies/design-system/pull/121))

- **A bottom sheet's drag handle now works.** Until now dragging it did nothing. A drag or a flick on it now changes the sheet's height or closes it, so `onHeightChange` and `onClose` may be called where they were not before.
- **The standard bottom sheet now slides** as it opens and closes, over 300 ms. Until now it jumped.
- **A swipe closes the modal navigation drawer**, by touch or pen, and calls `onClose`.
- To keep a modal sheet from being swiped closed, pass `modalProps={{ isDismissable: false }}`. A sheet with `showDragHandle={false}` cannot be swiped. If you added a drag of your own to either component, remove it.

#### components: Snackbars and badges leave, not vanish ([#122](https://github.com/french-tech-homies/design-system/pull/122))

A closed snackbar and a cleared badge stay on the page for 200 ms, the snackbar as an inert copy (`data-slot="snackbar-leaving"`), the badge `aria-hidden` as before. A browser test that reads either by its text must wait for it to go, or find the snackbar by its role or by `data-slot="snackbar"`.

#### scripts: The repository's tools are on their current majors, Vitest aside ([#125](https://github.com/french-tech-homies/design-system/pull/125))

After the update, write `@google/design.md` as `0.5.0` in your `package.json`: the CLI writes it with a caret. Then run `npx designmd lint DESIGN.md`. An inline-code reference such as `@/path/file.md` or `@../file.md`, which points outside the folder of your `DESIGN.md`, is now an error: point it inside the folder, or write it without the `@`.

#### components: IconButton takes a project's look, through one provider ([#126](https://github.com/french-tech-homies/design-system/pull/126))

**Action needed if your recipe replaces one of Material's `Button` variants** (`filled`, `tonal`, `outlined`, `elevated`, `text` or `fab` under `variants.variant` in `extendButtonRecipe`). Such a variant now loses all of Material's rules for that name, where 0.14.0 kept them: its `color="error"` colours, its toggle colours, an outline's width at the two larger sizes, the FAB's sizes, and the transparent ground of a disabled `text` or `outlined` button. Add the ones you want to `compoundVariants`, for example:

```tsx
compoundVariants: [
  { variant: "filled", color: "error", class: { base: "bg-error text-on-error", stateLayer: "bg-on-error" } },
  { variant: "filled", selection: "unselected", class: { base: "bg-surface-container text-on-surface-variant", stateLayer: "bg-on-surface-variant" } },
],
```

The console names a variant asked for `color="error"` with no rule for it; it does not name the others. A recipe that only adds new names has nothing to do.

#### components: Chips glide to make room, with Motion ([#127](https://github.com/french-tech-homies/design-system/pull/127))

- `motion` (`^15.0.3`) is a new package, brought by the `chip` item.
- A filter chip removed from a `ChipGroup` stays on the page for 200 ms, `inert`. A test that expects it gone at once must wait, and code that looks for the next chip to focus must pass over it: `[data-slot=chip]:not([inert])`.
- Put removable input chips in a `ChipSet`, as direct children with a `key`, for them to glide and leave. Your own container keeps working as before.
- If you list the files Tailwind scans, add `<ui>/ds/glide.tsx`.

#### components: FAB menu and nav indicator grow and bounce ([#128](https://github.com/french-tech-homies/design-system/pull/128))

- The closed FAB of a `FabMenu` now has Material's corners (12, 16 or 28dp by size) and is no longer round. The plain FAB (`Button variant="fab"`) has not changed.
- A closed `FabMenu`'s items stay on the page, inert, for up to 350 ms while they leave. A test that reads them right after closing the menu must wait for them to go.

#### components: Buttons and the switch bounce when used ([#129](https://github.com/french-tech-homies/design-system/pull/129))

- A selected icon-button toggle is now square, no longer round. To keep it round, name a `round` of your own in `extendIconButtonRecipe`.
- Look for `rounded-shape-full` on a `Button` or an `IconButton`, in a `className`, a recipe's `shape` or `defineButtonShape`. Where the corner changes under a press or a selection, write `rounded-(--button-corner-full)` in its place, or the button flashes square as it bounces. An `IconButton` given `rounded-shape-full` by `className` is such a case: remove the class.
- A `Button` or `IconButton` whose `className` or recipe makes it more than 1.5 times its size's height, or any taller inside a connected group or a split button, sets `[--button-corner-full:…]` to stay fully round.
- An icon button given its own corners by `className` also gives its `data-pressed:` and `data-selected:` corners.
- A `Button` or `IconButton` whose `className` changes another property (`opacity`, `translate`) names its own transition: the kit's no longer covers every property.

#### components: Fields, select and pickers take a project's look ([#130](https://github.com/french-tech-homies/design-system/pull/130))

Three exports are renamed, as every other recipe is named. Search for the old names if you import them:

- `fieldStyles` is `fieldRecipe` (`components/field-styles.ts`)
- `datePickerStyles` is `datePickerRecipe` (`components/date-picker-styles.ts`)
- `pickerDialogStyles` is `pickerDialogRecipe` (`components/picker-dialog-styles.ts`)

If you edited one of these files, put back your edit from the diff, never the whole old file: the components ask the new one for parts the old one lacks. Two kinds of line in `field-styles.ts` have to be written again: the filled field's active indicator is now the bottom border of a layer over the box (`border-b`, not a height and a background), and paddings read measures (`--field-inset`, `--field-padding-top`, …). An edit that only changed a shape, a colour or a default can move to `extendFieldRecipe`, and no update touches it again.

#### components: Actions and selection controls take a project's look ([#132](https://github.com/french-tech-homies/design-system/pull/132))

- **A `className` on a `Chip` now applies.** It was dropped on every chip but the one with two buttons. Look for `<Chip className=…>`: a class there that did nothing now draws.
- **A FAB's corners move from the variant `fab` to the shape `fab`.** If your `extendButtonRecipe` replaces `variants.variant.fab` with corners in it, they no longer win: give them as `variants: { shape: { fab: "rounded-[4px]" } }`.
- `ButtonGroupContext` no longer takes `variant: "split"`, and `connectedItemStyles`, `splitItemStyles`, `standardPressedButtonStyles` and `standardPressedIconButtonStyles` are no longer exported from `ButtonGroup.tsx`. Use `extendButtonGroupRecipe` or `extendSplitButtonRecipe`.
- `pressMotion.colors` is gone from `motion.ts`. Use `pressMotion.colorsTime` with `pressMotion.dip`.
- The two halves of a `SplitButton` say `data-shape="custom"`, no longer `round`.

#### components: Navigation rail items glide as it expands ([#133](https://github.com/french-tech-homies/design-system/pull/133))

- A collapsed `NavigationRail` given another width by `className` must use `isNarrow` (80dp) or the default (96dp) instead: its icons and labels are placed for those two widths, and would sit off centre. An expanded rail can still be widened with `className`.
- A `NavigationRail` no longer shrinks in a flex row too narrow for it. Give what is beside it `min-w-0` if the row now overflows.

#### components: List, table and tree rows glide into place ([#134](https://github.com/french-tech-homies/design-system/pull/134))

- **A page with a `GridList`, a `Table` or a `Tree` now loads Motion**: about 12.4 kB gzipped with the page, and 39.3 kB after it has drawn. Pages with chips already did.
- **Give each row a stable `id`**, never its index, or its rows cannot glide.
- **A test that reads a tree's rows right after a level closes must wait**: the closed rows stay on the page for 200 ms, `inert`.

#### components: Tags, cards and server-drawn parts take a project's look ([#135](https://github.com/french-tech-homies/design-system/pull/135))

- `Tag`, `Card`, `Badge`, `Divider`, `EmptyState`, `Skeleton`, `ListItem`, `MenuItem`, `DialogContent` and `TopAppBar` are now client components. Server pages that use them, pass them icons or a `renderImage`, or call `hasBadge` still work. The cost, measured on a page of tags and cards in a Next app: 29.0 KB more script, gzipped, where nothing else on the page runs in the browser, and 2.6 KB beside a kit `Button`.
- `DialogContent.tsx` no longer exports `styles`. Use `dialogContentRecipe`, or `extendDialogContentRecipe` to change it.
- Props that were typed and never read are gone from the types: `hasLeadingElement`, `hasTrailingElement` and `lines` on `ListItem`, `hasLeadingIcon` and `hasTrailingIcon` on `MenuItem`, `hasIcon` on `DialogContent`. Remove them where you pass them.
- `EmptyState`'s `media` is now sized by a box around it: a drawing of your own must apply the `className` it is given to fill that box.
- A selector of yours on `[data-slot="typography"]` inside these components no longer matches: each text part now has a `data-slot` of its own, such as `tag-label` or `list-item-headline`.

#### components: Surfaces, feedback and navigation take a project's look ([#141](https://github.com/french-tech-homies/design-system/pull/141))

- **A disabled Tab is dimmer**: its label and icon are `on-surface` at 38 %. There is nothing to do; a project with pictures of a disabled tab redraws them.
- **`menuStyles` is no longer exported from `components/Menu.tsx`.** Search your code for it. Where you used it for a menu surface of your own, write `menuRecipe().base()` in its place. Where you edited it to restyle the menus, extend the recipe with `extendMenuRecipe` and give it to `RecipesProvider` as `menu`: `Menu` and `ContextMenu` both follow it.

### Added

- tokens: Small parts may bounce, within 350 ms ([#116](https://github.com/french-tech-homies/design-system/pull/116))
- components: Date picker months slide the way you go ([#118](https://github.com/french-tech-homies/design-system/pull/118))
- components: The packages adopters install are current, and a Tabs panel always leaves ([#119](https://github.com/french-tech-homies/design-system/pull/119))
- components: Sheets and drawers can be flicked closed ([#121](https://github.com/french-tech-homies/design-system/pull/121))
- components: Snackbars and badges leave, not vanish ([#122](https://github.com/french-tech-homies/design-system/pull/122))
- components: IconButton takes a project's look, through one provider ([#126](https://github.com/french-tech-homies/design-system/pull/126))
- components: Chips glide to make room, with Motion ([#127](https://github.com/french-tech-homies/design-system/pull/127))
- components: FAB menu and nav indicator grow and bounce ([#128](https://github.com/french-tech-homies/design-system/pull/128))
- components: Buttons and the switch bounce when used ([#129](https://github.com/french-tech-homies/design-system/pull/129))
- components: Fields, select and pickers take a project's look ([#130](https://github.com/french-tech-homies/design-system/pull/130))
- components: The loading indicator takes a project's choice of shapes ([#131](https://github.com/french-tech-homies/design-system/pull/131))
- components: Actions and selection controls take a project's look ([#132](https://github.com/french-tech-homies/design-system/pull/132))
- components: Navigation rail items glide as it expands ([#133](https://github.com/french-tech-homies/design-system/pull/133))
- components: List, table and tree rows glide into place ([#134](https://github.com/french-tech-homies/design-system/pull/134))
- components: Tags, cards and server-drawn parts take a project's look ([#135](https://github.com/french-tech-homies/design-system/pull/135))
- components: The FAB menu takes a project's look, through a recipe ([#136](https://github.com/french-tech-homies/design-system/pull/136))
- components: A loading button draws the project's loading indicator ([#139](https://github.com/french-tech-homies/design-system/pull/139))
- components: Surfaces, feedback and navigation take a project's look ([#141](https://github.com/french-tech-homies/design-system/pull/141))
- components: A button or a FAB grows into a surface in place ([#142](https://github.com/french-tech-homies/design-system/pull/142))

### Fixed

- scripts: The repository's tools are on their current majors, Vitest aside ([#125](https://github.com/french-tech-homies/design-system/pull/125))
- stories: The chip motion reader's own test passes every time ([#138](https://github.com/french-tech-homies/design-system/pull/138))

## [0.14.0] — 2026-12-23

### Action needed

#### Button: a project gives its own shapes, variants and defaults through an exported recipe ([#112](https://github.com/french-tech-homies/design-system/pull/112))

Nothing to do: Button looks and behaves as before. To give buttons a shape, variant or default of your own, see "A component's recipe" in `docs/theming.md`, or ask your agent, which has the `ds-identity` skill for it.

#### components: ProgressIndicator offers Material's wavy form ([#115](https://github.com/french-tech-homies/design-system/pull/115))

In a right-to-left page, the linear `ProgressIndicator` now fills from the right, in its default flat form too, as Material asks. If your project already mirrored it with a class or a wrapper of its own, remove that: the two would cancel out. A left-to-right page sees no change.

#### skills: ds-theme is ds-identity, and ds-update takes a release ([#120](https://github.com/french-tech-homies/design-system/pull/120))

The skill `ds-theme` is now `ds-identity`, and a fourth skill, `ds-update`, comes with the install. After the update:

- delete the old folder, which an update does not remove: `rm -r .claude/skills/ds-theme`;
- where the project names the skill (an agent's `skills:` list, a `CLAUDE.md`, a prompt), write `ds-identity`, and add `ds-update` where an agent takes kit updates;
- a project that installed the skill alone by `@ds/theme-skill` asks for `@ds/identity-skill`.

### Breaking

- skills: ds-theme is ds-identity, and ds-update takes a release ([#120](https://github.com/french-tech-homies/design-system/pull/120))

### Added

- Button: a project gives its own shapes, variants and defaults through an exported recipe ([#112](https://github.com/french-tech-homies/design-system/pull/112))
- components: ProgressIndicator offers Material's wavy form ([#115](https://github.com/french-tech-homies/design-system/pull/115))

### Fixed

- Button: a link button is drawn by your router's link through render ([#111](https://github.com/french-tech-homies/design-system/pull/111))

### Docs

- README: the kit in three layers (behaviour, philosophy, identity) ([#113](https://github.com/french-tech-homies/design-system/pull/113))
- docs: The README's two pictures show an identity swapped ([#117](https://github.com/french-tech-homies/design-system/pull/117))

## [0.13.0] — 2026-12-22

### Action needed

#### components: Dialogs and side sheets grow out of their button, under one motion rule ([#107](https://github.com/french-tech-homies/design-system/pull/107))

- **Dialogs and modal side sheets now grow out of the control that opened them.** There is nothing to do. If you laid an entrance of your own over a kit dialog, remove it, or the dialog moves twice.
- **Entrances take their written time.** Dialogs, sheets, the navigation drawer and search views open in 300 ms and close in 200, and a snackbar rises in 300. They played at 150 ms before, whatever their classes said.
- **Under `prefers-reduced-motion` everything is drawn at once**, colour changes and fades included.
- **Keep `<ui>/ds/motion.ts` in Tailwind's scan**, as `utils.ts` is: it holds the overlays' classes. An entry CSS that excludes it with `@source not` leaves dialogs with no entrance.
- `tw-animate-css` is still needed.

#### components: Menus and the other pop-ups grow from their trigger ([#109](https://github.com/french-tech-homies/design-system/pull/109))

- Menus, popovers, context menus and the colour picker now move, and every pop-up takes 200 ms to open and 150 ms to close. A test of yours that expects a menu to be gone at once must wait for it.
- The kit no longer needs `tw-animate-css`. An existing `@import "tw-animate-css"` does no harm. Keep the package if your own code uses `animate-in` and its like; otherwise remove the import and the package together.
- If you edited the `popover` slot of `<ui>/ds/components/date-picker-styles.ts` and put your edit back, use `popUpMotion` (from `<ui>/ds/motion.ts`) in place of its `animate-in` and `animate-out` lines, or keep the package.
- Keep `<ui>/ds/motion.ts` in what Tailwind scans: the pop-ups' classes are there.
- A theme whose shadow or glow reaches further than 32 px sees it cut on pop-ups.

#### components: Tabs glide and compact controls dip when pressed ([#110](https://github.com/french-tech-homies/design-system/pull/110))

- A test that reads a tab's content just after a change may find both panels for 100 ms: wait for the old one to go.
- Only the selected tab now holds a `data-slot="tab-indicator"`.
- A chip's root no longer clips its content; its inner row does.
- A `className` that sets `scale`, a `transition` or `before:` classes on a button or a chip replaces the kit's, and may drop the dip or the area that keeps a press at the edge.
- Keep the kit's `motion.ts` in what Tailwind scans: it now holds the press's classes too.
- In a theme of your own, keep `--md3-duration-short-2` plus `--md3-duration-short-4` within 350 ms.

### Added

- components: Dialogs and side sheets grow out of their button, under one motion rule ([#107](https://github.com/french-tech-homies/design-system/pull/107))
- components: Menus and the other pop-ups grow from their trigger ([#109](https://github.com/french-tech-homies/design-system/pull/109))
- components: Tabs glide and compact controls dip when pressed ([#110](https://github.com/french-tech-homies/design-system/pull/110))

## [0.12.0] — 2026-11-22

### Action needed

#### Radio: its ring and dot stay circles whatever the theme's corner shapes ([#101](https://github.com/french-tech-homies/design-system/pull/101))

A theme with square corners (a `DESIGN.md` that lowers `rounded.full`, or the Editorial preset) now draws round radios: the ring, the dot and the hover/press state layer are always circles, as Material 3 draws a radio button. If your theme squares its corners, look at your radio groups after this update. Switches, sliders, progress indicators and the checkbox's state layer still follow `rounded.full`, as Material ties them to the shape scale.

#### Select: its trigger's accessible name contains its visible label, so axe's label-content-name-mismatch passes ([#104](https://github.com/french-tech-homies/design-system/pull/104))

A story that draws a kit `Select` with a label and was marked `a11y: { test: "todo" }` only for `label-content-name-mismatch` can go back to axe's default once this release is installed. To run that experimental rule, name it in the story's run options, `parameters.a11y.options.rules["label-content-name-mismatch"] = { enabled: true }`; `config.rules` does not turn it on.

### Added

- kit: a theme points one part's colour elsewhere by Material's component tokens, and the guidance says how an app keeps its own identity ([#106](https://github.com/french-tech-homies/design-system/pull/106))

### Fixed

- Radio: its ring and dot stay circles whatever the theme's corner shapes ([#101](https://github.com/french-tech-homies/design-system/pull/101))
- Button: with href, it hands a router link's own props to its anchor ([#103](https://github.com/french-tech-homies/design-system/pull/103))
- Select: its trigger's accessible name contains its visible label, so axe's label-content-name-mismatch passes ([#104](https://github.com/french-tech-homies/design-system/pull/104))

### Docs

- docs: what the kit says about a design system in Claude matches what an adopter meets ([#105](https://github.com/french-tech-homies/design-system/pull/105))

## [0.11.0] — 2026-11-16

### Action needed

#### An outlined field's label sits right on a card, a sheet and a popover, and a bottom sheet's handle says its height ([#94](https://github.com/french-tech-homies/design-system/pull/94))

A project that set `--md3-field-notch` on a kit `Card`, `SideSheet`, `BottomSheet` or `Popover` to make a label sit right no longer needs to: the class can go.

#### The form adapter's fields validate through the form, and its focus anchor is exported ([#95](https://github.com/french-tech-homies/design-system/pull/95))

A `Form*` field of the react-hook-form adapter no longer checks itself: the form does. Before, a field with `isRequired`, a number or a date with `minValue` or `maxValue`, or a `pattern`, and no rule of the form's for it, was stopped by the browser at submit with the field's own message. Now that submit goes through unless the form has a rule. For each such field, give the form the rule (`rules={{ required: "…" }}`, or the schema's), or pass `validationBehavior="native"` to that field to keep the old behaviour. Put `noValidate` on the `form`: the browser still judges an input's `type` (`email`, `url`). A `validationBehavior="aria"` written on a `Form*` field by hand can go.

#### Switch takes a supporting line and a settings-row form, and a list row's focus ring is whole ([#96](https://github.com/french-tech-homies/design-system/pull/96))

A `GridListItem`'s focus ring is now drawn by the kit inside the row, over its content. An outline class passed to a `GridListItem` to move or restyle its ring (`-outline-offset-3`, `outline-*`) no longer does anything and can go.

### Breaking

- The form adapter's fields validate through the form, and its focus anchor is exported ([#95](https://github.com/french-tech-homies/design-system/pull/95))

### Added

- Switch takes a supporting line and a settings-row form, and a list row's focus ring is whole ([#96](https://github.com/french-tech-homies/design-system/pull/96))
- Slider says its value in words, and ChipGroup can be one scrolling row ([#97](https://github.com/french-tech-homies/design-system/pull/97))
- Pressable: a button or a link that holds anything, with the state layer and the focus ring ([#98](https://github.com/french-tech-homies/design-system/pull/98))

### Fixed

- Menu typeahead works, a multiple ComboBox keeps a choice on Tab, a tab's focus ring is whole, and PreviewCard has a name ([#93](https://github.com/french-tech-homies/design-system/pull/93))
- An outlined field's label sits right on a card, a sheet and a popover, and a bottom sheet's handle says its height ([#94](https://github.com/french-tech-homies/design-system/pull/94))
- A list row's focus ring shows on a selected row, and a list can leave Escape to the sheet around it ([#99](https://github.com/french-tech-homies/design-system/pull/99))

## [0.10.0] — 2026-11-16

### Action needed

#### The pager and carousel blocks keep the focus, and the stepper names every step ([#83](https://github.com/french-tech-homies/design-system/pull/83))

A block is copied into a project and never updated: a project that already added `pager-block`, `reading-carousel-block` or `stepper-block` keeps the file it has. To take these fixes, compare the project's copy with the block's new file and carry the change over by hand: in the pager and the carousel, the two refs and the effect that moves the focus; in the stepper, `sr-only @lg:not-sr-only` in place of `hidden @lg:inline` on a step's label.

#### A required Select draws the required mark, and says so in its name ([#86](https://github.com/french-tech-homies/design-system/pull/86))

A project that wrote the mark into a required `Select`'s label by hand ("Topic *") now shows two: take it out of the label. A required `Select`'s accessible name now ends in ", required", in English: a test that finds one by its exact name must take that in.

### Added

- A dialog takes content of its own and keeps the kit's actions ([#90](https://github.com/french-tech-homies/design-system/pull/90))

### Fixed

- A loading Button says so to a screen reader ([#82](https://github.com/french-tech-homies/design-system/pull/82))
- The pager and carousel blocks keep the focus, and the stepper names every step ([#83](https://github.com/french-tech-homies/design-system/pull/83))
- Skeleton is seen on a filled Card ([#84](https://github.com/french-tech-homies/design-system/pull/84))
- Today's number is read when today is an end of a date range ([#85](https://github.com/french-tech-homies/design-system/pull/85))
- A required Select draws the required mark, and says so in its name ([#86](https://github.com/french-tech-homies/design-system/pull/86))
- DropZone shows its focus, PhoneField keeps its calling code, and a mailto link works through the router adapter ([#87](https://github.com/french-tech-homies/design-system/pull/87))
- A radio group bound to an empty form field is reached by Tab ([#88](https://github.com/french-tech-homies/design-system/pull/88))
- The modal SideSheet fits a phone, at its own edge ([#89](https://github.com/french-tech-homies/design-system/pull/89))
- A loading button is heard inside a modal dialog, and the carousel takes no focus that left it ([#91](https://github.com/french-tech-homies/design-system/pull/91))

### Docs

- Docs: the coverage run on 0.9.1, measured ([#80](https://github.com/french-tech-homies/design-system/pull/80))
- The build skill says where the focus goes, and names the dialog, loading and placeholder options ([#92](https://github.com/french-tech-homies/design-system/pull/92))

## [0.9.1] — 2026-11-16

### Action needed

#### Skeleton comes with the install: 0.9.0's barrel named a file it did not bring ([#78](https://github.com/french-tech-homies/design-system/pull/78))

**If you installed 0.9.0, update to this release:** 0.9.0's `index.ts` exports `Skeleton` from a file the install did not bring, and does not type-check. This release brings the file. Nothing else to do.

### Fixed

- Skeleton comes with the install: 0.9.0's barrel named a file it did not bring ([#78](https://github.com/french-tech-homies/design-system/pull/78))

## [0.9.0] — 2026-11-16

### Action needed

#### Input chip: the remove is reached from the keyboard and named ([#63](https://github.com/french-tech-homies/design-system/pull/63))

**Action needed if you draw `<Chip variant="input" onRemove={…}>`.** Two things change:

- A press anywhere on a chip that has `onRemove` and no `onPress` now removes it, where only the icon did.
- A chip given both `onPress` and `onRemove` is now two buttons. If your `onPress` was itself the removal (a way round the old icon), drop `onPress` and any `aria-label` you wrote for it: the chip names itself "Remove <its text>".

After a removal, move the focus yourself, to the next chip or to the field the chips belong to.

#### Dialog: Material's 560dp maximum, a destructive confirm, and a hold while a request runs ([#66](https://github.com/french-tech-homies/design-system/pull/66))

**Action needed if a dialog of yours is wider than 560dp.** Every dialog is now at most 560dp wide, Material's maximum, and its text wraps there. That holds for a dialog given a width class too: `className="w-[720px]"` is now capped. To keep a wider one, pass a maximum beside it: `className="w-[720px] max-w-none"`, or `max-w-3xl`. Search your source for `ModalDialog`, `Dialog` and `DialogContent` given a `w-` class.

A `ModalDialog` now keeps 16dp from the window's edges, and is dismissed by neither the scrim nor Escape while one of its `actions` is loading.

#### react-hook-form adapter: rules on each field, and focus on the first invalid one ([#67](https://github.com/french-tech-homies/design-system/pull/67))

**Every form built on the adapter's `Form*` fields now puts the focus in its first invalid field after a refused submit.** That is react-hook-form's default (`shouldFocusError`), which had nothing to focus before. A form that did it by hand can drop that code; a form that must not move the focus passes `shouldFocusError: false` to `useForm`.

The adapter is its own item and comes with the update when you name it, as `docs/updating.md` writes the command.

#### Button: while loading it takes no press and submits no form ([#70](https://github.com/french-tech-homies/design-system/pull/70))

Nothing to run. A handler that guarded against a second press while `isLoading` can drop the guard. If you relied on a loading button still being pressable, pass the spinner as `icon` and leave `isLoading` off.

#### Slider: Material's slider, with a filled track and no width cap ([#71](https://github.com/french-tech-homies/design-system/pull/71))

**Action needed if you draw `Slider`.** Two things change:

- It is as wide as what holds it, where it stopped at 300px. Give it or its container a width: `className="max-w-xs"`. A `max-w-none` you wrote to lift the cap can go.
- It looks different: a thick filled track and a slim tall handle, 44dp high where the old track row was 32dp.

#### Checkbox: a box that stands alone shows its own error message ([#72](https://github.com/french-tech-homies/design-system/pull/72))

**Action needed if you wrote an error message under a `FormCheckbox` yourself.** `FormCheckbox` now draws the field's message under the box, so a form that also writes its own shows it twice: remove yours. A plain `Checkbox` is unchanged unless you pass `errorMessage`.

#### EmptyState's media follows its size, and a list row outside a list is not pressable ([#73](https://github.com/french-tech-homies/design-system/pull/73))

Nothing to run. Two things look different:

- An `EmptyState` with media: the media is 128dp at the default size where it grew to 256dp on a wide window; pass `size="lg"` for 192dp. A media wrapper written to shrink it can go.
- A `ListItem` that is not inside a `GridListItem` no longer shows the pointer's hand. If you draw one inside something else that is pressed (a link, a button, a row of your own), add `className="cursor-pointer"` to it.

### Added

- Type primitives draw any text element: p, li, dt, dd and more ([#64](https://github.com/french-tech-homies/design-system/pull/64))
- Dialog: Material's 560dp maximum, a destructive confirm, and a hold while a request runs ([#66](https://github.com/french-tech-homies/design-system/pull/66))
- react-hook-form adapter: rules on each field, and focus on the first invalid one ([#67](https://github.com/french-tech-homies/design-system/pull/67))
- Skeleton: a placeholder the shape of content that is loading ([#69](https://github.com/french-tech-homies/design-system/pull/69))
- Slider: Material's slider, with a filled track and no width cap ([#71](https://github.com/french-tech-homies/design-system/pull/71))
- Checkbox: a box that stands alone shows its own error message ([#72](https://github.com/french-tech-homies/design-system/pull/72))
- Blocks: an app shell whose navigation follows its width ([#74](https://github.com/french-tech-homies/design-system/pull/74))
- Lists and trees draw where a drop will land, and the form adapter binds a date picker ([#75](https://github.com/french-tech-homies/design-system/pull/75))

### Fixed

- Input chip: the remove is reached from the keyboard and named ([#63](https://github.com/french-tech-homies/design-system/pull/63))
- Avatar with no alt is decorative, where it was an image with no name ([#65](https://github.com/french-tech-homies/design-system/pull/65))
- Button: while loading it takes no press and submits no form ([#70](https://github.com/french-tech-homies/design-system/pull/70))
- EmptyState's media follows its size, and a list row outside a list is not pressable ([#73](https://github.com/french-tech-homies/design-system/pull/73))
- A checkbox keeps the focus when its error message clears ([#77](https://github.com/french-tech-homies/design-system/pull/77))

### Docs

- Docs: the coverage rule tells an option the kit lacks from the kit used as meant; the baseline is 52 of 119 ([#62](https://github.com/french-tech-homies/design-system/pull/62))
- Docs: what the kit was given since the baseline, and what it should be worth ([#76](https://github.com/french-tech-homies/design-system/pull/76))

## [0.8.0] — 2026-11-16

### Action needed

#### The kit moves to tailwind-variants 4 ([#43](https://github.com/french-tech-homies/design-system/pull/43))

**Action needed if you call `tailwind-variants` yourself.** The update installs `tailwind-variants@^4.0.2` and the kit's `utils.ts` written for it. A project that only uses the kit's `tv`, `cn` and `focusRing` has nothing to do.

Version 4 no longer takes `twMergeConfig`, in `createTV` or as the second argument of `tv`: it takes a merge function, `twMerge`. Search your own source, outside `<ui>/ds/`, for `twMergeConfig` and for `createTV`. For each use, import the kit's `tv` instead, or pass a merge function: `createTV({ twMerge })`, with `twMerge` built by `extendTailwindMerge(twMergeConfig)` as the kit's `utils.ts` does.

The new `utils.ts` does not type-check on `tailwind-variants` 3 or older: take 4 with it. A project that must stay on an older one for now keeps its copy of `<ui>/ds/utils.ts` from before this release, and `node <ui>/ds/changed.mjs` will go on naming that file.

#### ListItem's headline is Material's label text: body-large ([#45](https://github.com/french-tech-homies/design-system/pull/45))

Nothing to run. A list drawn with the kit's `ListItem` is shorter and its headline smaller after this update: 16px text where it was 22px. A project that wants the larger text back passes its own node as `headline` (`<Title size="large" component="span">`).

#### ListItem: Material's selected colours and its two-line height ([#58](https://github.com/french-tech-homies/design-system/pull/58))

Nothing to run. A list drawn with the kit's `ListItem` changes look: a row with supporting text is 72dp high where it was 60dp, and a selected row is on `secondary-container` where it was on `primary-container`.

### Breaking

- The kit moves to tailwind-variants 4 ([#43](https://github.com/french-tech-homies/design-system/pull/43))

### Added

- GridListDragHandle: a row of a dragged list is picked up by the keyboard ([#47](https://github.com/french-tech-homies/design-system/pull/47))
- Table: columns a person resizes ([#48](https://github.com/french-tech-homies/design-system/pull/48))
- Breadcrumbs: the path to the current page ([#49](https://github.com/french-tech-homies/design-system/pull/49))
- Popover: a surface for any content, opened beside its trigger ([#50](https://github.com/french-tech-homies/design-system/pull/50))
- DropZone and FileTrigger: files dropped onto an area, or chosen from a button ([#51](https://github.com/french-tech-homies/design-system/pull/51))
- Tree: a hierarchy opened level by level ([#52](https://github.com/french-tech-homies/design-system/pull/52))
- ContextMenu: the kit's menu, asked for on something itself ([#53](https://github.com/french-tech-homies/design-system/pull/53))
- Blocks: parts neither Material nor React Aria describes, copied into a project to edit; a pager ([#55](https://github.com/french-tech-homies/design-system/pull/55))
- Blocks: a stepper, a radio tile, a reading carousel, a site header ([#56](https://github.com/french-tech-homies/design-system/pull/56))

### Fixed

- Tab panels and the colour picker's button show keyboard focus, and every story is checked for it ([#42](https://github.com/french-tech-homies/design-system/pull/42))
- A link to a fragment scrolls under the React Router adapter, and the empty state takes a Material corner ([#44](https://github.com/french-tech-homies/design-system/pull/44))
- ListItem's headline is Material's label text: body-large ([#45](https://github.com/french-tech-homies/design-system/pull/45))
- ContextMenu opens under the focused element from the keyboard ([#54](https://github.com/french-tech-homies/design-system/pull/54))
- ListItem: Material's selected colours and its two-line height ([#58](https://github.com/french-tech-homies/design-system/pull/58))
- ListItem: a long name can be cut to one line ([#60](https://github.com/french-tech-homies/design-system/pull/60))

### Docs

- The kit says what its builders opened the source to learn ([#46](https://github.com/french-tech-homies/design-system/pull/46))
- Docs: the coverage baseline, all 22 screens run once ([#61](https://github.com/french-tech-homies/design-system/pull/61))

## [0.7.0] — 2026-11-16

### Added

- Menu: disabled items, dividers, and items that are choices ([#38](https://github.com/french-tech-homies/design-system/pull/38))
- Link: a text link, in a sentence or in a list of links ([#40](https://github.com/french-tech-homies/design-system/pull/40))

### Fixed

- Menu: a row reached by the arrow keys shows its focus ([#37](https://github.com/french-tech-homies/design-system/pull/37))

### Docs

- Docs: the screens the kit's coverage is counted against, and a pilot of four ([#35](https://github.com/french-tech-homies/design-system/pull/35))
- Docs: a fresh init does not build until the theme is imported ([#36](https://github.com/french-tech-homies/design-system/pull/36))
- A component joins the kit's own on a corpus screen's need, with no project named ([#39](https://github.com/french-tech-homies/design-system/pull/39))

## [0.6.0] — 2026-11-04

### Action needed

#### Every registry dependency carries the range the kit is tested on ([#33](https://github.com/french-tech-homies/design-system/pull/33))

An install made before this release may hold `tailwind-variants` 4 (or
another major of a package the kit names), which the kit is not tested on:
`tsc -b` fails in `<ui>/ds/utils.ts`. Look at your `package.json`. The update,
`npx shadcn add @ds/ds --overwrite -y` with each optional item you hold,
installs every package the kit names at the range it is tested on, even one
your project already has: `tailwind-variants@^1.0.0`,
`react-aria-components@^1.20.0`, `tailwind-merge@^3.6.0`, `clsx@^2.1.1`,
`tw-animate-css@^1.4.0`, `@internationalized/date@^3.12.4`,
`react-phone-number-input@^3.4.9`.

The adapters now carry their framework's range too:

- `@ds/next-adapter` installs `next@^16.2.7`. A project on Next 15 or older
  that names it in the update is moved to Next 16: leave `@ds/next-adapter`
  out of the update until the project is on Next 16.
- `@ds/react-router-adapter` installs `react-router@^7.18.2`: a project on an
  older 7.x is moved to the latest 7.x.
- `@ds/react-hook-form-adapter` installs `react-hook-form@^7.55.0`.

### Added

- Let a badge take a colour role, and a navigation destination's badge a badgeColor ([#21](https://github.com/french-tech-homies/design-system/pull/21))
- Give the 22 pending exports a doc comment each, and empty docs:check's PENDING ([#24](https://github.com/french-tech-homies/design-system/pull/24))
- Let fields name their error icon in the page's language ([#26](https://github.com/french-tech-homies/design-system/pull/26))

### Fixed

- Give the next release an exact icon-button command, and say what excluding utils.ts costs ([#25](https://github.com/french-tech-homies/design-system/pull/25))
- Every registry dependency carries the range the kit is tested on ([#33](https://github.com/french-tech-homies/design-system/pull/33))

### Docs

- Say in the README what a red release run leaves: re-run it, never push a kit fix after it ([#23](https://github.com/french-tech-homies/design-system/pull/23))
- Say an update as three commands a person types, in the README and the skills ([#27](https://github.com/french-tech-homies/design-system/pull/27))
- Make the README a front page and move the detail to docs/ ([#29](https://github.com/french-tech-homies/design-system/pull/29))

### Written under `[Unreleased]`

### Added

- **The error icon's name can be translated**: `TextField`, `NumberField`,
  `PhoneField` and `ComboBox` take `errorLabel`, the accessible name of the
  icon an invalid field draws, so a page in another language no longer
  announces "Error" in English. The default stays `"Error"`, so every field
  drawn today is unchanged. No action needed; a project whose pages are not
  in English passes its own word.

- **`Badge` takes `color`**: `primary`, `secondary`, `tertiary` or `error`,
  the fill with its own `on-` role for the text, the roles `Meter` takes.
  The default is `error`, Material's, so every badge drawn today is
  unchanged. Another role is not Material's (its badges are always `error`):
  it is for a project whose colours mean something of their own, where a
  count of what waits on the reader must not read as "something failed".
  A destination of `BottomNavigation`, `NavigationRail` and
  `NavigationDrawer` carries it as `badgeColor`, beside `badge`; the
  drawer's count stays its own label text, and only its dot takes the role.
  `BadgeColor` is exported. No action needed.

- **Every component the kit exports has a doc comment now**, shown in an
  editor's hover and in the types a project generates. The 22 that had
  none have one: the type roles `Display`, `Headline`, `Title`, `Body` and
  `Label`; `Dialog`; `CardContent`; the table's `TableHeader`, `TableBody`,
  `Column`, `Row` and `Cell`; `GridListItem`; `TooltipTrigger`; `TabList`,
  `Tab` and `TabPanel`; `DisclosureGroup` and `DisclosurePanel`;
  `CheckboxGroup` and `RadioGroup`; `DateRangePicker`. No behaviour or look
  changes. No action needed.

### Changed

- **The README is a front page, and the detail is in `docs/`.** The README
  is what a newcomer reads in a few minutes: what the kit is, a picture
  from the catalog's own screenshots, a quick start, why, install, the
  update, the components linked to their pages of the catalog. Everything
  else it held is on one page of `docs/` a topic (installing, using,
  theming, versioning and updates, the catalog and the tests, design
  decisions, troubleshooting, the design system in Claude, what this kit
  is), moved as it was; releasing and publishing are in `CONTRIBUTING.md`.
  The kit files that pointed at the README's "Retheming — the three layers"
  (the three style modules, `tokens/theme.v4.css` and
  `tokens/preset-editorial.css`) point at that section of `docs/theming.md`
  on GitHub; only their comments change. No action needed.

- **An update is three commands, on the README's front page** (_Update_;
  the why is in `docs/updating.md`), and the `ds-theme` and
  `ds-build` skills lead with the same three: `npx shadcn add @ds/ds
  --dry-run` lists what the release would change and writes nothing,
  `npx shadcn add @ds/ds --diff <path>` shows the change in one file (with
  no path it shows the first five files, not the changed ones), and
  `npx shadcn add @ds/ds --overwrite -y` takes it; each adapter or the
  preset you hold is named after `@ds/ds` on all three. They need shadcn
  4.0.0 or later. `node <ui>/ds/changed.mjs` is now the step of a project
  that edits kit files: the dry run marks your edit `~ overwrite` exactly as
  the kit's change, where the check names your edits alone. What the check
  does is unchanged. No action needed.

- **`CONTRIBUTING.md` says what a red release run leaves** ("Publishing
  this repository"): a release whose own run on `main` is red publishes nothing,
  and once a fix to a kit file is pushed after it, neither a push nor a hand
  start publishes it any more. Re-run the release commit's own run; where
  the commit itself is wrong, the next patch release publishes. How the kit
  is published is unchanged. No action needed.

- **A project whose entry CSS keeps the kit's `utils.ts` out of Tailwind's
  scan draws no focus ring, since 0.4.0. Action needed if yours has
  `@source not "<kit>/utils.ts"`, or a `@source not` of a folder holding
  it: remove that line.** Since 0.4.0 the focus ring's classes are written
  only in `utils.ts` (`focusRing`), so with that line no kit control draws
  a focus indicator, and nothing fails: 0.4.0's entries named no act for
  it. The file names class groups for tailwind-merge, which read as no
  classes in use, so a project could exclude it to keep its CSS lean; the
  README's exclusions never listed it. Look in your entry CSS for this
  update: the check you run before it is the one you installed. From the
  next update on, `node <ui>/ds/changed.mjs` names each such line of the
  entry CSS `components.json` names (`tailwind.css`), by file and line,
  with no effect on its exit code. It does not read a glob there.

### Fixed

- **The command that lists the icon buttons naming no colour style lists
  exactly those.** 0.4.0's entry made the filled style the default and gave
  a command to find each `<IconButton>` that names no `variant`. It
  stopped reading a button at the first `>`, which is also the `=>` of an
  arrow function, so a button whose `variant` came after an
  `onPress={() => …}` was listed though it names one (never the other way).
  This one reads a `{…}` prop whole, however deep, and a quoted string
  whole, so an arrow, an element or a `>` in a prop does not end the
  button. It lists a button with no `variant` prop, before or after any
  other, and no other:

  ```bash
  rg -U --pcre2 -n '<IconButton\b(?!(?:[^{}>"\x27]|"[^"]*"|\x27[^\x27]*\x27|(\{(?:[^{}]|(?1))*\}))*\svariant\s*=)' src
  ```

  As before, it does not find a button imported under another name, and a
  button whose props are spread from an object (`<IconButton {...props} />`)
  is listed: the object may hold the `variant`. A lone brace in a string
  inside a `{…}` prop can mislead it; no kit file has one. A button
  the old command listed that does name its `variant` needed no edit then
  and needs none now. No action needed.

## [0.5.1] — 2026-10-14

A patch: two fixes and a pin of this repository's own Playwright. No entry
breaks anything or needs an act of a project; `shadcn add --overwrite` takes
it.

### Changed

- **`playwright` is pinned to exactly `1.60.0`** (it was `^1.60.0`), a
  devDependency of this repository only: the screenshot baselines are made in
  the Playwright image of that version, and another Playwright would draw
  them differently. Moving it is a change of its own, with its baselines
  made again. Recorded because CLAUDE.md asks that a narrowed range say why
  here. No action needed.

### Fixed

- **Every component's doc comment sits on the component, so an editor's
  hover and the types a project generates describe it.** Twenty-nine
  components (`Badge`, `Checkbox`, `DatePicker`, `Meter`, `Tabs`,
  `TextField`, `TimePicker`, `Toolbar` and the others) had theirs on the
  `styles` above them, where nothing a reader sees picks it up; `StateLayer`
  had a line comment. Each has moved, word for word, onto the exported
  function. Search's comment is split between `SearchBar` and `SearchView`;
  `Focusable` is now a `const` of React Aria's, so its comment reaches the
  types; the globe's comment, on `UserIcon`, is on `GlobeIcon`. No
  behaviour or look changes. No action needed.

- **`TimePicker`'s hour and minute boxes hold their two digits under any
  display face.** Under a wide face (Michroma, say) the 96dp box clipped
  "07". Each box, on the dial and typed, now keeps Material's size as its
  minimum and grows to the widest digit pair its face draws, with 8dp each
  side, so it neither clips nor changes width as the value changes; the
  dialog widens with it. Under Roboto, Inter or the Editorial serif the
  boxes are Material's 96 by 80dp and 96 by 72dp, as before. The period
  selector's 52dp (stacked) and 216dp (in a row) are minimums too, and in a
  row it spans the boxes above it. No action needed.

## [0.5.0] — 2026-10-14

Three entries need an act of a project and say **Action needed**, and they
come first under Changed: `Button`'s five sizes (rename each `size` you set),
outlined buttons in Material's colours (if you matched them elsewhere), and
the theme's seventh corner `large-increased` (generate a theme folder of your
own again). The others need none.

### Changed

- **Breaking: `Button`'s sizes are Material's five, and the old names draw
  other heights. Action needed: rename each `size` you set on a `Button`.**
  Before: `small` 32px, `medium` 40px (the default), `large` 48px. Now:
  `xsmall` 32, `small` 40 (the default), `medium` 56, `large` 96, `xlarge`
  136, each with Material's padding, icon size and label role
  (`title-medium` from `medium`, `headline-small` at `large`,
  `headline-large` at `xlarge`). To keep a height: `size="small"` becomes
  `size="xsmall"`; `size="medium"` becomes `size="small"`, or no size;
  `size="large"` (48px) has no Material size: `small` (40) or `medium` (56).
  TypeScript does not catch it: `small`, `medium` and `large` are still
  names. A FAB keeps its `small`, `medium` (the default) and `large`. A
  `Button` no longer depends on the `typography` item; the `button` item now
  brings `button-group`.

- **Outlined buttons are drawn in Material's colours. Action needed if you
  matched them elsewhere.** Before: a `border-outline` outline round
  `primary` content. Now: `outline-variant` round `on-surface-variant`, as
  `md.comp.button.outlined.*` gives it. `color="error"` keeps its error
  outline and content.

- **The theme has a seventh corner, `large-increased` (20px). Action needed
  if your theme is generated into a folder of your own: generate it again.**
  Connected button groups and split buttons draw it, as
  `rounded-shape-large-increased`. A DESIGN.md writes it as
  `rounded.large-increased` (it has no short name). A DESIGN.md that writes
  `rounded.large` and not `large-increased` gets its `large` value for it,
  so a square theme stays square without a new line; one that writes
  neither gets Material's 20px. No update reaches your theme folder: until
  you run the generator again
  (`npx tsx <ui>/ds/tokens/generate-theme.mjs DESIGN.md --out theme`), it
  declares neither `--md-sys-shape-corner-large-increased` nor its utility,
  and those inner corners draw full. A theme written by hand declares the
  variable itself; the Editorial preset declares it at 4px.

- **The kit's own components join on need.** Before: a closed group of ten,
  changed only on the repository owner's decision. Now: a React Aria
  component Material 3 does not describe joins the group when a project
  needs it, by a change that names that project and its need. It is
  Material-derived (Material's foundations, the anatomy of the nearest
  Material component), its doc comment cites each borrowing's page beside
  "Material 3 does not describe this component.", and it is reviewed
  against them. The README's _What this kit is_ and the `ds-build` skill say
  it. What neither Material nor React Aria describes stays a project's. No
  action needed.

- **`Button` takes `shape`, `isToggle` and Material's corners and disabled
  look.** `shape="square"` beside the default round; a pressed button's
  corners tighten, and a selected toggle turns square, or round from square.
  `isToggle` with `isSelected` or `defaultSelected` is a React Aria
  `ToggleButton` in Material's toggle colours (a text button does not
  toggle). An `icon` with no children draws the icon alone. Disabled, the
  content is `on-surface` at 38 % and a drawn container `on-surface` at 10 %
  (an outline at 12 %), where the whole button was faded to 38 %. Filled and
  tonal buttons rise to elevation 1 on hover, an elevated one to 2.
  `xsmall` and `small` answer over a 48px tall target. The label is in
  `classNames.label` (`button-label`), the icon in `classNames.icon`
  (`button-icon`).

- **`IconButton` sits in a `ButtonGroup`**: it takes the group's size where
  it sets none, its connected corners, and its pressed width.

- **`Menu` takes `offset`**, the space between its trigger and the menu,
  in pixels. Left out, React Aria's default, as before.

<!-- The Bars and navigation batch: Badges, Toolbars, Search. -->

- **`BottomNavigation`, `NavigationRail` and `NavigationDrawer`: a
  destination takes a `badge`** (a count, a short status, or `true` for the
  dot) and a `badgeLabel`, on `NavigationItem`. The bar and the rail draw
  the `Badge` on the icon; the expanded rail draws a count after the label;
  the drawer shows it as its own trailing label text, as Material's drawer
  anatomy does. The badge's words follow the destination's name ("Inbox,
  3"), joined to `ariaLabel` where the item has one. The "no badges"
  deviation is gone from all three. The bar's and the rail's active
  indicator no longer clip what is in them (the state layer takes the
  pill's rounding itself), so a badge may reach past the pill. Nothing to
  do; an item without `badge` draws as before.
- **`NavigationDrawer`'s labels are start-aligned.** They were centred in a
  destination drawn as a `<button>` (a button centres its text), which a
  trailing badge made plain; Material draws them start-aligned. Nothing to
  do.
- **`Tab` takes a `badge` and a `badgeLabel`**: on the icon of a stacked
  tab, after the label of an inline-icon or text tab, and read after the
  tab's name. The "no badge slot" deviation is gone. Nothing to do.
- **`IconButton` takes a `badge` and a `badgeLabel`**: the `Badge` on its
  icon, its words joined to `aria-label` ("Notifications, 3"). Nothing to
  do.
- **`TopAppBar` takes a `search`**, Material's search app bar: a
  `SearchView` or `SearchBar` in the title's place, 8dp from its
  neighbours, drawn on `surface-container` with no shadow; the title stays
  as a visually hidden heading, and the bar is one 64dp row whatever its
  `variant`. The "no search app bar" deviation is gone. Its doc comment
  says a screen that wants its actions as a toolbar passes a `Toolbar` into
  `actions`. Nothing to do.
- **The registry items `bottom-navigation`, `tabs` and `icon-button` now
  depend on `badge`**, which `shadcn add` brings with them.

<!-- /The Bars and navigation batch. -->

### Added


- **`Carousel` and `CarouselItem`** (`@ds/carousel`, and in `@ds/ds`),
  Material 3's carousel in its six layouts: `multi-browse`, `uncontained`,
  `uncontained-multi-aspect-ratio`, `hero`, `center-aligned-hero` and
  `full-screen`. `alignment="center"` centres multi-browse and uncontained.
  In multi-browse and the two heroes, items change width as the row
  scrolls (large, medium, small 40–56), with Material's parallax; the
  scroll is the browser's own, snapping to the layout. Under reduced
  motion every item is one size, with no parallax, and the row still
  snaps. Each item is a React Aria `Button` (`onPress`) or `Link`
  (`href`) in a group named "3 of 8"; the carousel is a named region, never a tab stop. Tab and Left/Right move
  between items, Up and Down leave the carousel (full-screen: move between
  items), Space and Enter activate. The Show all button Material requires on
  a page that scrolls vertically is yours to place, below the carousel or as
  an arrow beside its header. Its gaps against Material's pages are named in
  its doc comment: no pressed shape change, no mouse drag (the scroll bar,
  the wheel and the keyboard are the mouse's paths), full-screen without
  corners. No action needed.
- **Loading indicator** (`components/LoadingIndicator.tsx`, registry item
  `loading-indicator`): Material 3 Expressive's loading indicator, for a wait
  of 200ms to 5s, on React Aria's `ProgressBar`, always indeterminate (a
  `progressbar` with a name and no value; there is no `value` prop, since
  Material says it never becomes determinate). `variant="default"` draws the
  active indicator in `primary`; `variant="contained"` puts it in
  `on-primary-container` on a `primary-container` circle. 48dp by default,
  `size` clamped to 24–240dp, the 38/48 ratio held. The active indicator
  morphs through the seven shapes of Compose's loading indicator, drawn by
  the kit's own code from the parameters Compose's `MaterialShapes` publishes,
  in keyframes the file carries itself. Deviations, recorded in its doc
  comment: the curves are the kit's, close to Compose's; the morph eases
  where Compose springs; where a browser cannot animate CSS `d` (WebKit,
  today) the first shape turns without morphing; no pull-to-refresh, which
  Material gives Compose alone. Under reduced motion it stands still.
  `ProgressIndicator` is unchanged. No action needed.
- **Bottom sheet** (`components/BottomSheet.tsx`, registry item
  `bottom-sheet`): Material's standard and modal bottom sheets on
  `surface-container-low`, extra-large top corners, elevation 1, full width
  up to 640dp and Material's margins above a 640dp window. The modal sheet is
  a React Aria `ModalOverlay` + `Modal` + `Dialog` over a scrim: named by its
  `title` or `aria-label`, closed by Escape, the scrim (unless
  `modalProps.isDismissable` is false), an action, or a drag down; focus goes
  in and comes back. The standard sheet sits `absolute` at the bottom of the
  caller's container and leaves the page usable; closed, it is `inert`. The
  optional drag handle is a named button, the first tab stop: a press, Space
  or Enter cycles the preset heights (`partial`, capped at half the screen;
  `expanded`, up to the top margin), or closes a sheet with one height, and a
  drag moves the sheet between them. Expanded, a modal sheet shows a close
  button and a standard one a collapse button. Deviations, recorded in its
  doc comment: the modal sheet is a named dialog, where Material labels only
  the handle; no `minimized` state, which Material names in a token and
  describes nowhere; no predictive back, an Android gesture. `SideSheet` is
  unchanged. No action needed.
- **`Meter`** (`@ds/meter`, and in `@ds/ds`): a quantity within a known
  range, such as a quota, a disk's use or a score, on React Aria's `Meter`.
  It is the `meter` role, with `value`, `minValue`, `maxValue`,
  `formatOptions` and `valueLabel` as React Aria gives them; React Aria
  clamps the value to the range. Material 3 does not describe a meter, so it
  is the eleventh of the kit's own and borrows the determinate linear
  progress indicator's anatomy: track, active indicator, 4dp thick
  (`thickness` to change it), a 4dp gap, a 4dp stop indicator, a non-zero
  value drawn at least as a dot, mirrored right to left, and no motion. Its
  label and value are written as `ProgressIndicator` writes them (`label`,
  `showValue`). `color` (`primary`, the default, `secondary`, `tertiary`,
  `error`) sets the active and stop indicators; the track stays
  `secondary-container`. Its doc comment cites the Material page of each
  borrowing. No action needed.
- **`ButtonGroup`, Material's button groups.** `standard` (the default)
  hugs its buttons, with Material's space between them, and widens the one
  pressed; `connected` spans its surface, 2px apart, its inner corners
  following the size. Without `selectionMode` it is a toolbar (Tab to the
  first button, arrow keys between them); with it, a `ToggleButtonGroup` of
  `Button`s or `IconButton`s with `isToggle` and an `id`. It hands its
  `size` to the buttons in it. Registry item `button-group`.
- **`SegmentedButton` and `Segment`, Material's segmented buttons**, single
  or multiple select, with the check on a selected segment. Material no
  longer recommends them; the doc comment points to
  `<ButtonGroup variant="connected">`. Registry item `segmented-button`.
- **`SplitButton`, Material's split button**: a leading `Button` and a
  trailing one that opens the kit's `Menu`, in the elevated, filled, tonal
  and outlined styles and the five sizes. The trailing button takes its own
  name, `menuLabel`. Registry item `split-button`.
- **`FabMenu`, Material's FAB menu**: a FAB that opens two to six related
  actions above it and becomes their close button, in the primary,
  secondary and tertiary colour sets. A disclosure of buttons, as Material's
  accessibility page describes it; Escape closes it. Registry item
  `fab-menu`.
- **Date pickers: `DatePicker` and `DateRangePicker`**
  (`components/DatePicker.tsx`, registry item `date-picker`), Material 3's
  date pickers on React Aria's `DatePicker` and `DateRangePicker`. A
  segmented text field whose calendar button opens the picker, in Material's
  variants: docked (the default, a popover with month and year menus),
  modal (`layout="modal"`, with the year grid and the switch to input), full
  screen (`layout="fullscreen"`, with close and Save) and the modal date
  input (`defaultMode="input"`). `DateRangePicker` is full screen, its
  months in a vertical scroll that grows both ways from the months it
  shows, the month in view staying where it was whatever has the focus,
  with a date input of two fields. Each holds a
  draft that OK or Save commits, disabled while the constraints refuse it,
  and Cancel, Escape or a press outside drops.
  Values are `@internationalized/date` values. Deviations, in the doc
  comment: a typed date is React Aria's segments, where Material asks for
  free text formatted on Enter; the docked picker confirms with OK, as its
  anatomy draws.
- **Time picker: `TimePicker`** (`components/TimePicker.tsx`, registry item
  `time-picker`), Material 3's time picker: a modal dialog with a clock dial
  (12 or 24 hours, `orientation` vertical or horizontal) or typed hour and
  minute on React Aria's `TimeField`, an AM / PM radio group, Cancel / OK,
  opened from a text-field-shaped trigger. The value is an
  `@internationalized/date` `Time`. The dial is React Aria Components and
  pointer events; each number is a tab stop named "Hour 7 of 12".
- **Two style modules**: `components/date-picker-styles.ts` →
  `datePickerStyles` (the calendar) and `components/picker-dialog-styles.ts`
  → `pickerDialogStyles` (the pickers' dialog), registry items of their own.
  Their slot and variant names are API, as `fieldStyles`' are.
- **`fieldStyles` gains `kind: "segmented"`**, the date fields' container:
  a row of date segments whose label floats on focus or once a segment holds
  a value. The other kinds render as before.
- **Icons**: `ChevronLeftIcon`, `ChevronRightIcon`, `CalendarIcon`,
  `EditIcon`, `ScheduleIcon` and `KeyboardIcon` in `icons.tsx`.
- **A dependency: `@internationalized/date` (`^3.12.4`).** The pickers'
  files import its values (`CalendarDate`, `Time`) and its formatter, so the
  `date-picker` and `time-picker` items declare it and `npx shadcn add
  @ds/ds` installs it. A project on React Aria Components already has it in
  its tree, through `react-aria-components`; the install makes it a direct
  dependency, which no package manager may then leave unhoisted.

<!-- The Bars and navigation batch: Badges, Toolbars, Search. -->

- **`Badge`** (`components/Badge.tsx`, registry item `badge`), Material's
  badge: the small badge, a 6dp dot, and the large one, a 16dp count up to
  34dp wide that shows "999+" above `max` (999), both on `error` with
  `label-small` `on-error` text. `anchored` sets it on the top trailing
  corner of its positioned parent, the icon, at the spec's offsets, and it
  moves to the other corner in a right-to-left page. It is `aria-hidden`:
  `badgeAccessibleText(value, label?)` gives the words a host joins to its
  name ("3", "New notification"). Server-safe. Nothing to do; the update
  adds the file.
- **`Toolbar`** (`components/Toolbar.tsx`, registry item `toolbar`),
  Material's toolbar on React Aria's `Toolbar`: `variant="docked"` (64dp,
  the full width, square, `surface-container`) or `"floating"` (a 64dp pill
  at elevation 3), `color="standard"` or `"vibrant"` (`primary-container`),
  `orientation="vertical"`, and `fab` for a FAB 8dp after a floating one,
  drawn `secondary-container` or `tertiary-container`. The colours reach the
  kit's standard icon buttons and text buttons inside it by their slots. The
  `toolbar` role and the arrow keys are React Aria's; the toolbar is one
  stop in the tab order, where Material's table also allows Tab between
  its controls (a deviation, in its doc comment).
- **Search** (`components/Search.tsx`, registry item `search`), Material's
  search: `SearchBar`, React Aria's `SearchField` as a 56dp
  `surface-container-high` pill, named by its hint, emptied by Escape or
  its clear button; and `SearchView`, the bar that opens a dialog of
  suggestions and results (`SearchViewItem`, `SearchViewSection`) on
  `Autocomplete` and `ListBox`, filtered as one types, with a live region
  that says how many results it holds. `layout="docked"` or
  `"full-screen"`, `variant="divided"` (the baseline) or `"contained"`.
  Enter on a highlighted item calls `onAction`, on none `onSubmit`; Escape
  empties the field, then closes the view, and the focus returns to the bar.
- **`SearchIcon` and `ArrowBackIcon`** in `icons.tsx`, for the search bar
  and the search view's back button.

<!-- /The Bars and navigation batch. -->

## [0.4.0] — 2026-10-14

What the kit's first two installs of 0.3.0 asked of it. Three entries need an
act of a project and say **Action needed**; the others need none.

Then what a board built on the kit and three DESIGN.md files written
elsewhere asked of it: the focus ring's gap, a table's edge and last line,
the theme's colour scheme and scroll bars, a family per type role, and a
DESIGN.md in the format's own words. They are the first entries of each
group below. Four say **Action needed**.

Then three things settled before this release: the icon button's default
colour style, which is this release's break and the first entry below; the
scroll bar's opt-out and a table's closing line, said as they work; and how
a project gives Claude a design system of its own.

### Changed

- **Breaking: an `IconButton` that names no colour style is filled,
  Material's default. Action needed: state `variant="standard"` on each icon
  button that named none.** Before: the default `variant` was `standard`, a
  gap named in 0.3.0. Now: it is `filled`, as Material's specs page gives it
  ("Color: Filled (default), tonal, outlined, standard"). What you see at
  the update without an edit: every `<IconButton>` with no `variant` gains a
  `primary` container and an `on-primary` icon. A toggle (`isToggle`) that
  named none moves too, in Material's two states for a filled toggle: not
  selected, it gains a `surface-container` container under an
  `on-surface-variant` icon; selected, the `primary` one. So does an
  `isContained` button that named none: it goes from the
  `surface-container-lowest` container to the filled one. A button that names its `variant` does not move, and
  neither does the kit's own: `SideSheet`'s close button now says `standard`.
  To do, in one pass, to keep every screen as it is: list the icon buttons
  that name no colour style, and write `variant="standard"` on each.

  ```bash
  rg -U --pcre2 -n '<IconButton\b(?![^>]*\bvariant=)' src
  ```

  Run on the kit's own files it listed its 27 unsaid buttons, the example in
  a doc comment, and nothing else.
  Read each hit: a `>` inside a prop that comes before `variant=` (an arrow
  function) lists a button that does name one. It does not find a button
  imported under another name, nor one whose props are spread from an object
  (`<IconButton {...props} />` is listed, and the object may hold the
  `variant`). Without ripgrep, `grep -rn "<IconButton" src` lists every
  icon button, to read by hand. A button you want filled needs nothing.
- **The focus ring's gap shows the ground under it. Action needed if you
  painted the gap yourself.** Before: `focusRing` drew its ring as a box
  shadow and painted the 2px gap in the page's `background`, so a focused
  control on anything else (a card, a table, a sheet) showed a band of page
  ground between itself and its ring, and forced-colours mode dropped the
  ring. Now: the ring is an outline, 3px of `ring` 2px away, as before, and
  the gap is not painted: it shows whatever the control stands on, in both
  schemes. What you see at the update: the band is gone on every surface that
  is not the page's ground, and nothing moves on the page's ground. To do:
  if you hid the band with a gap colour of your own
  (`focus-visible:ring-offset-<role>` on a kit control), remove it: it does
  nothing now. If you wrote the kit's ring by hand, write
  `outline-none outline-3 outline-offset-2 outline-ring focus-visible:outline-solid`
  or extend `focusRing`. An ancestor that clips cuts an outline as it cut the
  shadow: a part that fills such a box draws its ring inside with
  `-outline-offset-2`, as a table's header, rows and cells do. Four rings are the components' own
  and did not change: the fields' (`field-styles.ts`), and the three of the
  colour picker (`ColorField`, `ColorPicker`, `ColorArea`).
- **A slider's thumb shows a focus ring.** Before: none drew. The thumb's
  ring was keyed on the thumb's own focus, and the focus is on the input
  hidden inside it, so a keyboard user saw nothing on a focused slider. Now:
  on keyboard focus the thumb draws 2px of `ring`, 2px away, an outline with
  its gap unpainted like the kit's. What you see at the update: a ring
  around the thumb when you Tab to a slider, where there was none. Nothing
  to do.
- **The generated theme declares its colour scheme and gives scroll bars the
  theme's colours. Action needed: regenerate, and look at your native
  controls.** Before: a generated `theme.css` never told the browser which
  scheme the page is in, so what the browser draws itself stayed light on a
  dark page: a white scroll bar, a native select's list, a date field's
  picker. Now: each scheme block declares `color-scheme` (`light` under
  `:root`, `dark` under `.dark` or under the system's query) and
  `scrollbar-color: var(--md-sys-color-outline) transparent`, a thumb in
  `outline` on a lane that shows the ground. A `.dark` on a subtree follows.
  What you see once you regenerate: scroll bars, native selects, date and
  time fields, native checkboxes and the autofill ground are drawn in the
  page's scheme, and scroll bars in the theme's colours. Colours only: the
  kit sets no width and hides no bar at rest. To do: run the generator again
  (the two declarations are written by it, not by the update), then look at
  a page with a form and a scroller in both schemes.

  To keep what the browser drew before, write one rule of your own on the
  root, after the theme's import and outside any `@layer`:

  ```css
  :root,
  .dark {
    color-scheme: normal;
    scrollbar-color: auto;
  }
  ```

  With `--md3-dark-mode: system` the selector is `:root` alone. The rule goes
  on the root because the page's own scroll bar and its canvas read the root
  element: the same two declarations on `<body>` reach what is inside the
  body and not the page's bar, which keeps the theme's thumb, nor the
  canvas, which stays dark under `.dark`. The catalog shows both and reads
  them back: `MD3/Foundations/Color scheme`, "The opt-out" and "On body
  alone".

  **If you style your scroll bars with `::-webkit-scrollbar`**: once you
  regenerate, those rules stop applying, on every scroller. A browser that
  supports `scrollbar-color` ignores `::-webkit-scrollbar` rules wherever
  `scrollbar-color` is not `auto`, and the theme now sets it on the root,
  from where it is inherited. To do, one of three: write the rule above;
  or write `scrollbar-color: auto` on each scroller you style; or move your
  colours to `scrollbar-color`, which wins over the theme's on the element
  that writes it. The generated `theme.css` says the same in its head
  comment.
- **A type role takes the family your DESIGN.md writes on it. Action needed:
  regenerate your theme after the update.** Before: the theme had two
  families, one per face (the family of `display-large` for display,
  headline and title; the family of `body-large` for body and label), and a
  different family on any other role was listed as not applied. Now: each
  of the 15 roles has a family of its own, as Material's tokens do
  (`--md-sys-typescale-<role>-font`, and the utility `font-<role>`). A role
  your DESIGN.md writes no family on keeps its face's, so a DESIGN.md with
  one family per face draws what it drew. A role it writes another family on
  takes it: running text in a reading face and the labels in a squared one
  is `body-large` with the first and the three `label-*` roles with the
  second. Each family is a hook (`--font-<name>`) and one more font your
  project loads; the theme loads none. The "one family, not applied"
  warning is gone, and `DESIGN.resolved.md` shows the family applied on
  every role. To do: run the generator again after the update. The update
  brings a `theme.v4.css` with the new declarations at the kit's own values,
  as every update does; until you regenerate, your faces are the kit's. If
  your DESIGN.md wrote a family on a role that was dropped until now, it is
  applied from then on: load that font, or take the family off the role.
- **The text a component writes is in its role's family. Action needed if
  your page's font is not your theme's plain face.** Before: the type
  primitives (`Title`, `Body`, `Label`…) set a face, and a component that
  wrote a `text-<role>` itself set none: a table's header and cells, a
  field's input, label and supporting text, a checkbox's, a radio's and a
  switch's label, their groups' labels, a chip group's label, a slider's
  label, a progress indicator's, a disclosure's header and panel, an image
  field's texts, a snackbar's, a combo box's list. Those inherited the
  page's font. Now: each is written with its role's `font-<role>`, so a role
  is one family in a page. What you see: where your page's font is your
  plain face, the body and label roles do not move, and the titles a
  component writes (a checkbox, radio or chip group's label, an image
  field's label, a disclosure's header) change to your brand face where it
  differs. Where your page's font is neither face, all of the texts above
  change from the page's font to their role's. To do, if that is not what
  you want: write the family you want on those roles in DESIGN.md and
  regenerate, or fill the face's hook (`--font-<name>`) with your page's
  font. Under the Editorial preset the catalog shows it: those titles are
  now in the preset's serif.
- **A `Table` clips at its own edge.** Before: a control whose touch target
  reaches past its row (an `xsmall` icon button in a dense row reaches 4dp
  under it) made the table's content taller than the table, so a box that
  scrolled the table sideways scrolled upright too and showed an upright
  bar beside rows that fit. Now: the `<table>` is `overflow-clip`. The
  button keeps its 48dp target everywhere but under the last row, where it
  ends at the table's edge. Nothing to do; a wrapper you clipped for this
  can go. A column header now draws its focus ring inside, as rows and cells
  did.
- **A DESIGN.md in the format's own words generates, where it was refused.**
  Before: a file with no `scheme` or no `colors.seed` was refused, though
  both are the kit's keys and the format has neither, and the format's short
  sizes (`title-md`, `rounded.sm`) were ignored. Now, in the command and on
  the catalog's "Your theme" page alike: with no `scheme`, it is read from
  the file's ground (`colors.background`, else `colors.surface`: light when
  its tone is 50 or more); with no `seed`, from `colors.primary`. Each is
  listed as a warning of a new kind, **assumed**, naming the token it was
  read from and the line to write. The type sizes `-lg`, `-md`, `-sm` and
  the corners `xs`, `sm`, `md`, `lg`, `xl` are read as Material's names,
  silently; where a file writes both, Material's is read and the short one
  is listed. Still refused, in the same words: a file with no `scheme` and
  no ground, one with no `seed` and no `primary`, and a `scheme` that is
  neither `light` nor `dark`. Nothing to do: a DESIGN.md that writes
  `scheme` and `seed` generates what it generated. If yours used
  `rounded.sm` or `title-md` as names of its own and counted on them being
  ignored, they are now read.

- **`@ds/ds` writes nothing into your entry CSS. Action needed if stock
  shadcn components rely on the bridge.** Before: the item carried the shadcn
  bridge as `cssVars`, so every install and every update rewrote the entry
  CSS in three places (a `:root` and a `.dark` block of 20 variables at the
  end of the file, 19 lines such as `--ring: var(--ring);` inside your
  `@theme`, four `--radius-*` lines) and a project put the file back by hand
  each time. Now: no variable, no `@import`, at an install or an update. The
  bridge is the file `<ui>/ds/tokens/bridge-shadcn.css`. To do, once: delete
  the three blocks an earlier install wrote, and, if the project has stock
  shadcn components, import the bridge after `theme.css`:

  ```css
  @import "./components/ui/ds/tokens/theme.css";
  @import "./components/ui/ds/tokens/bridge-shadcn.css";
  @import "./components/ui/ds/tokens/theme.v4.css";
  ```

  A project with no stock shadcn component deletes the blocks and imports
  nothing. `@ds/theme` and `@ds/base`, asked for by name, still write the
  bridge. `npm run registry:check-install` refuses a registry where `ds`, or
  anything an update names, carries or reaches `cssVars` or `css`.
- **`@ds/preset-editorial` depends on the theme files (`@ds/tokens`), no
  longer on `@ds/theme`.** An update names the preset beside `@ds/ds`, and
  `@ds/theme` is an item that writes the bridge into a project's CSS. Nothing
  to do: the preset's file is the same, and `tw-animate-css` still comes with
  `@ds/ds`.
- **The update is the command the check prints, with every item you hold.
  Action needed: update with it.** `@ds/ds` does not bring the three adapters
  or the Editorial preset, so `npx shadcn add @ds/ds --overwrite -y` alone
  left an installed adapter at the old release, which the check then listed
  as changed. `node <ui>/ds/changed.mjs` now ends on the command for what the
  project holds, such as
  `npx shadcn add @ds/ds @ds/next-adapter @ds/react-hook-form-adapter --overwrite -y`.
  Run that one for this update too: it is what brings each adapter's record
  (below). The README and the `ds-theme` and `ds-build` skills say the same.
- **The update check names what is not there, and exits 1 for a file missing
  from what you hold.** Before: "N recorded file(s) are not here, removed or
  never installed: not listed", exit 0, and 4 after any whole install. Now:
  - an optional item of which nothing is in your tree is said once, in one
    line (`Not installed, and no finding: …`), and is no finding;
  - a file of the whole install, or of an optional item you hold, that is
    not there is listed under a new group, `missing`, and the check exits 1.
    A script that read exit 1 as "a file was edited" now also meets a deleted
    file; a project that deleted a kit file on purpose sees it listed, and
    the update brings it back;
  - an optional item you hold at another release than the whole install is
    named under `behind`, with its version, and is not listed as `changed`
    unless you edited it. `behind` does not change the exit code;
  - `--missing` names every recorded file that is not there, with its item
    and whether you hold it; an option the check does not know exits 2.
- **`RELEASE.json` gains a key, `optional`**: the items `@ds/ds` does not
  bring, each with its files. `version`, `kit` and `project` are as they
  were. A `changed.mjs` of this release still answers on a record without the
  key (a copy at 0.3.0 that adds `@ds/changed` alone): it counts the files
  not found as before, and `--missing` names them.
- **The type primitives draw each role's weight from the theme.** `Label`,
  `Title`, `Body`, `Headline` and `Display` wrote a weight class beside the
  role (`font-medium`, `font-regular`), which won over the theme's. They
  write none now. What a screen draws without an edit of it:
  - **under Material's weights, nothing moves**: the catalog's pictures of
    the primitives and of `Tag` are the same, byte for byte;
  - **where a `DESIGN.md` sets the weight of a label, `title-medium` or
    `title-small`**, every primitive of that role, and every kit component
    that draws text through one (`Tag`, `Button`, `Chip`, `Tabs`, the
    navigation labels, …), now draws that weight. Before, they drew 500
    whatever the theme said, and a role class written raw drew the theme's.
    A project that had worked around it sees its labels change weight at the
    update: under the Editorial preset they go from 500 to 600.
  The active label of `BottomNavigation` and `NavigationDrawer` keeps
  `font-bold`: it is Material's prominent weight.
- **Every `text-<role>` class sets a weight, and a `DESIGN.md` can give any
  role one. Action needed if you generated a theme of your own: regenerate
  it.** `tokens/theme.v4.css` had a weight token for five roles (the labels,
  `title-medium`, `title-small`). It has one for all fifteen now: the ten
  others (`display-*`, `headline-*`, `body-*`, `title-large`) are 400, the
  weight they already drew. This reverses a limit the kit had recorded on
  purpose, so read both sides:
  - a `fontWeight` on any role in a `DESIGN.md` is applied. Before, on those
    ten it was not, and was listed as a warning;
  - `text-display-large`, `text-headline-*`, `text-body-*` and
    `text-title-large` used to set no weight, so the text inherited its
    parent's. They now set their role's. **Text in one of those classes
    inside a heavier parent (a `font-semibold` on a wrapper, a `<strong>`, a
    `<th>`) used to draw the parent's weight and now draws 400.** Put the
    weight class on the element that carries the role class (`font-semibold
    text-body-medium`): a weight written on the same element still wins;
  - the template is what a generated theme is written from. Until
    `npx tsx <ui>/ds/tokens/generate-theme.mjs DESIGN.md --out theme` is run
    again, a project's own `theme/theme.v4.css` has no token for those ten
    roles, and a primitive of one of them, which no longer writes
    `font-regular`, inherits its parent's weight.
- **The three skills' descriptions open with when to load each**, in the
  words a session has in mind: the project's design system, Material 3, the
  `ds` folder, `DESIGN.md` and the theme. Before, they spoke of "the MD3
  kit", and across 27 sessions in three projects no session loaded
  `ds-build` or `ds-theme` on its own. `npm run registry:check-install`
  holds each to opening with "Use when" and to 1024 characters. The update
  rewrites the three `SKILL.md`; nothing to do.
- **The install's closing message names the release it took** ("MD3 kit
  0.3.0, under `<ui>/ds/`"), gives the four imports of a first install with
  `tw-animate-css` among them, says an update keeps its lines, and names the
  bridge import. Before, it said the theme "is not written into your CSS"
  after writing the bridge there.
- **A generated `theme.css` opens on a header that names only what a project
  has**: the kit's generator and `DESIGN.md`. Before, it named
  `npm run theme:resolve` and `tokens/resolved.json`, which are this
  repository's. A theme of your own shows that one comment as a diff the
  next time you generate it.
- **The README says what an install and an update ask of a project** ("What
  an install and an update ask of your project"), each with the line to
  write: where the skills land in a monorepo and what the root's
  instructions say, the `@source not` lines for a project that scans its
  source folder, the ESLint and `.prettierignore` lines, the update command
  with the adapters, how to read the release before an install, the import
  path worked for an entry CSS two folders away, and that the install runs
  the host's install scripts. It also says what the CLI's own dependency
  step was seen to do to a project's `package.json` (a range that was there
  rewritten to the latest, the kit's two `0.4.0` pins written with a caret)
  and what to put back: that step is the registry's and no item changes it.
  The `ds-theme` skill says the scan exclusions and the linter.
- **Only a release publishes.** Before: every merge to `main` that passed the
  checks published the catalog and the registry, so the registry could serve
  what was under `[Unreleased]` under the number of the last release. Now:
  every pull request and every push to `main` is still checked whole, and
  `pages.yml` deploys only when a push moved the version in all five places a
  release writes it (`package.json`, `package-lock.json`, every item's
  `meta.version` in `registry.json`, `RELEASE.json`, the CHANGELOG's newest
  heading). Any other merge publishes nothing and the previous site stays.
  Started by hand, the workflow publishes the last release again, and nothing
  once `main` has moved past it. Nothing to do in a project: what
  `/r/{name}.json` serves is now always a release. See the README,
  "Publishing this repository".

### Added

- **`<Table showLastRowDivider={false}>`**: the table's closing line is not
  drawn, for a table that closes with an edge of your own (a frame, a
  card's border). It is the line under the last row of the table: the
  footer's row when a `TableFooter` follows, otherwise the body's last row.
  The line between the body and a footer stays, since it separates the
  total from the data, and so does the header's. Default `true`: nothing
  changes until you say it. A `last:border-b-0` on each `Row` can go.
- **The README says how a project gives Claude a design system of its own**
  ("Your project's design system in Claude"), and the `ds-theme` skill says
  the agent's half. It is built from your own repository, with your look and
  the kit version you hold, and updated when you choose: the look goes from
  `DESIGN.md` to the generated theme to the design system, never back. For
  creating and updating it, both link Anthropic's own page and restate no
  step of it. The kit publishes no design system for others to build on and
  ships nothing that produces one: a shared one would tie every project to
  the kit's updates and would wear the kit's neutral look. Nothing to do;
  the update rewrites `ds-theme`'s `SKILL.md`.
- **`font-<role>` utilities**, one per type role (`font-title-small`,
  `font-label-large`), and their variables
  `--md-sys-typescale-<role>-font`. Write one beside a raw `text-<role>` to
  draw it in the role's family; the primitives and the components do. They
  are registered in `twMergeConfig`, so a `font-mono` of yours still wins
  over one.
- **Catalog pages**: `MD3/Foundations/Focus ring` (the ring on two grounds,
  enlarged, and read after Tab), `MD3/Foundations/Color scheme` (native
  controls and a scroller, on the page and in a `.dark` box, then "The
  opt-out" and "On body alone", each with what the root computes),
  `MD3/Foundations/Typography` "Family from the theme" and "Family in
  components", and on `MD3/Containment/Table`, "Dense in a scroller",
  "Last row divider off" and "Last row divider off, with a footer".
- **A record for each item the whole install does not bring**:
  `<ui>/ds/releases/<item>.json`, carried by `@ds/next-adapter`,
  `@ds/react-router-adapter`, `@ds/react-hook-form-adapter` and
  `@ds/preset-editorial`, each for itself: the item's name, its version and
  its file's digests. It is how the update check knows that a project holds
  the item and which release its file is from. An adapter installed at 0.3.0
  has none until it is updated: if its file differs from the whole install's
  release, the check lists it as `changed` and says it may be behind.
- **`MD3/Foundations/Typography`, "Weight from the theme"**: every primitive
  beside its raw role class, as the theme stands and under a theme that sets
  every weight to 700, and a `Tag`. Its test reads the computed weights.

## [0.3.0] — 2026-10-11

### Changed

Each of these changes what a screen draws without an edit of it. They are the
review of `Tooltip` and `Card` against Material's four pages for each.

- **`Tooltip` draws no arrow unless asked.** Material's tooltip has none.
  Before: every tooltip drew an 8 pixel arrow pointing at its trigger. Now:
  none, and `showArrow` draws it.
- **A rich `Tooltip` opens below its trigger, from the trigger's start edge**
  (`placement="bottom start"`), Material's default for a rich tooltip. Before:
  above, centred (`"top"`). A plain tooltip stays above, centred. Pass
  `placement` to choose.
- **A plain `Tooltip` sits 4 pixels from its trigger**, Material's distance to
  a trigger with a visible boundary. Before: 8. A rich tooltip stays at 8.
  Pass `offset` to choose (8 for a trigger with no boundary, such as text).
- **A rich `Tooltip` is drawn with Material's values.** Corner: 12dp
  (`rounded-shape-medium`), before 4dp (`rounded-shape-extra-small`).
  Padding: 12 top, 8 bottom, 16 left and right, before 16 all round. Headline:
  `on-surface-variant`, before `on-surface`. Supporting text: `body-medium`
  (14/20), before `body-small` (12/16).
- **A plain `Tooltip` has no shadow.** Material gives it no elevation. Before:
  `shadow-elevation-2`, which stays on the rich tooltip, where Material has it.
- **A rich `Tooltip` draws its children after its headline and supporting
  text.** Before: children replaced both. A plain tooltip handed children that
  are not a string now sets them in `body-small` too (before: 14 pixels).
- **`Card`'s corner is 12dp** (`rounded-shape-medium`), Material's
  measurement. Before: 16dp (`rounded-shape-large`).
- **A dragged `Card` (`isDragged`) follows Material's dragged state**: level 4
  for an elevated card and level 3 for a filled or an outlined one, with the
  16 % state layer. Before: level 4 for all three, scaled to 105 %, and no
  state layer.
- **`Card`'s parts are named `data-slot="card-content"`, `card-media`,
  `card-header`, `card-headline`, `card-supporting-text`, `card-actions`**, and
  `Tooltip`'s `tooltip-content`, `tooltip-headline`,
  `tooltip-supporting-text`, `tooltip-arrow`. Before: no `data-slot` on them.
  Type primitives inside them no longer read `data-slot="typography"`.

The next are the review of `IconButton` against Material's four pages.

- **A `filled` or `tonal` `IconButton` draws its container.** Material's do.
  Before: transparent, with a `primary` or `secondary` icon, unless
  `isContained` was passed too. Now: `primary` with an `on-primary` icon, and
  `secondary-container` with an `on-secondary-container` icon. Pass
  `isContained={false}` for the drawing of before.
- **An `outlined` `IconButton`'s outline is `outline-variant`**, Material's.
  Before: `outline`. It is 2 pixels on `large` and 3 on `xlarge`.
- **A toggle `IconButton` takes Material's colours for each state.** Filled:
  `surface-container` with an `on-surface-variant` icon unselected (before:
  `primary` in both states), `primary` selected. Tonal: `secondary` with an
  `on-secondary` icon selected (before: `secondary-container` in both
  states). Outlined: `inverse-surface` with an `inverse-on-surface` icon and
  no outline selected (before: unchanged from unselected). Standard: as
  before, `primary` selected.
- **A disabled `IconButton` is Material's**: the icon `on-surface` at 38 %,
  and a drawn container `on-surface` at 10 %. Before: the whole button, in
  its own colours, at 38 %.
- **A `small` or `xsmall` `IconButton` answers over 48 by 48 pixels**,
  Material's target, through a centred invisible area: 4 pixels beyond the
  edge of a `small` button (the default, 40 pixels), 8 beyond an `xsmall`
  one. Before: the drawn box. Nothing is drawn differently; a pointer just
  outside the button now presses it, and where two targets overlap the later
  button in the document answers. The root no longer clips its content
  (`overflow-hidden` is gone), and an ancestor that clips cuts the target.
- **`IconButton`'s icon sits in a `<span data-slot="icon-button-icon">`**,
  which carries its colour. Before: the colour class was on the icon itself.
- **`Table`'s sort arrow sits in a `<span data-slot="table-sort-icon">`**, and
  the column's content is `data-slot="table-column-content"`. Before: no
  `data-slot` on them.
- **A `Cell` under a `Column` with `align` takes that alignment** when it
  says none itself, as `Column`'s comment always said. Before: such a cell
  stayed at the start. A cell that says `align` is unchanged.
- **`Cell` refuses `render` in its type.** `CellProps` no longer offers React
  Aria's `render`: `Cell` places its own element, and a caller's `render` was
  dropped in silence. Before: accepted, and ignored. A caller that passed one
  now fails its typecheck and loses nothing it had.
- **`Tooltip`'s `onOpenChange` doc comment says what calls it**: the pointer
  coming onto a standalone tooltip, leaving it, and the page scrolling under
  it. It said Escape, which a standalone tooltip is never told of. No
  behaviour changes.

The rest are the kit's own: its names, its theme files, its generator and
its documents.

- **The kit says what it is, which components are its own, and one thing
  about change.** Three statements, each in the one file that owns it, the
  others pointing there. No component's behaviour or look changes.
  - **What it is** (README, "What this kit is"): Material 3's implementation.
    One kit per design system: another design system would be a kit of its
    own beside this one, in the same repository and registry, with its own
    components, tokens and spec. Nothing is built for one.
  - **Which components are its own** (same section): those Material 3's
    specification describes, and a closed group of ten it ships that Material
    does not describe: `Table`, `Tag`, `Avatar`, `Disclosure`,
    `PreviewTrigger`, `NumberField`, `PhoneField`, `ImageField`, `EmptyState`,
    and `ColorPicker` with `ColorArea`, `ColorField`, `ColorSlider` and
    `ColorSwatch`. A component joins or leaves the group only on the
    repository owner's decision. A part that is neither Material's nor the
    group's is a project's, written beside the kit. Each member's doc comment
    now says "Material 3 does not describe this component.", and every other
    component file cites its page of m3.material.io (twelve gained the
    citation: `Button`, `IconButton`, `Card`, `Menu`, `Tooltip`,
    `DialogContent`, `Modal`, `ModalDialog`, `ListItem`, `GridList`, `Slider`,
    `SideSheet`). `scripts/check-components.mjs`, run by
    `npm run registry:check-install`, refuses a list and files that differ and
    a component file that says neither.
  - **What a project may change** (the `ds-build` skill, "What a project may
    change"): an edit of a kit file is allowed, priced and rarely needed. An
    update overwrites every kit file that differs, and the project puts its
    edit back by hand. This replaces two sentences that pulled apart: "the
    code is yours to edit" in the README, and "nothing: compose, wrap" with
    "a fork at the project's cost" in the skill. The three layers stay, as
    what an update promises each. **Nothing to do in a project**: an update
    brings the three skills with the new text.

- **The generator writes one value per declaration.** What
  `tokens/design-md.mjs` copies from a DESIGN.md into `theme.css` and
  `theme.v4.css` is one value of the kind its place takes, so a file can no
  longer end a declaration and add a property, a rule, an `@import` or a
  `url()` to a project's theme. A family name is written as one CSS string
  (`"` and `\` escaped), and a fallback that is not plain words is quoted too:
  `Source Sans 3` behind a comma is now `"Source Sans 3"`. **Refused from now
  on**, with the token named and what the kit reads there: a `fontSize` that
  is not a length (`16`, `calc(…)`, `clamp(…)`: write `16px`), a `lineHeight`
  that is not a length or a number, a `letterSpacing` that is not a length or
  `0`, a `fontWeight` that is not 1 to 1000, `normal` or `bold` (`bolder`), a
  `rounded` step that is not a length or `0`, an easing that is not a keyword,
  `cubic-bezier()`, `steps()` or `linear()` (no `var()`), an elevation holding
  anything but lengths, colours, keywords, `var()`, the math functions and the
  colour functions, and a `fontFamily` that is a list, spans lines, has an
  empty name between commas or names no family. A theme generated from a file
  the kit accepted with valid CSS values is byte for byte the same.

- **The namespace is `@ds`, the all-in-one item is `ds`, and the files land
  under `<ui>/ds/`** (were `@md3`, `md3`, `<ui>/md3/`). **Action required**
  for an existing install: the README's "Coming from `@md3`" has the three
  steps. Every other item keeps its name, and so do the `--md-sys-*`
  variables.
- **The three skills are `ds-theme`, `ds-build` and `ds-spec`**: their
  folders under `skills/`, the `name` a project's agent loads them by, and
  where they land (`.claude/skills/ds-theme/`, `ds-build/`, `ds-spec/`). The
  items stay `theme-skill`, `build-skill` and `spec-skill`, the command stays
  `md3` and its script `md3.mjs`; the spec cache is `~/.cache/ds-spec`. No
  release carried the skills under another name, so there is nothing to
  migrate.
- **The kit's home is `french-tech-homies/design-system`**: the registry is
  served from `https://french-tech-homies.github.io/design-system/r/{name}.json`
  with the catalog at the site root. The two earlier addresses are retired.
  Every item's `meta.kit` now names that repository.
- `scripts/check-registry-version.mjs` takes the built registry's folder as
  its argument, in place of a path written into it.
- `tokens/resolved.json`'s `$schema` is `md3-kit/resolved-tokens/v1`.

- **`md3`, `theme` and `base` no longer write the palette into your CSS.
  Action needed.** They used to write the 49 `--md-sys-color-*` roles into
  `:root` / `.dark`, and the whole `@theme inline` mapping, the `@utility`
  rules, the ambient `color` and the `@custom-variant dark` line into the
  entry CSS. They now write only the shadcn bridge (19 variables, each a
  `var(--md-sys-color-*)` reference, and `--radius`) and
  `@import "tw-animate-css"`. The theme travels as files (`@md3/tokens`,
  above) that the entry CSS imports:

  ```css
  @import "tailwindcss";
  @import "./components/ui/md3/tokens/theme.css";
  @import "./components/ui/md3/tokens/theme.v4.css";
  ```

  Why: inline blocks come after every `@import`, so they silently beat a theme
  a project generated from its own DESIGN.md, and every re-add by name put the
  kit's default back over it. Now no item targets a project's theme, and it
  survives every update.
  - **A fresh install is unthemed until those two imports are written.** The
    CLI prints them after `add @md3/md3`; the `ds-theme` skill writes them.
    In class mode, hold `@custom-variant dark (&:where(.dark, .dark *));`
    yourself.
  - **An existing install keeps its inline blocks**, and they override the
    imported files. Delete the `--md-sys-*` declarations from `:root` and
    `.dark` and the kit's `@theme inline` block and `@utility` rules from the
    entry CSS, then add the two imports.
  - The registry's `theme` item named `--font-inter` without defining it (it
    took the first `:root` block of `theme.css` only). `theme.css` now
    arrives whole, with the hook.
- **README, _Taking an update_, corrected: a plain re-add does not update.**
  It said that re-adding updates every file you never touched. It does not:
  the CLI keeps no record of what it installed, so any file that differs —
  changed by the kit or edited by you — raises a prompt defaulting to No,
  even under `-y`, and unattended the run stops at the first one having
  written nothing. The update path is now `shadcn add @md3/md3 --overwrite
  -y` from a clean tree, then `git diff`, with forks put back by hand. The
  `ds-theme` and `ds-build` skills tell the same path.
- **The DESIGN.md contract moved out of the README** into
  `skills/ds-theme/design-md.md`, so it travels with the install. The README
  keeps the heading, a summary and the kit's own commands.
- **`skills/ds-spec/SKILL.md` no longer names this repository**: the command
  is `node .claude/skills/ds-spec/md3.mjs`, and `md3 check` is described
  against a version file of the project's own.
- **The default palette is a neutral slate, no longer pipao's.** The theme the
  kit ships — `tokens/theme.css`, carried by the registry's `tokens` item —
  used to be pipao's own: an indigo primary
  (`hsl(237 26% 45%)`), a green secondary and a teal tertiary. It is now
  generated from the kit's own `DESIGN.md` (new, at the kit's root): a
  blue-grey primary (`#505f76` light, `#b7c8e1` dark), a grey secondary and a
  warm grey tertiary, every role derived from three key colours. **If you
  import the kit's `tokens/theme.css` and re-add `@md3/tokens`, `@md3/theme`,
  `@md3/base` or `@md3/md3`, or copy the file again, every `--md-sys-color-*`
  value changes.** To keep
  the palette you have, or to set your own, write it in a `DESIGN.md` of your
  project and generate the theme into your own folder —
  `tsx tokens/generate-theme.mjs <your DESIGN.md> --out <dir>` — then import
  `theme.css` and `theme.v4.css` from there, not from the kit's `tokens/`.
  The old palette as a DESIGN.md is `seed: "#4d518a"`, `secondary-key:
  "#3d6c3d"`, `tertiary-key: "#006e7a"`, with `on-primary-container:
  "#11144b"`, `on-secondary-container: "#002105"`, `on-tertiary-container:
  "#001f24"` and `on-error-container: "#420002"` written under `scheme:
  light`. The four `on-*-container` roles are no longer written by hand in
  the default, so they are the derived ones. Nothing else moved: the type
  scale, the corners, elevation, motion and state values are the same, and
  the typeface is still Inter through the `--font-inter` hook. That is the
  kit's file choosing Inter on each type role; a DESIGN.md that writes no
  `typography` gets Material's baseline from the generator, which is Roboto.
  `skills/ds-theme/design-md.md`.
- **`npm run theme:generate` and `npm run design:lint` read the kit's own
  `DESIGN.md`**, not the one at the root of the repository the kit sits in. A
  project passes its file and `--out` to `tokens/generate-theme.mjs`.

- **The theme is generated from a project's `DESIGN.md`.**
  `npm run theme:generate` now reads a DESIGN.md (Google Labs' format,
  `@google/design.md` 0.4.0) and writes `tokens/theme.css` whole, the type,
  corner and typeface declarations of `tokens/theme.v4.css`, and
  `tokens/DESIGN.resolved.md` — the complete file, for agents. Colours come
  from key colours (`seed`, `secondary-key`, `tertiary-key`, …); any role the
  file writes wins in the scheme its `scheme:` key names, and the other scheme
  is derived. This step on its own left the bundled theme's values as they
  were; the default palette then changed, as "The default palette is a neutral
  slate" above says, and the bundled theme no longer comes from pipao's file.
  The derivation is `tokens/design-md.mjs`; `@material/material-color-utilities`,
  `yaml`, `tsx` and `@google/design.md` are now `devDependencies` instead of an
  install-by-hand peer. README → _The theme comes from DESIGN.md_.

- **A DESIGN.md's body carries elevation, motion and state, and says how dark
  is switched.** The generator reads the `:root` rule of the first `css` block
  under `## Reference CSS`: the five `--md-sys-elevation-*`, the four
  `--md-sys-state-*-state-layer-opacity`, the six `--md-sys-motion-easing-*`
  and the twelve `--md3-duration-*`, under the theme's own names, and sets
  them in `tokens/theme.v4.css`. A name the block leaves out gets the kit's
  own value; any other declaration is listed as a warning, and so is a
  heading with no `:root` rule the kit can read under it. `--md3-dark-mode`
  in the same rule is `class` (the default: dark under `.dark`, as before) or
  `system` (dark under `@media (prefers-color-scheme: dark)`); anything else
  is refused. This step left the bundled theme's 27 values and its `.dark`
  switch as they were, and they still are; the default palette then changed,
  as "The default palette is a neutral slate" above says, and the bundled
  theme no longer comes from pipao's file.
- **New warnings, the theme still written.** A written colour whose text pair
  falls under 4.5:1 (40 text-on-background pairs, checked when at least one
  side is written); a top-level front-matter key outside the format's own
  (`typographie:`). Warnings are also written to a `## Generator warnings`
  section of `tokens/DESIGN.resolved.md`, absent when there are none.
- **`tokens/DESIGN.resolved.md` carries the complete reference block** (the
  dark choice and the 27 values the theme was written with; in a generated
  `## Resolved reference CSS` section when the kit read no rule under the
  project's heading), and keeps a
  property the kit has no variable for on a known type role, so generating
  from it lists the same warnings.

- **`primitives/Typography.tsx` no longer hard-codes `text-on-surface`.**
  `Display` / `Headline` / `Title` / `Body` / `Label` asserted `on-surface` on
  every render, so a `Label` inside `bg-primary text-on-primary` came out
  on-surface — 2.57:1 under Material, 1.77:1 under the Editorial preset — and
  the pairing rule in `conventions.md` (a `bg-<role>` carries `text-on-<role>`)
  could not reach anything inside the container. Content color is now
  inherited. **If you forked `Typography.tsx`, take the `base: ""` and the
  `colorRole` variant together with the two `tokens/theme.css` lines** — the
  ambient is what keeps uncolored ancestors rendering `on-surface` in both
  schemes. Kit components that already passed `text-inherit` (`Chip`, `Tag`,
  `Tooltip`) can drop it; nothing else changes.
- **`components/BottomNavigation.tsx` is a `<nav>`, not React Aria `Tabs`.**
  A Material navigation bar takes you to another page; it does not swap a
  panel inside the current one. Built on `Tabs` + `TabList` with no
  `TabPanel`, every destination carried `role="tab"` and an
  `aria-controls="…-tabpanel-<id>"` pointing at an element that did not exist
  — an `aria-valid-attr-value` violation shipped to every consumer of the kit.
  It is now a `<nav>` around a list of React Aria `Link`s (items with `href`)
  or `Button`s, with `aria-current="page"` on the active one, so Tab moves
  between destinations and Space/Enter activates, exactly as the spec's
  keyboard table says.

  **The props changed.** `BottomNavigationProps` was `TabsProps & { items }`
  and is now `React.ComponentPropsWithoutRef<"nav">` plus `items`,
  `selectedKey`, `defaultSelectedKey` and `onSelectionChange`. Keys are
  `string` (the item `id`) rather than React Aria's `Key`, and
  `onSelectionChange` receives that key directly. Code that passed
  `selectedKey` / `defaultSelectedKey` / `onSelectionChange` — the whole of the
  documented surface — needs no change; anything relying on the rest of
  `TabsProps` (`orientation`, `disabledKeys`, `keyboardActivation`,
  `selectionMode`) does. The item slot's `data-slot` is
  `bottom-navigation-item`, was `bottom-navigation-tab`.

  The anatomy caught up with the spec in the same pass: the active destination
  gets the 64×32 pill indicator on `secondary-container` with an
  `on-secondary-container` icon, its label is `on-surface` at the prominent
  weight, inactive items stay `on-surface-variant`, and the state layer is
  painted inside the indicator. `NavigationItem` gained `activeIcon` (Material
  fills the active icon; the kit ships no icons, so the filled member of your
  set travels with the item) and `ariaLabel` (a more descriptive accessible
  name when the visible label is ambiguous). The bar labels its own landmark
  `aria-label="Primary"` unless you pass one.
- **`utils.ts` gained three tailwind-merge class groups** — `font-brand` /
  `font-plain` as font-family, `font-regular` as the font-weight it always was,
  and `state-opacity-*` as `opacity`. **If you forked `utils.ts`**, re-add them
  when you take `Typography` or a state layer: without the first two,
  tailwind-merge reads `font-regular` as a family and `font-regular font-brand`
  collapses to `font-brand`, dropping the weight.
- **`components/DialogContent.tsx`'s title slot dropped its `font-medium`.** It
  had no effect before — the primitive's `font-regular` was misread as a family,
  so both classes survived the merge and the later `.font-regular` won — and
  with the class groups above it would have turned every dialog title 500.
  Dialog titles stay at MD3's headline weight, 400.

### Removed

- **`theme:generate -- "<seed>"` printing a `theme.css` to stdout.** A
  DESIGN.md holding `scheme` and `colors.seed` is the same case. The script is
  not a registry item, so no installed copy carried it.

### Added

- **A project can name a mono face.** `typography.mono.fontFamily` in a
  DESIGN.md becomes a font hook in `theme.css`, the token
  `--md-sys-typescale-mono-font` in `theme.v4.css` and, through it, Tailwind's
  own `font-mono`, which the project writes where it wants the face (an
  identifier, a time, an amount). With none named the token is the system's
  monospace stack, what `font-mono` gave before, and no screen moves. No kit
  component uses it. With a face named, `code`, `kbd`, `samp` and `pre` follow
  it too, through Tailwind's base styles. A project that generated a theme of
  its own gets the token at its next `theme:generate`; until then its
  `font-mono` is Tailwind's default, as before. A project whose entry CSS
  already declares `--font-mono` reads what happens then in the README,
  _Type_: inside `@theme` the declaration read last wins, outside it the
  kit's line stands.
- **A check lists the kit files a project changed, before an update replaces
  them**: `node <ui>/ds/changed.mjs`, the item `@ds/changed`, which the whole
  install brings. It reads `<ui>/ds/RELEASE.json`, the record of the release
  a whole install was made from (new, carried by `@ds/ds` alone), lists what
  differs as `changed` or `whitespace`, writes nothing and merges nothing.
  Exit 0: nothing differs; 1: something is listed; 2: it cannot tell.
  Nothing is set aside: the CLI lands a `.ts` or `.tsx` file without the
  comment it opens with, so the record holds both forms of such a file
  (`index.ts`, `primitives/Typography.tsx`), and a comment a project puts at
  the top of any kit file (`// @ts-nocheck`) is listed like any edit. The
  record is committed, `checks.yml` fails when it is not what
  `npm run registry:build` writes, and the lifted build writes the same one. **A
  copy installed at 0.2.0 has no record**: the check says so in plain words,
  and that copy updates as before (overwrite, then `git diff`). It can get
  the check alone with `npx shadcn add @ds/changed`; the record comes with
  its first whole update. README, _Taking an update_.
- **A composed page in the catalog, `MD3/Composed page`**: a card for the one
  thing that waits for a person, over a dense table, drawn from the kit's own
  exports and nothing else. It is where this release's parts are seen
  together: `Card` at Material's corner and named by its headline, a rich
  `Tooltip` of rows on figures that are only read, `xsmall` icon buttons in
  40 pixel rows, columns aligned to the end, cut cells, the mono face, and
  `classNames` on named parts (`PartsRestyled`). Its keyboard path, through
  the card then the table, is asserted in `MD3/Interactions/Composed page`.
- **The `ds-build` skill says what a project's own component follows**:
  Material's pages for its measures where Material describes it, read with
  the `ds-spec` skill, and React Aria for its behaviour. It names Adobe's own
  React Aria skill with the command that installs it, and any page of the
  documentation as markdown without it. The kit ships nothing of Adobe's.
- **`Tooltip` takes corner placements**: `placement` is React Aria's own, a
  side or a side and where along it (`"bottom start"`, `"top end"`,
  `"right top"`). The side classes follow the side the tooltip landed on, so
  a flipped tooltip enters from the right side.
- **`Tooltip` takes `showArrow`, `offset` and `variant`**, and its types
  `TooltipProps` and `TooltipTriggerProps` are exported.
- **`Focusable` is exported** from `components/Tooltip.tsx` and the barrel,
  for a tooltip trigger that is no button. Its one child must take focus
  (`tabIndex={0}`) and carry a role.
- **A rich `Tooltip` takes any content that is only read**: a headline, a
  supporting text, then children such as rows of label and value. Nothing
  operated: Material's rich tooltip buttons and its persistent tooltip are
  gaps, named in the doc comment.
- **`Card`'s root takes what places it and names it**: `component` (`div`,
  `section`, `article`, `li`), `ref`, `id`, `role`, `style`, every `aria-*`
  and `data-*` attribute. It refuses event handlers and `tabIndex` at the
  type; the directly actionable card is a gap, named in the doc comment.
- **`Tooltip`, `Card` and `CardContent` take `classNames`**, classes for their
  named parts, keyed by the part's name. The doc comment of each lists them.
- **`IconButton` takes `size`**, Material's five: `xsmall` (32 pixels, 20
  pixel icon), `small` (40, 24; the default, and the size of before),
  `medium` (56, 24), `large` (96, 32) and `xlarge` (136, 40). The root says
  `data-size` and `data-variant`. Shapes, widths, the tooltip on hover and
  filled as the default colour style are gaps, named in the doc comment.
- **`Table` takes `density`**: `dense` draws 40 pixel rows under a 44 pixel
  header. The default stays 52 under 56. The root says `data-density`.
- **`Cell` takes `truncate`**: the text is cut to one line, and when it is
  really cut the whole of it shows in a rich `Tooltip` while the pointer
  rests on the cell or the keyboard is on it; it stays 1.5 seconds after the
  pointer leaves and while the pointer is on it, one cut cell's tooltip
  shows at a time, and Escape puts it away without clearing the selection. Give the column a width. The
  `table` registry item now depends on `tooltip`.
- **`Tooltip` takes `triggerRef`, `isOpen` and `onOpenChange`**, to show it
  with no `TooltipTrigger`, against an element the caller names.
- **`Column`, `Cell` and `IconButton` take `classNames`**: `columnContent` and
  `sortIcon`; `cellText`; `icon`.
- **`StateLayer` takes `className`**, and the colours `on-secondary` and
  `inverse-on-surface`.
- **A skill's frontmatter that does not parse is refused** by
  `npm run registry:check-install`: every `SKILL.md` opens with a block of
  strict YAML whose `name` is its folder and whose `description` is text.

- **The catalog shows a project its own theme.** The page `MD3/Your theme`
  takes what a project generated, `theme/theme.css` and `theme/theme.v4.css`
  together or its `DESIGN.md` alone (generated in the browser by
  `tokens/design-md.mjs`, warnings shown), and every story draws under it, in
  light and in dark, across stories and reloads. The toolbar's **Preset** has
  a third value for it, "Your theme (handed)"; Preset → Material shows the
  default again and "Forget this theme" drops it. Nothing is uploaded: the
  theme is read in the browser and kept in its `localStorage`. A handed file
  is never inserted into the page: only custom properties under the theme's
  own names are set, one by one, and a value naming an address is left out and
  listed, so a file cannot make a request or restyle the catalog. Fonts are
  not fetched, and a handed theme obeys the toolbar's Theme switch whatever
  its dark mode. A stylesheet handed alone, a file that is not a theme and a
  DESIGN.md the generator refuses are refused in words that say what to hand.
  What the catalog compiles by default is unchanged, byte for byte.
  `tokens/design-md.d.mts` types the generator for the catalog's TypeScript;
  it is no registry file.
- **The lift: one command writes the kit's own repository.** `npm run lift --
  <folder>` copies every tracked file of the kit into a folder outside the
  repository it is built in, with that repository's own root: its
  `package.json` and lockfile, the two workflows (`checks.yml`, `pages.yml`),
  its `CLAUDE.md`, and `LIFT.json`, the marker naming the commit the tree was
  lifted from. It refuses a kit with uncommitted changes, and refuses its own
  output when a word of the source repository, a retired name or a changed
  `.design-sync` byte is in it. The lifted tree installs from its own
  lockfile and passes every check its workflow names. `.design-sync` travels
  byte for byte.
- The kit's manifest now declares six packages it always used and its host's
  lockfile provided: `eslint-plugin-react-hooks`, `@types/node`,
  `lucide-react`, `zod`, `@hookform/resolvers` and `framer-motion` (lint,
  typecheck and stories only; no item gains a dependency).

- **The application shell: `TopAppBar`, `NavigationRail` and
  `NavigationDrawer`** (`@md3/top-app-bar`, `@md3/navigation-rail`,
  `@md3/navigation-drawer`) — the last two entries on the "Not included" list
  that stood between the kit and a second project shipping a shell.
  - **`TopAppBar`** ships the spec's four baseline types — `small` and
    `center-aligned` at 64dp with a `title-large` title on the action row,
    `medium` (112dp, `headline-small`) and `large` (152dp, `headline-medium`)
    with the title on its own row — plus a leading slot, trailing actions and
    a per-size `subtitle`. Presentational and **server-renderable**. The title
    is a real heading (`headingLevel`, default 1). Deviations: no on-scroll
    collapse (it needs a scroll container the kit does not own, so it is left
    out rather than half-implemented), no M3-Expressive "flexible" bars, no
    search bar.
  - **`NavigationRail`** covers both spec states in one component: collapsed
    at 96dp (80dp with `isNarrow`) with vertical items and a 56×32 pill, and
    expanded at 220dp with horizontal items in a full-width 56dp pill. `header`
    and `footer` take the menu button, FAB and account row the spec's
    configurations show.
  - **`NavigationDrawer`** ships `standard` (inline, elevation 0) and `modal`
    (scrim, focus trap, Escape, on React Aria `ModalOverlay` + `Modal` +
    `Dialog`), 360dp with 16dp trailing corners, 56dp full-pill indicators and
    a **bold** active label — the spec's prominent weight, so the selection is
    not carried by colour alone. `sections` separates groups with the kit's
    `Divider`; `headline` and `header` are the heading and the control slot
    above the list.
  - All three are `<nav>` / `<header>` landmarks with `aria-current="page"`,
    not tab sets, exactly like `BottomNavigation`. Shared deviations: no
    badges, and no filled active icon unless an item carries `activeIcon`.
- **`Title` accepts `component="h1"`.** The element and the type role are
  independent — that is what `component` is for — and a top app bar's title is
  `title-large` by the spec while being the page's own heading. Additive: the
  union only grew.
- **`Tabs`, `TabList`, `Tab` and `TabPanel`** (`@md3/tabs`) — Material primary
  and secondary tabs on React Aria's `Tabs`. `primary` and `secondary` are the
  spec's own split (one set on a screen vs the level below one), not two looks.
  48dp rows, 64dp once a tab stacks an icon over its label; a 1dp
  `surface-variant` divider under the row; an active indicator 3dp tall with
  rounded top corners that hugs its label for primary, 2dp and full-width for
  secondary. `TabList isScrollable` is the spec's answer past four tabs.
  Deviations in the doc comment: no swipe between panels, no badge slot (the
  kit has no badge), and vertical orientation gets React Aria's behaviour with
  the horizontal anatomy, because MD3 has horizontal tabs only.
- **`PreviewTrigger` and `PreviewCard`** (`@md3/preview-trigger`) — a
  non-modal popover that opens on hover, focus **and** long press and may hold
  interactive content, on React Aria's `PreviewTrigger`. MD3 has no page for
  it; the surface is a Material container (`surface-container-high`,
  `rounded-shape-medium`, `shadow-elevation-2`) rather than an invented one,
  and the doc comment points at the rich tooltip for the simpler case.
- **`Dialog` takes `role="alertdialog"`** (inside the existing `@md3/dialog`
  item, not a new one). MD3 has no separate alert dialog — it is the basic
  dialog with an alert role — so this is a `role`, not a variant. `ModalDialog`
  turns light-dismiss off for it: a click on the scrim must not answer a
  question that has to be answered. Escape still closes. **Additive**: the
  default is `"dialog"` and every existing caller is unaffected.
- **`Disclosure`, `DisclosureGroup`, `DisclosureHeader`, `DisclosureTrigger`
  and `DisclosurePanel`** (`@md3/disclosure`) — expand/collapse on React Aria's
  `Disclosure` / `DisclosureGroup`, so the trigger carries `aria-expanded` and
  `aria-controls`, the panel is labelled by its trigger, Enter and Space toggle
  and focus stays put. A bare `Disclosure` is the collapsible; a
  `DisclosureGroup` is the accordion (single, or `allowsMultipleExpanded`).
  Two variants: `plain` separates rows with `outline-variant` hairlines,
  `outlined` boxes each at `rounded-shape-medium`; a group passes its variant
  down through context so it is set once. **MD3 publishes no page for this
  component** — M2's expansion panel was dropped in M3 and never replaced — so
  the anatomy is assembled from MD3 parts (a 56dp list row with a state layer,
  the divider role, the shape scale, MD3 motion tokens) and the doc comment
  names each borrowed part rather than citing a spec that does not exist.
- **`Divider`** (`@md3/divider`) — the 1dp `outline-variant` line, in
  Material's own three variants (`full-width`, `inset` at 16dp leading,
  `middle-inset` at 16dp both) and both orientations. Presentational and
  **server-renderable**: no React Aria import, no `"use client"`. Decorative by
  default (`role="presentation"`, hidden from assistive technology, which is
  what the spec's accessibility page asks for); `decorative={false}` makes it a
  `separator` for the cases where the line is the only boundary marker.
- **`ProgressIndicator`** (`@md3/progress-indicator`) — linear and circular,
  each determinate and indeterminate, on React Aria's `ProgressBar` so the
  `progressbar` role and the locale-formatted `aria-valuetext` come from the
  behaviour layer. `primary` active indicator on a `secondary-container` track
  with the spec's 4dp gap, and the 4dp stop indicator on the determinate linear
  bar only. `size` (24–240dp) and `thickness` are props because M3 Expressive
  makes both configurable. Three documented deviations, all in the component's
  doc comment: no wavy active indicator, a constant-sweep indeterminate circle
  rather than a growing/shrinking arc, and a one-segment linear sweep. The
  sweep is the kit's only keyframe; it ships as a `<style href precedence>`
  inside the component so a copied file carries its own motion and React emits
  the rule once per page. Both animations honour `prefers-reduced-motion`.
- **`Typography` takes a `colorRole` prop** — `on-surface`,
  `on-surface-variant`, `on-background`, the eight other `on-<role>` roles,
  `inverse-on-surface`, and `primary` / `secondary` / `tertiary` / `error` for
  accent text. It states a role where inheritance is not what you want (`<Body
  colorRole="on-surface-variant">` for supporting text); `className` still wins
  over it. Default `inherit`. Named `colorRole` rather than `color` because
  `color` is a real (deprecated) HTML attribute, and these primitives are
  prop-forwarding targets — a wrapper piping
  `ComponentPropsWithoutRef<"h3">` into `<Title>` would stop typechecking.
- **An ambient content color** in `tokens/theme.css`: `color:
  var(--md-sys-color-on-surface)` on `:root` and on `.dark` — the one
  declaration in that file that paints rather than defines. Declared once per
  scheme block so a `.dark` on a *subtree* recolors that subtree. The `theme`
  registry item carries it as a `css` rule, since `cssVars` can only express
  `--name: value`.
- `MD3/Foundations/Typography` gains `OnColoredContainers` (every role on every
  colored container, nothing passing a class) and `StatedColor`.
- **Two typefaces, as MD3 has them** — `--md-sys-typescale-brand-font` (display
  / headline / title) and `--md-sys-typescale-plain-font` (body / label), fed to
  the new `font-brand` / `font-plain` utilities that `Typography` applies per
  variant. Both default to `var(--font-inter)`, so a kit that sets neither
  renders exactly as before; a theme that wants a serif display no longer has
  to turn the whole UI serif.
- **State-layer opacities are tokens** —
  `--md-sys-state-{hover,focus,pressed,dragged}-state-layer-opacity`
  (8 / 10 / 10 / 16 %), read through `@utility state-opacity-{hover,focus,
  pressed,dragged}`. `primitives/StateLayer.tsx` and every CSS-driven state
  layer use them instead of Tailwind's numeric `opacity-8` / `10` / `16`, which
  compiled to literals no theme could reach. Same numbers, same rendering — a
  preset can now flatten or exaggerate interaction feedback.
- **`tokens/preset-editorial.css` exercises both**: an old-style serif for the
  headings over a humanist sans for the running text (the ambient `--font-inter`
  is the plain face now, so inputs match the body), and a state layer at half
  Material's hover tint with a louder press.
- **`@md3/license`** — the MIT notice as a registry item (`registry:file`
  targeting `<ui>/md3/LICENSE`) that **every other item depends on**, so an
  install carries the terms beside the code it copies: `add @md3/button` writes
  it next to the component, `add @md3/md3` and `init @md3/base` deliver it too.
  Until now `shadcn add @md3/md3` wrote 42 source files and no licence. Every
  generated item also declares `meta.license: "MIT"`.
- **The one install brings the DESIGN.md tooling and the agent's skills.**
  `npx shadcn add @md3/md3` now leaves a project holding everything an agent
  needs to give it a look of its own, with nothing else to fetch from the
  kit. Four new items, all dependencies of `md3`:
  - **`@md3/tokens`** — the kit's default theme as files under `<ui>/md3/`:
    `tokens/theme.css`, `tokens/theme.v4.css`, `tokens/bridge-shadcn.css`,
    the complete `tokens/DESIGN.resolved.md`, and the kit's neutral
    `DESIGN.md` they are generated from.
  - **`@md3/design-md`** — the generator, `tokens/design-md.mjs` and
    `tokens/generate-theme.mjs`, beside the `theme.v4.css` template it reads.
    It declares `@material/material-color-utilities`, `yaml`, `tsx` and
    `@google/design.md` as dev dependencies, at the kit's own ranges. A
    project runs `npx tsx <ui>/md3/tokens/generate-theme.mjs DESIGN.md --out
    theme`.
  - **`@md3/theme-skill`** — the Claude Code skill `ds-theme`: write the
    project's DESIGN.md from a brief, generate, read the warnings, lint, wire
    the entry CSS, take a kit update. Beside it, `design-md.md`: what the kit
    reads in a DESIGN.md, including how colour names that are not the kit's
    are mapped by the agent onto the keys and the 49 roles.
  - **`@md3/build-skill`** — the Claude Code skill `ds-build`: the rules for
    building with the kit (role utilities and pairing, the type primitives,
    state layers), the resolved file as the reference for values, and what a
    project may change, with the price of an edit of a kit file.

  `md3` also depends on `@md3/spec-skill` now, which it did not. The three
  skills land in the **project's** `.claude/skills/` (`~/` in a shadcn target
  is the project root, not the person's home). The install never writes a
  project's root `DESIGN.md` or its `theme/` folder. README → _Install from
  the registry_.
- **`npm run -w @pipao/md3 registry:check-install`**
  (`scripts/check-install.mjs`, run by CI) — fails when `md3` no longer
  reaches the generator, a skill file, or a file a skill names; when a script
  an item carries imports a package the item does not declare, or a skill
  names an `npx` command whose package the generator's item does not declare;
  and when a skill file names anything of the repository the kit is built in.
- **`generate-theme.mjs --out <dir>` creates the folder** when it is missing.
- **`primary-key` in a DESIGN.md's `colors`.** It replaces the primary tonal
  palette with the key's own hue and chroma in both schemes, the way
  `secondary-key` and the others replace theirs. Without it the primary
  palette is the seed's hue at Material's fixed chroma, whatever the seed's
  own chroma — so a muted primary could only be written role by role, and
  only in one scheme. `tokens/DESIGN.resolved.md` keeps the key.

### Fixed

- **`Tooltip variant="rich"` was ignored**: the variant was always inferred
  from `headline` and `supportingText`. It is honoured when given, and
  inferred as before when left out.
- **A toggle `IconButton`'s `isSelected` was dropped**, so a controlled toggle
  was not controlled. It is handed to React Aria's `ToggleButton`.
- **Fields follow the text-fields token table in every state** — the kit was
  re-audited against m3.material.io `2026-09-23_06-10-05`, and text fields is
  the one audited page that had moved. All of it is in `field-styles.ts`, so
  `TextField`, `NumberField`, `PhoneField`, `Select` and `ComboBox` change
  together; no slot or variant was renamed.
  - The outlined container is 56dp, not 58: its 1dp outline is now inside the
    height instead of added to it.
  - The focused outline is the spec's 3dp, drawn inwards. It rendered as 1dp
    (the extra outline sat exactly on the border), and an outlined `Select`
    drew none at all.
  - Hover reaches the outlined variant: the outline and the label turn
    `on-surface`. The rule keyed on a parent that was the container itself, so
    it never matched.
  - An invalid field keeps `error` when focused — the filled active indicator
    and a focused `Select` outline fell back to `primary` — and on hover its
    outline or indicator, label and trailing icon turn `on-error-container`.
    Focus outranks hover: a focused or open invalid field stays `error` with
    the pointer resting on it.
  - `Select` and `ComboBox` follow their own token sets where those differ
    from the text field's: a focused `Select` turns its chevron `primary`, a
    filled `Select`'s label turns `on-surface` on hover, and an outlined
    `ComboBox` draws a 2dp focused outline and leaves its label alone on
    hover. The outlined hover state layer of those two sets is not drawn;
    `field-styles.ts` says why.
- `TextField`'s doc comment no longer says `rows` gives a fixed text area: the
  prop was never forwarded. That, the hidden required asterisk, the literal
  prefix / suffix announcement, the single trailing slot and the absent
  separate focus indicator are recorded there as deviations from the current
  pages.

## [0.2.0] — 2026-08-27

The release that makes the kit consumable by projects other than this one.

### Added

- **`LICENSE`** — MIT, `french-tech-homies`. The kit had none.
- **`adapters/react-router.tsx`** (registry item `react-router-adapter`) — a
  React Aria `RouterProvider` for React Router, the same shape TanStack Router
  needs. Without it, `Button href` / `IconButton href` / `Chip href` / `Menu`
  item `href` / `ListItem href` did full page loads in any non-Next host.
  Note that the `RouterConfig` module augmentation that types `routerOptions`
  can exist only once per TypeScript program, so it stays in
  `adapters/next.tsx`; the React Router adapter documents the four lines a
  consumer adds to its own `.d.ts`.
- **`meta.version`** on every generated registry item, and
  `npm run -w @pipao/md3 registry:check-version` to enforce it.
- **`CHANGELOG.md`** (this file), and a README section on diffing against
  upstream and on the copy-vs-package decision.

### Changed

- **`components/field-styles.ts` now backs all five fields.** `Select` and
  `ComboBox` no longer carry their own `tv` copy of the field container. The
  module gained a `kind` variant naming the one real difference between a
  typed field and a trigger field — where the container's state comes from:
  `text` (the input peer's `:placeholder-shown`, padding on the input),
  `composite` (`data-populated` on the container, which also holds chips), and
  `trigger` (the container *is* the React Aria `Button`; `data-focus-visible`).
  All five fields use `group/tf` on the root and `group/tfc` on the container;
  `group/sel`, `group/trig`, `group/cb` and `group/cbc` are gone.
  **If you forked `field-styles.ts`, this is the merge to do.**
- **`components/Menu.tsx`** takes `type Placement` from
  `react-aria-components` instead of `react-aria`, and `react-aria` is gone
  from the kit's dependencies and from `menu.json`. Consumers stop installing
  a second React Aria package.
- **`tsconfig.json` stands alone** — no `extends` into a monorepo-only base.
  `strict` and `noUncheckedIndexedAccess` are inlined, so a copied folder
  typechecks outside this repo.
- README: the install path is corrected against a real fresh install (see
  below), `~15 components` → `~35`, and the tested `react-aria-components`
  range is `^1.20`.

### Fixed

- The *filled* `Select`'s floating label landed on the outlined variant's
  position (`top-0`) when the menu opened while the field was empty. It now
  lands on `top-2` like every other filled float.
- A disabled `Select`'s value stayed at full strength; it now dims to 38% like
  every other field, and gets `min-w-0` so `truncate` actually applies.
- `Select` and `ComboBox` pick up `TextField`'s `invalid + hover →
  on-error-container` treatment.

### Verified

- The registry was installed, for the first time, into a project outside this
  monorepo: a fresh Vite app and a fresh Next app, both built, both with this
  repo's `node_modules` renamed aside so nothing could resolve upward. Then
  again with the Editorial preset applied from the registry, on a second pair
  of apps. Summarised in `docs/wiki/concepts/design-system.md`, "The kit is a
  product, not a folder"; every install-path gotcha it turned up is in this
  package's README.
- `shadcn init @md3/base` applies the base's `config` (`style: aria-nova`,
  `iconLibrary: lucide`) and installs its `registryDependencies` — with the
  caveat that the `@md3` namespace must be declared in `package.json` first,
  because `init` is what writes `components.json`.

## Before 0.2.0

The kit was developed inside this repo and had no version. The registry has
been live at `https://www.pipao.app/r/{name}.json` since the production deploy
of 2026-08-26; every item served before this release is what
`packages/md3` looked like at that commit. In outline that period was:

- the MD3 token layer (49 colour roles, type / shape / elevation / motion
  scales) and the `tailwind-variants` styling contract;
- the Storybook catalog under `MD3/<Category>/<Component>`, with five
  Foundations pages rendered from `tokens/resolved.json`;
- the shadcn registry itself, generated from the kit by
  `scripts/build-registry.mjs`, namespace `@md3`;
- the forms slice — `TextField`, `NumberField`, `PhoneField`, `ImageField`,
  `Checkbox`, `Switch`, `Radio`, `Select`, `ChipGroup`, `ComboBox` and the
  react-hook-form adapter;
- `Snackbar` on React Aria `Toast`, `Tag`, `Avatar`, `Table`, and `href` on
  `Button` / `IconButton` / `Chip` / `Menu` items.

[unreleased]: https://github.com/french-tech-homies/design-system/commits/main
[0.3.0]: https://github.com/french-tech-homies/pipao-v2/commits/main/packages/md3
[0.2.0]: https://github.com/french-tech-homies/pipao-v2/commits/main/packages/md3
