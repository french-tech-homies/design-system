# Handoff: opening the kit to a project's identity

**This page is frozen**: it is the record of how the components were opened,
and no run adds to it. What a component's recipe holds is written in
[`docs/theming/`](theming/), one page a component, and in the component's part
of the skills (`skills/<skill>/parts/`).

For the sessions that work on this kit, and for the sessions of a project that
uses it (Nemia's board first). It says what the kit is for, the one pattern
that opens a component, how `Button` was done as the worked example, and how
to do the next component. Read `components/Button.tsx` and
`stories/actions/ButtonShape.stories.tsx` beside it, then
`components/IconButton.tsx`, the first done from this page.

Status: `Button` (pull request 112) is the pattern. `IconButton` follows it,
with the provider that gives all recipes at once (`recipes-provider.tsx`) and
the code the components share (`recipe.ts`). The actions, the FAB
menu, whose `connector` is a part Material leaves empty, the selection controls
and the fields follow it too (section 3); the fields share one recipe.
So do Tag, Card and the other parts that were drawn on the server, and the
surfaces, the feedback and the navigation (section 3). The colour pickers'
parts (`components/color/`) are still to do (section 4).

## 1. What the kit is for

Three layers. A project keeps the ones below the one it changes.

| Layer | What it decides | Who owns it | Today |
|---|---|---|---|
| **Identity** | How it looks as this product: colour, type, shape, what a state does to the shape, motion | The project | Colour, type and radii, from `DESIGN.md` |
| **Philosophy** | What the components are, their axes (`variant`, `size`, `shape`) and the default value on each | A design system's specification | Material Design 3, built in |
| **Behaviour** | Accessibility, keyboard, focus, press | React Aria Components | Done, and kept |

The rule that separates the top two:

> **The philosophy says that something happens and gives a default. The
> identity says what it looks like, or turns it off.**

Example: "a pressed button changes shape" is Material's. Which shape it
becomes, or that it stays still, is the project's.

The owner's words (2026-12-22): "people should be able to update the design
without giving up on the library"; "if a button shape has to be interpolated,
and we want the user to supply the shape of that button we should also give
him the ability to supply to what shape they want to morph too, or deactivate
that."

## 2. The pattern

A component stops knowing names. It knows its parts and its axes; a recipe
gives the values, and a project extends the recipe.

1. **One recipe holds every class of the look.** The component's `tv({...})`
   is exported as `<name>Recipe`. No style table lives beside it, and nothing
   is appended after it in code (the press dip was: it is now the `press`
   axis). **A value is whole**: what a name means is in its one entry, never
   spread over `compoundVariants`, or a project that redefines the name gets
   Material's rules back on top of its own. Where a value depends on another
   axis, that axis sets a measure as a CSS variable and the value reads it:
   a rule keyed by the size sets `--button-corner-full`,
   `--button-corner-square` and `--button-corner-pressed`, and
   `round` is `rounded-(--button-corner-full) data-pressed:rounded-(--button-corner-pressed) …`.
   Where a rule must name two values (`filled` as an unselected toggle),
   `extendRecipe` drops it when the project replaces the value it names. So
   the value itself holds the plain look, and each rule only what differs.
2. **A state's effect is part of the value.** Material's `round` is
   `rounded-(--button-corner-full) data-pressed:rounded-(--button-corner-pressed) …`. A
   value that names no `data-pressed:` class does not move. There is no
   separate switch for "morph off". A value tells a press from a menu left
   open by `aria-expanded:`, which React Aria sets beside `data-pressed`.
3. **The component reads its recipe with `useRecipe`**: from its own
   `<Name>RecipeContext`, else from `RecipesProvider` under its key, else
   Material's. The own context defaults to `null`, never to Material's recipe,
   or it would always win over the provider. This is how React Aria hands its
   components their props (`ButtonContext`), and how a project sets its
   router once.
4. **A project extends, it does not copy.** `extend<Name>Recipe({ slots,
   variants, compoundVariants, defaultVariants }, from?)` builds a new recipe
   from the old one's own config, through `extendRecipe` (`recipe.ts`), the one
   copy of that code. It is **not** `tv({ extend })`, which merges
   a value into the one of the same name and leaves Material's pressed
   corners on a project's `round`. A new name is added; a value of a name the
   recipe has **replaces it whole**, the old recipe's rules for that name
   included, on every axis but `size` (rule 8); the project's `compoundVariants` come
   after the recipe's; `defaultVariants` sets the default on any axis.
   **A wrong name throws** where the recipe is made (a part, an axis, a value
   a rule or a default names), since TypeScript misses most of them once the
   values sit in a constant.
5. **Names are open types.** `interface ButtonShapes { round: true; square:
   true }`, and the prop is `keyof ButtonShapes`. A project adds a name by
   module augmentation, in one `.d.ts`, as React Aria does for
   `RouterConfig`.
6. **Props are never defaulted in code, on any axis.** `shape = "round"` or
   `variant = "filled"` in a destructuring defeats the recipe's
   `defaultVariants`. Where the code needs the name (`data-variant`, the icon's
   size, "is it a FAB"), it reads `recipe.defaultVariants`.
7. **A project's variant owes its own rules.** Material's rules for
   `color="error"` name Material's variants. A project's variant says what it
   is in `error` with a compound of its own, and so does one of Material's the
   project replaced; a button that asks a colour its
   variant has no rule for says so as an error in the console, as a name the
   recipe does not have does. It does not throw at render, and reads no
   `process.env`: the kit is source in projects whose `tsc` has no Node types.
8. **What must survive a replaced value is a rule, not part of the value.**
   A size's corner measures and its 48dp target are `compoundVariants` keyed
   by the size, so a project's own height and padding keep them. A rule that
   names a value a project may replace goes with that value: key it by a state
   or a size (`isExtended`), or leave the axis out of what a project may
   replace, as `buttonGroup` does with `variant`.
9. **Every part is asked with every axis.** The root and the inner parts call
   the recipe with the same look (`shape` and `press` included), or a value's
   classes for an inner part follow the default and not the button. A part
   that cannot know a state (the row of segments, for `selection`) is left
   out of what a value of it may name: `RecipeExtension`'s `Reach`.
10. **Read the tokens where the component is.** A measure written as
    `var(--radius-shape-*)` is resolved at the root; write
    `var(--md-sys-shape-corner-*)`, which a part of a page may set for
    itself.

What a project writes, whole:

```tsx
// kit.d.ts
declare module "@/components/ui/ds/components/Button" {
  interface ButtonShapes { cut: true }
  interface ButtonVariants { quiet: true }
}

// identity.tsx, a client file: a recipe is a function, which a server layout
// cannot hand to a client provider
"use client";

const button = extendButtonRecipe({
  variants: {
    shape: { cut: "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel] data-pressed:rounded-tr-[6px] data-pressed:rounded-bl-[6px]" },
    variant: { quiet: { base: "bg-surface-container-high text-on-surface", stateLayer: "bg-on-surface" } },
  },
  compoundVariants: [
    { variant: "quiet", color: "error", class: { base: "text-error", stateLayer: "bg-error" } },
  ],
  defaultVariants: { shape: "cut" },
});

const recipes = { button };   // once, outside the component; `iconButton` and `fabMenu` beside it

export const Identity = ({ children }: { children: React.ReactNode }) => (
  <RecipesProvider recipes={recipes}>{children}</RecipesProvider>
);

// the root
<Identity>{children}</Identity>

// anywhere
<Button>Save</Button>                 // cut, by default
<Button variant="quiet">Later</Button>
<Button shape="round">Material's</Button>
```

For one instance alone there is still `className`, and for a shape with no
name `shape={defineButtonShape("…")}`.

## 3. What was done to `Button`

| Before | After |
|---|---|
| `const styles = tv(...)`, private | `export const buttonRecipe`, plus `ButtonRecipe`, `extendButtonRecipe`, `ButtonRecipeContext` |
| Corners in `cornerStyles[shape][size]`, a table outside the recipe, joined by hand | A `shape` axis (`round`, `square`, `none`) whose values are whole; each size sets the three corner measures they read |
| The press dip appended after the recipe (`pressMotion.all`) | A `press` axis (`dip`, `none`); a standard group asks `none` |
| `shape`, `variant` and `color` defaulted in destructurings | No default in code; the recipe's `defaultVariants` |
| A wrong name drew a button with classes missing | `extendButtonRecipe` throws, and a button naming a value the recipe lacks says so in the console |
| `type ButtonShape = "round" \| "square"`, `CommonVariant` a literal union | `interface ButtonShapes`, `interface ButtonVariants`, open |
| State layer `rounded-[inherit]` | Also `[corner-shape:inherit]`, so it follows a cut corner |
| A FAB's and a grouped button's corners from their own tables | Unchanged; such a button asks the recipe for `shape: "none"` |

Seen in Chromium 153 on the branch's Storybook: the five Material variants
with a cut shape, a project's `quiet` variant, the cut shape as the default
with one button keeping `round`, the focus ring, the outlined variant's line
and the elevation following the cut, a press moving 12 px to 6 px for `cut`
and staying at 12 px for `still`. Each point above has a story with its test
in `stories/actions/ButtonShape.stories.tsx`, and
Material's own Button pictures are unchanged.

The keyboard's ring on a project's shape is asked of every tab stop of those
stories by `.storybook/focus.setup.ts`, as of every story.

### And to `IconButton`

| Before | After |
|---|---|
| Colours in rules keyed by `variant` and `isContained`, `filled` and `tonal` made contained in code | Each variant's value is its plain look, whole; a `container` axis (`own`, `drawn`, `none`) for the prop `isContained`, and rules only for what a toggle or that prop changes |
| `rounded-shape-full` on the root | A `shape` axis: `round`, and `none` for a connected group. Its value holds Material's pressed and selected corners, from the size's measures, as `Button`'s does. Material's square shape is still not built |
| The dip added in code | A `press` axis, as `Button`'s |
| The state layer a `StateLayer` with a colour table in code | A slot, `stateLayer`, tinted by each value; `classNames.stateLayer` |
| `variant` and `size` defaulted in code | The recipe's `defaultVariants` |
| The 48dp target in the size's value | A rule keyed by the size |

A boolean prop whose absence means something else than `false` becomes a named
axis: `tailwind-variants` does not tell the two apart.

A rewrite of a `tv` is proved without pictures: call the old and the new over
every combination of props and compare the sets of classes. For `IconButton`,
720 combinations, and the only differences are classes added with no effect on
what is drawn (the group's name, `shadow-none` on a disabled button, the
invisible `::before` of a larger button in a standard group).

### And to `FabMenu`

| Before | After |
|---|---|
| State layers tinted from two colour tables beside the recipe, their state classes joined in code | Two parts, `fabStateLayer` and `itemStateLayer`, tinted by each `color` value |
| Corners in each size's value (`fabCorners`), and again in the open one | A `shape` axis whose `round` reads `--fab-menu-corner`: a rule keyed by the size sets it, and the open menu's rule sets it again |
| Open and closed as booleans, `isOpen` and `isShown` | A `state` axis (`open`, `closed`) that rules alone name |
| The movement in the fixed classes | A `motion` axis: `grow`, and `none`, which opens and closes at once |
| The dip inside the movement's classes | A `press` axis, as `Button`'s |
| Items straight in the list | Each in a `row`, which keeps still and carries `--fab-menu-index` and `--fab-menu-rank`, with a `connector` beside the item where a recipe gives it a class |
| `color` and `fabSize` defaulted in code | The recipe's `defaultVariants` |

`state` is not written as `aria-expanded:` classes inside the values: a plain
class given by `classNames.fab` does not replace a class under a variant, so
an override that holds today in both states would be lost in the open one.

An axis that turns an exit off hides what leaves (`data-exiting:hidden`):
`useLeaving` waits for every transition in the list, the fade of the item just
pressed included.

### And to the actions and the selection controls

`ButtonGroup`, `SplitButton`, `SegmentedButton`, `Pressable`, `Chip`,
`ChipGroup`, `Link`, `Breadcrumbs`, `Checkbox`, `Radio`, their groups, `Switch`
and `Slider`.

| Before | After |
|---|---|
| A connected group's corners and a standard one's pressed widths in tables beside the recipe, read by `Button` and `IconButton` | `buttonGroupRecipe`: a shape `round` and a press `widen`, which read measures each size sets. A button asks its group with `useButtonGroup` |
| A split button's halves a third kind of group | `splitButtonRecipe`, with a part a half. The halves stand in no group: they are given their corners as a `className`, and `defineButtonShape("")` so that `Button` draws none |
| A FAB's round corners in the variant, the extended FAB's look in the code | A shape `fab` and a state `isExtended` |
| The dip of a chip and a segment in the root's classes | A `press` axis, as `Button`'s, in the recipe alone |
| `isSelected` a boolean axis | `selection`: `unselected`, `selected`, each whole |
| The slider's ends and gap inline styles | Classes on `data-first` and `data-last`, and `--slider-gap` |
| A control's state layer round whatever its target | It inherits the target's radius and `corner-shape`: the focus shows there |

**A component with no axis got none**, but where one state changes several
classes at once (the dip; a group's corners in four states), which no slot
could undo whole.

The proof: old and new rendered to HTML over every combination of props, the
classes of each element compared; then, for what became variables, both drawn
in one page and their computed styles compared under each state's attribute.

### And to `LoadingIndicator`

Its recipe is data, `{ shapes, look, draw }`: which outlines are drawn is not a
class, so `extendLoadingIndicatorRecipe` checks those names itself, and `look`
is the `tv` of its parts, which it extends through `extendRecipe`. The context,
the key and `useRecipe` are as for the others. The names of the shapes are a
closed type, since a new name would have no outline to draw.

A loading `Button` draws the same choice, and must not carry the outlines of a
project that made none. So the recipe carries its own drawing: `draw`, which
`extendLoadingIndicatorRecipe` makes, returns the shapes as a bare svg with no
role and no least size. What a button needs to ask for it (the types, the
context, the key and `useChosenLoadingIndicator`) is
`components/loading-indicator-recipe.ts`, which holds no outline, and the
linter refuses `Button` an import of `LoadingIndicator.tsx`. It costs a button
151 bytes minified. `draw` is a function and not a component: a recipe made
again at each render would otherwise start the motion again each time.

### And to the fields

`TextField`, `NumberField`, `PhoneField`, `Select`, `ComboBox`, `DatePicker`,
`DateRangePicker` and `TimePicker` draw one box, so they have one recipe for
it, under the key `field`; `ImageField`, `DropZone` and `Search` have their own.

| Before | After |
|---|---|
| `fieldStyles`, `datePickerStyles`, `pickerDialogStyles`, exported to be edited | `fieldRecipe`, `datePickerRecipe`, `pickerDialogRecipe`, in the same files, extended by a project |
| Padding, the label's float and the focus lines in rules keyed by `variant` and `kind` | Padding and float are the `kind`'s, which only a rule names, and read measures the variant sets (`--field-inset`, …); the focus lines stay the variant's |
| Corners in each variant | A `shape` axis; `filled` squares the bottom of `round` by a measure |
| The filled indicator a bar over the bottom edge | The bottom border of a layer with the box's corners, so it follows any shape |
| PhoneField's offsets in its own file | A rule of the shared recipe, `component: "phoneField"`, the first of its kind |
| Steppers, country picker, menus, chips, dial: private | A recipe each, under the component's key, with no axis where the component has none |
| Class strings chosen in JSX (the calendar's sizes, the dial's modes) | Axes only a rule may name: `layout`, `mode` |

**A recipe several components share** is keyed by what they share, and one of
them differs by a rule that names it, which comes last and wins. The other way,
a whole recipe per component made from the shared one, was refused: a project
that changes a select's menu alone, under the select's key, would lose its
field's shape there.

**Structure is not look.** `extendRecipe` drops every rule that names a
replaced value, and a new value never had one. What must hold under any look is
therefore keyed by an axis a project does not replace, and reads measures.

The proof without pictures: for the box, whose rules moved, the old and the new
recipe drawn side by side and their computed styles compared in every
combination of variant, kind, icon, affix and state; for the others, whose
strings only moved, the sets of classes.

### And to the parts that were drawn on the server

`Tag`, `Card`, `Badge`, `Divider`, `EmptyState`, `Skeleton`, `ListItem`,
`MenuItem`, `DialogContent` and `TopAppBar`.

| Before | After |
|---|---|
| Drawn on the server | A client part, since a recipe reaches it through a context. `Card`, `Badge`, `EmptyState`, `MenuItem` and `DialogContent` keep a server-safe file in front (section 5) |
| `Tag`'s ten rules keyed by variant and colour | Five colours that set measures, and three variants that read them: a project's colour is one entry |
| `Card`'s elevations a value each | Rules of `elevated`, so that a project's own has none of Material's shadow |
| `CardContent` asked the recipe for nothing | It asks with the look of the card around it, handed down in a private context of `CardView.tsx` |
| `isSelected` a boolean axis in `ListItem` and `MenuItem` | `selection`: `unselected`, `selected` |
| `EmptyState`'s size a class on the drawing | The size of a box, which the drawing fills |
| `TopAppBar`'s type roles in two tables | In each variant's `title` and `subtitle` |

What a component is asked and does not choose (`isDisabled`, `hasMedia`, a
badge's `size`, a divider's `orientation`) is a state: a rule may name it, and
`extend<Name>Recipe` is not typed to give it a value.

The proof: old and new rendered to HTML over every combination of props, the
classes of each element compared, then CI's pictures. A markup test sees
nothing of the server: once, a server page of a Next app passed each of the
five an icon or a function, and answered.

### And to the surfaces, the feedback and the navigation

`Avatar`, `LoadingIndicator` (its classes), `Meter`, `PreviewTrigger`,
`ProgressIndicator`, `Snackbar`, `Tooltip`, `BottomSheet`, `SideSheet`,
`Carousel`, `Modal`, `Disclosure`, `GridList`, `Popover`, `Table`, `Tabs`,
`Tree`, `BottomNavigation`, `NavigationRail`, `NavigationDrawer`, `Toolbar` and
`Menu`. `Dialog` is drawn by `modal` and `dialogContent`, `ContextMenu` by
`menu` and `menuItem`: neither has a key.

| Before | After |
|---|---|
| `menuStyles`, exported and imported by `ContextMenu` | `menuRecipe`, read by both with `useMenu` |
| The indicator behind a selected destination drawn by nested boxes, each with its corners | One part gives the shape (`indicator`; the drawer's `destination`), and the fill, the state layer and the focus inherit it |
| A sheet's, a carousel's or a toolbar's form an axis like another | A state: a rule alone names it, since its geometry and motion hang on it |
| `isSelected` a boolean axis in the navigation and the tabs | `selection`: `unselected`, `selected` |
| How the bottom bar's fill grows and fades part of the selected look | A closed state, `isActive`, so that it outlives a project's `selected` |
| A table cell's alignment left out when not asked | A closed value, `inherit` |
| A disabled tab's 38 % lost to its variant's colour | The last rule of the recipe |

**Motion stays the kit's.** `motion.ts` and `glide.tsx` were not edited: a
part takes its opening and closing from them, whatever its recipe.

The proof: old and new drawn in Chromium over every combination of props, the
classes and attributes of each element compared.

Not done: `ColorArea`, `ColorField`, `ColorPicker`, `ColorSlider` and
`ColorSwatch`, in `components/color/`.

## 4. Doing the next component

For each one, in this order:

1. Read its recipe and list what is outside it: style tables, class strings
   in JSX, literals in `motion.ts` it uses. Move them into the recipe.
2. List its state-to-appearance rules (pressed, selected, hovered, focused →
   shape, elevation, scale). Each becomes classes inside a value, so a value
   can leave it out.
3. Export the recipe, add `extend<Name>Recipe` (over `extendRecipe`),
   `<Name>RecipeContext` (`null` by default) and the component's key:
   `declare module "../recipes-provider" { interface Recipes { … } }`. Name
   `recipe` and `recipes-provider` in its item's `deps`
   (`scripts/build-registry.mjs`): they are listed by hand.
4. Open the name types of each axis as interfaces.
5. Remove every prop default in code that the recipe can hold.
6. Give every part a `data-slot` and a `classNames` key, named as the
   recipe's slot.
7. Add a story that extends the recipe (a new value on each axis, a default
   changed, a state effect left out) and asserts the classes or computed
   styles. One story file per component is enough. What `recipe.ts` and
   `recipes-provider.tsx` do for all (a wrong part or axis refused, a nested
   provider) is proved once, in `ButtonShape.stories.tsx` and
   `RecipesProvider.stories.tsx`.
8. Run `npm run registry:build`, which writes nothing to commit; draw the new
   stories' baselines (`npm run screenshots:update -- <story file>`, or take
   them from the CI run's `screenshots` artifact where Docker cannot run).

An audit of v0.13.0 found, over 67 files: 55 of 57 recipes private; 52 files
type `className` as a string where React Aria takes a function of state; 11
files have `classNames`, against about 40 with several slots; 174 of 258 inner
React Aria parts take no props from the caller; no file reads a React Aria
context. The order first suggested (the Button family, `Link`, `Tag`, `Card`) is
done; the five of `components/color/` are what is left.

## 5. Traps

- **Whole class names.** Tailwind reads the source text: a value is written
  out, never built from parts. The project's recipe file is in the project's
  own scan.
- **`"use client"`.** A recipe context is created in the component's file,
  which is a client file, and the provider's in `recipes-provider.tsx`. Do not
  create contexts in `utils.ts` or `recipe.ts`: server components import them.
- **A server page.** The rule, in one sentence: a component with a recipe is
  drawn by a client part; where it takes a component or a function, inspects
  its children, or exports a function, its own file stays server-safe and
  hands the client part (`<Name>View.tsx`) plain nodes; the primitives have no
  recipe and stay on the server. With `"use client"` on such a file instead, a
  server page that passes it an icon answers 500, and no story shows it:
  Storybook draws in the browser. The front's name goes on the list in
  `scripts/check-components.mjs`. The open name types stay in the front, the
  path a project augments; the client part imports them as types.
- **A part a second component draws** (`CardContent` in a `Card`) does not know
  the first one's variant, and a project's value for that part is lost, in
  silence, unless the first hands its look down.
- **`corner-shape` is not inherited** as a radius is. It is in Chromium, and
  listed for Safari 27.3; Firefox has it in preview only. Elsewhere a bevel
  falls back to a rounded corner of the same radius.
  A shape made of `border-radius` and `corner-shape` keeps the ring (a CSS
  outline), the border and the shadow. A `clip-path` shape cuts all three
  off: it needs the ring and the outline drawn as parts, which is a separate
  piece of work.
- **A project's value replaces Material's value of the same name only if
  the value is whole** (rule 1) and the extension is not `tv({ extend })`
  (rule 4). Check it with a story that redefines a Material name and reads
  the computed style, under a press too. Classes given through `className`
  are merged after the recipe's and win by `tailwind-merge`.
- **A project's corners are its own.** Assert a corner against the variable or
  a value the story wrote, never against Material's number.
- **A component in a group** asks its own recipe for no corners
  (`shape: "none"`) in a connected group and no dip (`press: "none"`) in a
  standard one, whatever the project's defaults, and takes the group's
  (`useButtonGroup`). A project's shape enters a connected group or a split
  button only through that one's recipe. A component another one draws through
  (`SplitButton` through `Button`) cannot be read by it, or the two files
  import each other: it hands its classes down.
- **The root's part is named `base`**, whatever its `data-slot` says, and
  `base` is what a project's plain string (`variant: { quiet: "…" }`) styles.
- **A layer inherits only from its parent.** React Aria puts a
  `role="gridcell"` box, `display: contents`, between a tree's or a grid's row
  and what it holds: `rounded-[inherit]` past it reads that box, so the box is
  given `inherit` too (`Tree.tsx`, the part `item`).
- **A part that clips draws the ring inside** (`-outline-offset-3`), or the
  keyboard's focus is cut off with the corners.
- **A root does not read its own context.** The parts under `Tabs` or `Table`
  read the variant or density around them. The root itself takes its prop, else
  the recipe's default, or one inside another changes look with no recipe given.
- **`StateLayer` cannot have one state left out**: its opacity is one plain
  class, and a `group-hover/<name>:opacity-0` beats every state. A part
  `stateLayer` says its own opacities, the press last.
- **A slot's class loses to a value's.** What a project will want to change
  with `slots` (a gap, a corner) is written in the slot, and a value or a
  state holds only what differs.
- **Typing.** `extend<Name>Recipe` returns the kit's recipe type, so a
  project never casts; the names reach the props through the interfaces
  alone. If the interface is not augmented, `shape="cut"` is a type error
  and still works at run time.
- **The kit's `ds-build` skill** tells a project's agent not to restyle kit
  markup. It must name recipes and their contexts as the supported way, or
  agents will keep copying components.
- **An update overwrites kit files.** A project's recipes, its `.d.ts` and
  its provider are its own files, outside `<ui>/ds/`: an update never
  touches them. That is the point.

## 6. Not decided

- **Decided (owner, 2026-12-23): identity is written in `DESIGN.md` in
  words**, under `## Shapes and variants`, and an agent with the `ds-identity`
  skill writes the recipe file from it. The format does not change, and
  nothing checks that the two agree.
- **Decided, and built: one context per component, and one provider**
  (`recipes-provider.tsx`). The provider imports no component, or it pulls
  the whole kit into every bundle: it holds a plain map in a context of its
  own and each component looks its own key up. A component's own context
  wins over it, wherever each one sits.
- **Decided (owner, 2026-12-23): a replaced value loses Material's rules for
  it in every component**, `Button` included, so that "replaced whole" means
  one thing.
- **Swapping the philosophy.** Opening the values of each axis gets a second
  philosophy most of the way (its own names, its own defaults). The axes
  themselves (`variant`, `shape`), the component set (FAB, Chip) and the
  anatomy are still Material's. That needs a second real philosophy to shape
  it, and is not attempted.
- **`defineButtonShape`**: kept for a one-off. If named values prove enough,
  it can go.

## 7. For a project that uses the kit (Nemia's board)

The board built its own parts beside the kit because the kit could not draw
its cut corner. When a kit release carries this pattern, a part is retired
like this:

1. Take the kit update. Add the project's files: `kit.d.ts` and
   `identity.tsx`, whose `<Identity>` goes at the root, beside React Aria's
   router provider.
2. Write the board's values from its `DESIGN.md`: the cut shape (and its
   pressed form, or none), its variants.
3. Replace the hand-built part by the kit's component, one part per change,
   and compare the pictures.

| Board part | Used in | Needs from the kit |
|---|---|---|
| `CutButton`, `CutPress` | 64 files | Nothing more: `Button` and `IconButton` have the pattern |
| `TextLink` | 59 files | Nothing more: `Link` has the pattern |
| `CutTag`, `MeaningTag`, `OutcomeTag` | 40 files | Nothing more: `Tag` has the pattern, and a project's colour is one entry |
| `CutTextField`, `CutTextArea`, `CutField` | 22 files | Nothing more: the `field` recipe |
| `CutSelect`, `CutComboBox`, `CutSearch` | 11 files | Nothing more: `field`, with `select`, `comboBox` and the search's three |
| `Pager` | 2 files | the kit's pager block |

Until then the board changes nothing: a kit update without this pattern
gives it no reason to drop a part. The board's cut is two opposite corners
(`CUT = 12` in `CutButton.tsx`), which `corner-shape: bevel` draws in
Chromium; check Safari and Firefox before retiring a part, since the fallback
is a rounded corner.
