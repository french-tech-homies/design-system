# Theming

## Retheming — the three layers

An app on this kit must be able to look like itself, not like a Google app,
**and** keep taking kit updates that follow the Material spec. That works
because your identity lives where an update does not undo it: in files no
update writes, and in one file whose names an update keeps. There are three
layers, each with what an update promises it, and your identity lives in the
first two:

| layer | files | you may | a kit update |
| --- | --- | --- | --- |
| **tokens** | your `DESIGN.md` and the theme generated from it (`theme/theme.css`, `theme/theme.v4.css`), plus per-component escape-hatch variables (`--md3-field-notch`) and Material's component tokens (`--md-comp-switch-selected-track-color`), which point one part at another role | change anything, through `DESIGN.md` | never touches them. Components name roles and scales, never values, and no registry item writes a palette value or targets your theme folder. The kit's own `tokens/*` files are its default and are replaced by an update — import yours instead of editing them |
| **style modules** | `components/<x>-styles.ts` exporting `<x>Recipe`. Today three: `components/field-styles.ts` → `fieldRecipe`, the field container behind `TextField`, `NumberField`, `PhoneField`, `Select`, `ComboBox` and the pickers; `components/date-picker-styles.ts` → `datePickerRecipe`, the calendar behind `DatePicker` and `DateRangePicker`; `components/picker-dialog-styles.ts` → `pickerDialogRecipe`, the dialog behind the date and time pickers | extend it from a file of your own ([a recipe](#the-fields-one-recipe-for-all-of-them)), which no update touches; or, for the anatomy itself, edit the file | replaces it, keeping the **slot and variant names**; what a slot contains may change, and your edit is put back by hand |
| **behaviour** | the React Aria wiring, `utils.ts`, `render-props.ts`, `motion.ts`, `glide.tsx`, `recipe.ts`, `recipes-provider.tsx`, `icons.tsx` | edit a file: allowed, priced, rarely needed | replaces every file that differs and promises no name in it; keeps following the four m3.material.io pages for behaviour and accessibility, even where your look departs from them |

A `tv` becomes a style module only when more than one component renders from
it, or when its anatomy _is_ the product's identity. Everything else stays a
local `const styles = tv({…})` — an edit of it is allowed like any other, but
it is not part of the promised seam. What an update costs a themed app is in
[What a themed app pays at update time](#what-a-themed-app-pays-at-update-time) below.

The table is what an update promises each layer. What a project may change,
and at what price, is one rule stated once:
`skills/ds-build/SKILL.md`, "What a project may change".

### Keep Material's guidance, own the identity

Material gives a project two things: a structure (which part does which job,
its anatomy, its states, which role goes on which surface) and a default look.
Keep the first and make the second yours.

1. **Follow Material's structure.** Choose parts, states and roles as the spec
   says (`npm run md3 -- page <component> guidelines`). The kit draws them that
   way by default.
2. **Own the values, and the parts Material lacks.** Your palette, type,
   corners, elevation and motion are written in your `DESIGN.md`. A part
   Material does not describe is built in your project beside the kit, from
   the kit's parts, never as CSS laid over a kit part.
3. **Name every departure, with its reason.** Where a part must take a
   different role than Material gives it (for example, a selected switch in
   your text's ink, so that `primary` keeps one meaning), point its component
   token at that role in your `DESIGN.md`'s reference block. Then write the
   departure under `## Where we differ from Material`: the part, the token,
   the role and why. A departure the kit has no token for is asked of the kit
   as a general seam whose default is Material's, never as one app's look.
   Until then it is written down as wanted, not patched with CSS.

Material's design-tokens page gives a departure this place: "With three
classes of tokens, teams can update design decisions globally or apply a
change to a single component."

The component tokens the kit reads, each with the part that reads it and the
role it defaults to, are listed in `skills/ds-identity/design-md.md`, "The body:
one reference block". A token is one line of the reference block's `:root`
rule, and its value is one colour role:

```css
:root {
  --md-comp-switch-selected-track-color: var(--md-sys-color-on-surface);
}
```

The generator writes it into both scheme blocks of your `theme.css`, so the
part takes that role in light and in dark. The kit declares none of them:
with none written, every part is drawn as the spec draws it, except the
switch's selected icon, which keeps the kit's `on-primary-container` (the
spec gives `primary`) until its own fix card.

### A component's recipe: shapes, variants and defaults of your own

A token changes a value. A **recipe** changes what a name means: it is the
table of classes a component is drawn from, by part and by prop. A component
that has one exports it (`buttonRecipe`, Material's; the table below lists
them, and "The fields" the fields') and is drawn with the project's where
`RecipesProvider` gives one, so a project changes the look without copying a
component or editing a kit file:

```tsx
// kit.d.ts: the project's names, said to TypeScript once
declare module "@/components/ui/ds/components/Button" {
  interface ButtonShapes { cut: true }
  interface ButtonVariants { quiet: true }
}
declare module "@/components/ui/ds/components/IconButton" {
  interface IconButtonShapes { cut: true }
}

// identity.tsx: the project's own file, outside the kit's folder
"use client";

const cut =
  "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel] data-pressed:rounded-tr-[6px] data-pressed:rounded-bl-[6px]";

const button = extendButtonRecipe({
  variants: {
    shape: { cut },
    variant: {
      quiet: { base: "bg-surface-container-high text-on-surface", stateLayer: "bg-on-surface" },
    },
  },
  compoundVariants: [
    { variant: "quiet", color: "error", class: { base: "text-error", stateLayer: "bg-error" } },
  ],
  defaultVariants: { shape: "cut" },
});

const iconButton = extendIconButtonRecipe({
  variants: { shape: { cut } },
  defaultVariants: { shape: "cut" },
});

// Once, outside the component: an object made at each render draws every
// button again.
const recipes = { button, iconButton };

export const Identity = ({ children }: { children: React.ReactNode }) => (
  <RecipesProvider recipes={recipes}>{children}</RecipesProvider>
);

// the root, beside React Aria's providers
<Identity>{children}</Identity>
```

`RecipesProvider` is in `<ui>/ds/recipes-provider.tsx`. The file is a client
file, as a recipe is a function, which a server layout cannot hand over; the
layout renders `<Identity>`.

- **Which recipe draws a component**: the one its own context gives
  (`ButtonRecipeContext`, `IconButtonRecipeContext`, `FabMenuRecipeContext`,
  for one part of a page),
  else the provider's, else Material's. The own context wins wherever each one
  sits. A provider inside another replaces the recipes it names and keeps the
  others.
- **A new name is added; a name the recipe has is replaced whole.** A
  project's `round` keeps none of Material's corners, at any size or under a
  press. A project's `filled` keeps none of Material's colours either: the
  recipe's rules that name `filled` (a toggle's colours, `color="error"`,
  `isContained={false}`) go with it, and the project writes those it wants as
  `compoundVariants`. Only a size keeps its rules (below).
- **A state's effect is part of the value.** Material's `round` squares a
  little under a press because its value says so (`data-pressed:…`). A shape
  with no pressed corners keeps still. A value tells a press from a menu left
  open by `aria-expanded:`.
- **The dip under a press is a value too**, on the `press` axis:
  `defaultVariants: { press: "none" }` turns it off, and a `dip` of the
  project's takes the kit's place.
- **Every default is the recipe's**: `variant`, `size`, `shape`, `press` and,
  for `Button`, `color`. It also reaches the buttons the kit draws inside its
  own parts (a picker's, a sheet's): a larger default size may not fit there.
- **A variant of the project's says what it is in `color="error"`**, with a
  rule of its own as above, and so does one of Material's the project
  replaced. Asked a colour it has no rule for, the button says so as an error
  in the console.
- **An icon button's variant says what it is in each state**, with a rule
  each, and nothing warns of one left out. `selection: "selected"`: without
  it a toggle looks the same on and off. `container: "none"` and `"drawn"`,
  what `isContained` asks: without them the prop changes nothing.
  `isDisabled: true`: without it a disabled button has Material's grey
  container, a transparent variant included.
- **A wrong name throws** where the recipe is made, naming the ones there
  are. A button given a name its recipe lacks says so as an error in the
  console, and does not take the page down.
- **A size of your own keeps the 48dp target** and the corner measures the
  shapes read (`--button-corner-full`, `--button-corner-square`,
  `--button-corner-pressed`): they are rules of the recipe, not part of the
  size's value. `--button-corner-full` is three quarters of Material's height
  for the size, or the theme's `full` where that is smaller, so that the
  corners are seen to bounce. A size more than 1.5 times Material's height
  sets it by a rule of its own in `compoundVariants`, or is no longer a pill:
  `{ size: "small", class: "[--button-corner-full:3rem]" }`. The icon's size is not
  in the recipe.
- **A full corner that changes under a press or a selection is written
  `rounded-(--button-corner-full)`**, never `rounded-shape-full`, in a shape
  of your own and in a `className` alike. The corners bounce: from 9999px to
  a small corner the bounce passes far below 0, and the button flashes square.
  An `IconButton` given `rounded-shape-full` by `className` is such a one,
  since the kit's pressed corner stays; it needs no class to be round.
- **A dip of your own writes its own press area.** The kit's `dip` grows the
  button's `::before` as the button shrinks, so a press at the edge is kept
  (`motion.ts`, `pressArea`); another depth needs another growth.
- **Corners are the browser's.** The focus ring, the outline, the elevation
  and the state layer follow a shape made of `border-radius` and
  `corner-shape` (Chromium, and listed for Safari 27.3; elsewhere a bevel is
  drawn rounded). A shape that needs `clip-path` is not this seam's.
- **A connected group and a split button draw their own recipe's corners**,
  whatever `Button`'s and `IconButton`'s say: Material's depend on the place in
  the row. A project that wants its shape there gives it to each:

  ```tsx
  const buttonGroup = extendButtonGroupRecipe({
    variants: { shape: { cut: { item: cut } } },
    defaultVariants: { shape: "cut" },
  });
  const splitButton = extendSplitButtonRecipe({
    variants: { shape: { cut: { leading: cut, trailing: cut } } },
    defaultVariants: { shape: "cut" },
  });
  ```

  A button in a standard group widens under a press instead of dipping: the
  group's `press`, `widen` or `none`, and with `none` the button's own dip is
  back. A default `size` of the group's sets its space alone; one given as a
  prop reaches its buttons.
- **A FAB's corners are `Button`'s shape `fab`**, which a default shape does
  not change: `variants: { shape: { fab: cut } }` gives it to the FAB and the
  extended FAB. A FAB's own read `--fab-corner`, which its size sets (12, 16 or
  28dp in Material's), in `Button` and `FabMenu` alike.
- **A component with no axis is changed through its parts**, by `slots`. A
  class added to a part wins over the kit's of the same property and state, so
  a state's effect is left out by the class that undoes it
  (`stateLayer: "group-hover/pressable:opacity-0"`). A class a value sets wins
  over a slot's: change the value.
- **`Checkbox`, `Radio` and `Switch` show the keyboard's focus as their state
  layer**, not as a ring. The layer takes the shape of the part `target`:
  shape that one.

#### The components that have a recipe

Each is given to `RecipesProvider` by its key, and extended with
`extend<Name>Recipe`, from the component's file (`ChipGroup`'s from
`Chip.tsx`, the groups of `Checkbox` and `Radio` from theirs). `base` is the
root. What only a rule may name (`isDisabled`, …) is in the comment on each
`extend<Name>Recipe`'s type. The fields' are in "The fields", below.

| Key | Parts beside `base` | Axes (**default**) |
| --- | --- | --- |
| `button` | `stateLayer`, `content`, `icon`, `label` | `variant` (**filled**), `size` (**small**), `shape` (**round**, `square`; `fab` for a FAB), `color` (**primary**), `press` (**dip**) |
| `iconButton` | `stateLayer`, `icon` | `variant` (**filled**), `size` (**small**), `shape` (**round**), `press` (**dip**), `container` |
| `buttonGroup` | `item`, `button`, `iconButton` | `size` (**small**), `shape` (**round**), `press` (**widen**) |
| `splitButton` | `leading`, `trailing`, `chevron` | `variant` (**filled**), `size` (**small**), `shape` (**round**) |
| `fabMenu` | `fab`, `fabStateLayer`, `fabIcons`, `fabIcon`, `closeIcon`, `list`, `row`, `connector`, `item`, `itemStateLayer`, `icon`, `label` | `color` (**primary**), `size` (**medium**), `shape` (**round**), `motion` (**grow**, `none`), `press` (**dip**) |
| `segmentedButton` | `segment`, `stateLayer`, `content`, `icon`, `label` | `selection`, `press` (**dip**) |
| `pressable` | `stateLayer` | none |
| `chip` | `row`, `stateLayer`, `label`, `icon`, `checkIcon`, `trailingIcon`, `action`, `remove`, `partLayer` | `variant` (its three names alone), `press` (**dip**) |
| `chipGroup` (a `ChipSet` takes its `row`) | `label`, `row`, `strip`, `message` | none |
| `link` | none | `color` (**primary**), `underline` (**always**) |
| `breadcrumbs` | `item`, `link`, `separator` | none |
| `checkbox` | `target`, `stateLayer`, `box`, `icon`, `field`, `error` | `selection` |
| `checkboxGroup` | `label`, `supportingText`, `error` | none |
| `radio` | `target`, `stateLayer`, `ring`, `dot` | `selection` |
| `radioGroup` | `label`, `supportingText`, `error` | `orientation` (**vertical**) |
| `switch` | `track`, `target`, `stateLayer`, `handle`, `icon`, `text`, `label`, `supportingText` | `selection`, `labelPosition` (**end**) |
| `slider` | `label`, `output`, `track`, `segment`, `stop`, `thumb` | `track` (`active`, `inactive`) |
| `tag` | `label` | `variant` (**tonal**), `color` (**secondary**) |
| `card` (its `CardContent` too) | `stateLayer`, `content`, `media`, `header`, `headline`, `supportingText`, `actions` | `variant` (**filled**) |
| `badge` | `text` | `color` (**error**) |
| `divider` | none | `variant` (**full-width**) |
| `emptyState` | `content`, `mediaContainer`, `media`, `textContainer`, `title`, `description`, `actionsContainer` | `size` (**md**) |
| `skeleton` | none | `shape` (**text**) |
| `listItem` | `stateLayer`, `leadingElement`, `content`, `headline`, `supportingText`, `trailingElement` | `selection` |
| `menuItem` | `stateLayer`, `leadingIcon`, `content`, `label`, `supportingText`, `shortcut`, `trailingIcon` | `selection` |
| `dialogContent` | `header`, `icon`, `title`, `supportingText`, `body`, `actions` | none |
| `growSurface` | `surface`, `head`, `close`, `title`, `body` | none |
| `topAppBar` | `row`, `leading`, `inlineTitle`, `stackedTitle`, `title`, `subtitle`, `search`, `actions` | `variant` (**small**; its four names alone) |
| `avatar` | `image`, `fallback` | none |
| `meter` | `header`, `label`, `value`, `track`, `activeIndicator`, `remainingTrack`, `stopIndicator` | `color` (**primary**) |
| `progressIndicator` | `header`, `label`, `value`, `track`, `activeIndicator`, `remainingTrack`, `stopIndicator`, `circle`, `activeStroke`, `remainingStroke` | none; the default of `shape` (**flat**, `wavy`) |
| `tooltip` | `content`, `headline`, `supportingText`, `arrow` | `variant` (**plain**) |
| `previewCard` (`PreviewTrigger`'s card) | none | none |
| `snackbar` | `region`, `content`, `text`, `action`, `actionStateLayer`, `close`, `closeStateLayer` | none |
| `modal` (the scrim and the bare panel a `Dialog` stands in) | `overlay` | none |
| `popover` | `content` | none |
| `bottomSheet` | `dragHandle`, `dragHandlePill`, `header`, `content`, `scrim`, `panel` | none |
| `sideSheet` | `header`, `content`, `footer`, `scrim`, `panel`, `track` | none |
| `carousel` | `scroller`, `frame`, `track`, `spacer`, `layer`, `item`, `container`, `content`, `stateLayer` | none |
| `disclosure` | `group`, `header`, `trigger`, `stateLayer`, `leadingIcon`, `label`, `indicator`, `panel`, `panelContent` | `variant` (**plain**) |
| `gridList` | `item` | none |
| `table` | `container`, `header`, `column`, `columnContent`, `columnResizable`, `columnLabel`, `resizer`, `sortIcon`, `body`, `row`, `cell`, `cellText`, `footer` | `density` (**default**) |
| `tree` | `item`, `row`, `stateLayer`, `chevron`, `chevronIcon`, `spacer`, `icon`, `title`, `trailing` | `density` (**default**) |
| `tabs` | `list`, `tab`, `stateLayer`, `content`, `labelRow`, `iconBox`, `icon`, `label`, `indicator`, `panel` | `variant` (**primary**), `selection` |
| `bottomNavigation` | `list`, `item`, `destination`, `indicator`, `fill`, `stateLayer`, `iconBox`, `icon`, `label` | `selection` |
| `navigationRail` | `header`, `headerSpace`, `footer`, `list`, `item`, `destination`, `indicator`, `stateLayer`, `iconBox`, `icon`, `text`, `labelBox`, `labelPlace`, `label`, `badgePlace` | `selection` |
| `navigationDrawer` | `inner`, `header`, `footer`, `divider`, `headline`, `list`, `destination`, `stateLayer`, `icon`, `label`, `trailing`, `scrim`, `panel` | `selection` |
| `toolbar` | `group`, `fab` | `color` (**standard**) |
| `menu` (a `ContextMenu` too) | `header`, `divider` | none |
| `loadingIndicator` | `svg`, `container`, `activeIndicator` | `variant` (**default**, `contained`), and `shapes`, below |

`selection` is `unselected` or `selected`, each a whole look: in `checkbox`,
`radio` and `switch` its disabled and invalid colours are part of the value.
It names no part drawn once for both: not `base` in `segmentedButton`, nor
`field` and `error` in `checkbox`. Nor does the slider's `track`, which colours
`segment` and `stop` alone. A button group's `variant` is not replaced: a rule
names it (`{ variant: "connected", class: { base: "gap-1" } }`).

A FAB's corners are the shape `fab`, and win over corners written in a variant
`fab` of the project's.

**A FAB menu** (`extendFabMenuRecipe`, the provider's key `fabMenu`) opens
the same way, and adds what a menu has:

- **`row`** is an item's place, and keeps still. **`connector`**, beside the
  item in it, is what a project draws between an item and the FAB, a line say.
  Material draws nothing there, and without a class it is not in the page.
- **`motion`** is `grow`, or `none` to open and close at once. `color` takes
  the names a project adds to `FabMenuColors`.
- **Open and closed** are named by a rule: `{ state: "open", class: { fab:
  "…" } }`. A menu that is closing is `closed`; its items and connectors carry
  `data-exiting` until the last of them has gone, so a connector can wait for
  its item to leave first.
- **An item's place** is two variables on its row: `--fab-menu-index`, the
  number of items between it and the FAB, and `--fab-menu-rank`, the same from
  0 to 1.

`stories/actions/FabMenuIdentity.stories.tsx` draws one whole: a FAB whose cut
closes and whose colour changes, items as plates, and a line from each.

**A surface that grows in place** (`extendGrowSurfaceRecipe`, the provider's key
`growSurface`) has its look on `surface`, never on `base`: that part is what
grows, from the trigger's own corners, colour and outline to these.

```tsx
const growSurface = extendGrowSurfaceRecipe({
  slots: {
    // The ground of an outlined field's label, where the surface's colour changes.
    base: "[--md3-field-notch:var(--md-sys-color-surface-container)]",
    surface:
      "rounded-none rounded-tr-[16px] [corner-shape:bevel] border border-outline bg-surface-container shadow-none",
  },
});
```

A rule may name `head`, `trigger` (the trigger's row, with the cross) or
`title`. `stories/containment/GrowSurfaceIdentity.stories.tsx` draws one.

**The selected destination's indicator** has its shape in one part: `indicator`
in `bottomNavigation` and `navigationRail`, `destination` (the whole row) in
`navigationDrawer`. The state layer, the focus and the fill follow it:

```tsx
const cut = "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel]";
const bottomNavigation = extendBottomNavigationRecipe({ slots: { indicator: cut } });
const navigationRail = extendNavigationRailRecipe({ slots: { indicator: cut } });
const navigationDrawer = extendNavigationDrawerRecipe({ slots: { destination: cut } });
```

**A form the component does not let a project replace is changed by a rule**,
which comes after Material's: a side sheet's corners, or a floating toolbar's,
which are their form's and win over a slot. The bottom sheet's are in its slot
`base`, so a slot changes both its forms and a rule the modal one alone.

```tsx
const sideSheet = extendSideSheetRecipe({
  compoundVariants: [{ variant: "modal", class: { base: "rounded-none" } }],
});
const toolbar = extendToolbarRecipe({
  compoundVariants: [{ variant: "floating", class: { base: "rounded-shape-small" } }],
});
```

`Dialog` has no key: `dialogContent` draws the box, its colour, corners and
elevation as well as its text, and `modal` the scrim and the bare panel it
stands in.
`ContextMenu` has none either: `menu` and `menuItem` draw it. How these parts
open and close stays the kit's.

**A tag's colour is one entry**, which works in every variant: it sets the
measures the variants read. The two of the outline may be left out.

```tsx
// kit.d.ts
declare module "@/components/ui/ds/components/Tag" {
  interface TagColors { waiting: true }
}

// identity.tsx, in `recipes` as `tag`
const tag = extendTagRecipe({
  variants: {
    color: {
      waiting:
        "[--tag-tonal:#ffe08a] [--tag-on-tonal:#3d2e00] [--tag-filled:#7a5c00] [--tag-on-filled:#ffffff] [--tag-outline:#7a5c00] [--tag-on-outline:#7a5c00]",
    },
  },
});

// anywhere
<Tag color="waiting">Waiting</Tag>
<Tag color="waiting" variant="outlined">Waiting</Tag>
```

`Tag`, `Card`, `Badge`, `Divider`, `EmptyState`, `Skeleton`, `ListItem`,
`MenuItem`, `DialogContent` and `TopAppBar` are drawn by the browser too, as
the buttons are, so that the provider reaches them: 29.0 KB more script,
gzipped, on a page with nothing else that runs there, and 2.6 KB beside a kit
`Button`. A server page draws them as before (`docs/design-decisions.md`,
"Server components").

**The loading indicator's recipe is data beside classes**: which of Material's
seven shapes it draws, and in which order, with `slots`, `variants` and
`compoundVariants` as the others take them.

```tsx
const loadingIndicator = extendLoadingIndicatorRecipe({ shapes: ["pill", "oval"] });
const recipes = { button, iconButton, loadingIndicator };
```

The names are `soft-burst`, `9-sided-cookie`, `pentagon`, `pill`, `sunny`,
`4-sided-cookie` and `oval`, Material's order and the default. One shape alone
turns without morphing. The first of a list is what reduced motion rests on,
and what a browser that cannot morph (Safari) turns. One indicator chooses for
itself with its `shapes` prop, which wins over any recipe;
`LoadingIndicatorRecipeContext` serves one part of a page.

A loading `Button` (`isLoading`) draws the recipe's shapes too, in its icon's
place, at the icon's size and in the button's colour: a FAB and a dialog's
actions included, and with a recipe that changes the colours alone (its shapes
are then the seven). Where no recipe is given it keeps its round arc, and the
shapes' outlines stay out of the bundle; give `loadingIndicatorRecipe` itself
to have Material's seven in the buttons.

What an update promises: a recipe's part names, its axes, the states
its rules name, Material's value names, the loading indicator's shape names, `RecipesProvider` and its keys are
kept, and a release that renames one lists it as a break. What a value contains
may change. The project's recipe, its names and its provider are its own files:
no update writes them.

Write the look in words in your `DESIGN.md` first, under `## Shapes and
variants`; the recipe file is written from it (`skills/ds-identity/SKILL.md`,
"What tokens cannot say"). `docs/handoff-identity-seams.md` is how the
components with no recipe yet (those of `components/color/`) get theirs.

### The fields: one recipe for all of them

The box of every field (`TextField`, `NumberField`, `PhoneField`, `Select`,
`ComboBox`, `DatePicker`, `DateRangePicker`, `TimePicker`) is one recipe, under
the key `field`. Given once, it restyles them all:

```tsx
// kit.d.ts
declare module "@/components/ui/ds/components/field-recipe" {
  interface FieldShapes { cut: true }
}

// identity.tsx
const field = extendFieldRecipe({
  variants: {
    shape: {
      cut: { container: "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel]" },
    },
  },
  compoundVariants: [
    // One field that differs from the others.
    { component: "select", class: { container: "bg-surface-container-low" } },
  ],
  defaultVariants: { shape: "cut" },
});

const recipes = { button, iconButton, field };
```

- **One component that differs is a rule** of the same recipe, which names it
  (`component`). It comes after the shared value and wins. It changes classes,
  not a default: for another `variant` on one component everywhere, set the
  prop or wrap the component.
- **What a component draws beside the box is its own key's**, and changing it
  leaves the box as the `field` recipe draws it:

  | Key | Draws | Extended with |
  | --- | --- | --- |
  | `numberField` | the − and + buttons | `extendNumberFieldRecipe` |
  | `phoneField` | the country picker and its list | `extendPhoneFieldRecipe` |
  | `select` | the chevron and the menu | `extendSelectRecipe` |
  | `comboBox` | the chips, the trigger and the menu | `extendComboBoxRecipe` |
  | `datePicker` | the calendar | `extendDatePickerRecipe` |
  | `timePicker` | the selectors and the dial | `extendTimePickerRecipe` |
  | `pickerDialog` | the dialog of the date and time pickers | `extendPickerDialogRecipe` |

  `imageField`, `dropZone`, `searchBar`, `searchView` and `searchViewItem` are
  drawn by their own recipe alone. A row of a menu is `MenuItem`'s.
- **A variant of your own has the padding and the floating label** without
  writing them. It owes its colours and its lines, at rest and when the field
  is focused, invalid, open and disabled. The focus is two rules, since a field
  learns of it in two ways: `focus-within:` for the kinds `text`, `composite`
  and `segmented`, and `data-focus-visible:` for `trigger`. A variant that
  draws a line the label floats onto gives the label a background, the notch:
  `bg-[var(--md3-field-notch,var(--md-sys-color-surface))]`. Nothing warns of
  one left out.
- **The measures** a variant or a shape may set on `container`:
  `--field-inset` (where the text and the notch start: a wide corner sets it
  past itself), `--field-padding-top` and `--field-padding-bottom`,
  `--field-label-top`, `--field-label-shift` and `--field-label-inset` (where
  the label floats to), `--field-corner-bottom` (the bottom corners of
  Material's `round`). `components/field-styles.ts` says what each is where
  none is set.
- **The lines follow the shape**: the filled field's active indicator is the
  bottom edge of a layer with the box's corners, and the focus outline is drawn
  on them. That is for a corner given as a `shape`. One given as a class on
  Material's `round` (a `component` rule, `classNames`) is given to the
  indicator too: `indicator: "rounded-[inherit]"`.
- **A press is told from an open list** by the field's root:
  `group-data-open/tf:` is open, and `data-pressed:not-group-data-open/tf:` on
  `container` is a press, since React Aria marks a trigger pressed for as long
  as what it opened is open.
- **A recipe with no variant** (a select's menu, the calendar) is changed
  through `slots`, whose classes come after the kit's, and a state's effect is
  turned off by naming it (`hover:bg-transparent`).

### Every scale is a variable

`tokens/theme.v4.css` declares each scale twice: once under Material's own
token name (`--md-sys-shape-corner-full`, `--md-sys-typescale-body-large-size`,
`--md-sys-typescale-brand-font`, `--md-sys-elevation-1`,
`--md-sys-motion-easing-standard`, `--md-sys-state-hover-state-layer-opacity`)
and once as the Tailwind namespace or `@utility` that reads it through `var()`.
That indirection is
load-bearing: a literal written straight into a namespace is _inlined_ by
`@theme inline`, so `rounded-shape-full` would compile to a frozen
`border-radius: 9999px` and nothing could override it afterwards. Because every
scale goes through an `--md-sys-*` variable, a single class can retheme the
whole catalog at runtime.

### The preset that proves it

`tokens/preset-editorial.css` is a deliberately un-Material identity, shipped
to be read as much as used. It is an example, and the kit's tests do not run
under it:

```bash
npx shadcn add @ds/preset-editorial
```

```css
@import "./ds/tokens/theme.css";
@import "./ds/tokens/theme.v4.css";
@import "./ds/tokens/preset-editorial.css";
```

```html
<html class="preset-editorial"></html>
```

It swaps a hand-written 49-role palette (ink on warm paper, oxblood accent),
2px corners in place of pills and the 28dp dialog corner, the magazine type
pairing (old-style serif headings over a humanist sans) on a tighter scale, 1px
`outline-variant` hairlines in place of elevation shadows, a state layer at
half Material's hover tint, and roughly half the durations. Delete
`.preset-editorial` from every selector to make it your default instead of an
opt-in. In the kit's Storybook it is the **Preset** switch in the toolbar, next
to light/dark. The switch has a third value, "Your theme (handed)": a
project's own generated theme, handed on the `MD3/Your theme` page (see
[Your project's theme in the catalog](catalog-and-tests.md#your-projects-theme-in-the-catalog)).

Everything above its `ANATOMY` divider is a plain variable override. Below it
is the one thing tokens cannot reach: **stacked field labels** instead of MD3's
floating-label notch, which is a `fieldRecipe` slot rewrite. A real consumer
forks `components/field-styles.ts` and deletes that block; it exists in the
preset as CSS only so that one Storybook build can flip between the two
anatomies. That is the boundary working as designed — the Material "tell" that
survives a token swap is exactly what the style-module layer is for.

Two things that used to be out of a preset's reach are tokens now, because
both were literals compiled into a utility rather than variables:

```css
.my-preset {
  /* MD3's two faces. Both default to var(--font-inter), so a theme that sets
     neither still renders one family everywhere. `Typography` applies brand
     to display / headline / title, plain to body / label. */
  --md-sys-typescale-brand-font: "Iowan Old Style", Georgia, serif;
  --md-sys-typescale-plain-font: var(--font-inter);

  /* How loud interaction feedback is. Read by state-opacity-{hover,focus,
     pressed,dragged}, which is what every state layer in the kit uses —
     `opacity-8` would have been frozen at build time. Percentages, so the
     same variable also works as a color-mix() alpha. */
  --md-sys-state-hover-state-layer-opacity: 4%;
  --md-sys-state-focus-state-layer-opacity: 8%;
  --md-sys-state-pressed-state-layer-opacity: 12%;
  --md-sys-state-dragged-state-layer-opacity: 12%;
}
```

What a preset still cannot reach: the **disabled** alphas. `text-on-surface/38`
and `bg-on-surface/12` are written into each component as color modifiers, not
read from a variable, so changing them is an edit of a kit file — the
component, or `fieldRecipe` where a field is concerned. A handful of controls that tint their
own background instead of rendering an overlay (`Table` rows, the number-field
steppers, the combo-box and phone-field trigger icons) hold their state alpha
the same literal way; `bg-on-surface/(--md-sys-state-hover-state-layer-opacity)`
is the form that reads the token, if you edit one of them.

### What a themed app pays at update time

The mechanics are in [Versioning and updates](updating.md); what they mean for a
themed app is short:

- a **token** change (a new scale or utility in `tokens/theme.v4.css`) →
  the update (`npx shadcn add @ds/ds --overwrite -y`, with each adapter or
  preset you hold named in it) from a clean tree, then regenerate your theme: the kit's file is the template yours is written
  from, and a plain re-add would stop at its prompt and write nothing. Your `DESIGN.md` and your
  generated palette are not targets of any item, so nothing of yours is at
  risk;
- an **anatomy** change to a style module you edited → the update replaces
  the file and you put your edit back from the diff, one file by hand.
  Because `fieldRecipe` serves all eight fields, that is **one** merge, not
  eight — which is the whole reason the seam is one file and not thirty-five;
- a **behaviour or accessibility** fix → the same update, free for a file
  you never edited; for one you did, your edit is put back from the diff.

### The theme comes from DESIGN.md

A project keeps one `DESIGN.md` at its root, in
[Google Labs' format](https://github.com/google-labs-code/design.md)
(`@google/design.md` 0.5.0, spec `alpha`): YAML front matter for the tokens,
prose for the reasons. It is the only file anyone edits. The kit turns it into
the theme — both colour schemes, the type scale and the corners from the front
matter; elevation, motion, state layer opacities and how dark is switched from
one `## Reference CSS` block in the body:

```bash
tsx tokens/generate-theme.mjs <your DESIGN.md> --out <your theme folder>
```

That writes `theme.css`, `theme.v4.css` and `DESIGN.resolved.md` (the complete
file, for agents) into the folder you name; import the two stylesheets from
there, in place of the kit's `tokens/theme.css` and `tokens/theme.v4.css`. The
kit's `tokens/theme.v4.css` is the template your copy is written from, so
regenerate after a kit update.

**The contract is `skills/ds-identity/design-md.md`**: what the kit reads in the
front matter (`scheme`, `seed`, the six `*-key` colours, the 49 role names,
the 15 type roles, the 6 corners) and in the reference block (28 variables and
`--md3-dark-mode`), how colour names that are not the kit's are mapped by an
agent, what is ignored and listed as a warning, what is refused, the font
hook, the limits, and what `DESIGN.resolved.md` holds. It lives with the skill
and not here because it travels: it is the file an agent reads in a project
that installed the kit, where these pages are not. `skills/ds-identity/SKILL.md`
is the path through it, step by step.

**To turn the bounce off**, write a flat curve for its one easing in the
reference block, and edit no component:

```css
:root {
  --md-sys-motion-easing-expressive-fast-spatial: cubic-bezier(0.4, 0, 0.2, 1);
}
```

The Editorial preset does so. Which parts may bounce is `DESIGN.md`, "Motion".

**The default the kit ships** comes from the kit's own `DESIGN.md`, at the
repository's root: a neutral slate — a quiet blue-grey primary, a grey secondary and
a warm grey tertiary, every role derived, none written — set in Inter. It is
what `tokens/theme.css` holds and what the registry's `tokens` item carries,
so it is what a project imports until it generates its own. The kit's
commands work on that file:

```bash
npm run theme:generate   # the kit's DESIGN.md → tokens/theme.css, theme.v4.css, DESIGN.resolved.md
npm run theme:resolve    # refresh tokens/resolved.json
npm run design:lint      # the format's own linter, on DESIGN.md and tokens/DESIGN.resolved.md
npm run theme:check      # the derivation's rule checks
```

`.github/workflows/checks.yml` regenerates the three files and fails on
a diff; a project that generates its own theme needs the same rule on its own
three files.

A theme on the system setting (`--md3-dark-mode: system`) is served by
`theme.css` and `theme.v4.css` only, for now. `npm run theme:resolve` reads
the `.dark` block and runs on the kit's own class theme, and
`preset-editorial.css` keys its dark palette on `.dark`.

Run the generator through `tsx`, not bare `node`:
`@material/material-color-utilities` 0.4.x ships extension-less relative
imports in its ESM build, which Node's own resolver rejects. The colour
library, `yaml`, `tsx` and the linter are the kit's `devDependencies`, and the
`design-md` registry item declares the same four, at the same ranges, for a
project.

A seeded palette is a Material-flavoured one — the tonal ramps _are_ the
Material look. For an identity of its own, see the preset above.

