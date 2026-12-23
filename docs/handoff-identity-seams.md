# Handoff: opening the kit to a project's identity

For the sessions that work on this kit, and for the sessions of a project that
uses it (Nemia's board first). It says what the kit is for, the one pattern
that opens a component, how `Button` was done as the worked example, and how
to do the next component. Read `components/Button.tsx` and
`stories/actions/ButtonShape.stories.tsx` beside it.

Status: a proof of concept on the branch `poc/button-shape` (pull request
112). `Button` only. Nothing here is released.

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
   is exported as `<name>Recipe`. No style table lives beside it: a table
   keyed by two axes becomes `compoundVariants`.
2. **A state's effect is part of the value.** Material's `round` is
   `rounded-shape-full data-pressed:rounded-shape-small …`. A value that
   names no `data-pressed:` class does not move. There is no separate switch
   for "morph off".
3. **The component reads its recipe from a context** whose default is
   Material's: `<Name>RecipeContext`. This is how React Aria hands its
   components their props (`ButtonContext`), and how a project sets its
   router once.
4. **A project extends, it does not copy.** `extend<Name>Recipe({ variants,
   compoundVariants, defaultVariants })` is `tv({ extend })` with the kit's
   merge rules. A value of the same name replaces Material's; a new name is
   added; `defaultVariants` makes it the default for every instance.
5. **Names are open types.** `interface ButtonShapes { round: true; square:
   true }`, and the prop is `keyof ButtonShapes`. A project adds a name by
   module augmentation, in one `.d.ts`, as React Aria does for
   `RouterConfig`.
6. **Props are never defaulted in code.** `shape = "round"` in a
   destructuring defeats the recipe's `defaultVariants`. Pass `undefined`
   through and let the recipe decide; read the resolved name from
   `recipe.defaultVariants` where an attribute needs it (`data-shape`).

What a project writes, whole:

```tsx
// kit.d.ts
declare module "@/components/ui/ds/components/Button" {
  interface ButtonShapes { cut: true }
  interface ButtonVariants { quiet: true }
}

// kit.recipes.ts
export const button = extendButtonRecipe({
  variants: {
    shape: { cut: "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel] data-pressed:rounded-tr-[6px] data-pressed:rounded-bl-[6px]" },
    variant: { quiet: { base: "bg-surface-container-high text-on-surface", stateLayer: "bg-on-surface" } },
  },
  defaultVariants: { shape: "cut" },
});

// the root
<ButtonRecipeContext.Provider value={button}>{children}</ButtonRecipeContext.Provider>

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
| Corners in `cornerStyles[shape][size]`, a table outside the recipe, joined by hand | A `shape` axis (`round`, `square`, `none`) and ten `compoundVariants` by shape and size |
| `shape = "round"` defaulted in two destructurings | No default in code; `defaultVariants.shape` |
| `type ButtonShape = "round" \| "square"`, `CommonVariant` a literal union | `interface ButtonShapes`, `interface ButtonVariants`, open |
| State layer `rounded-[inherit]` | Also `[corner-shape:inherit]`, so it follows a cut corner |
| A FAB's and a grouped button's corners from their own tables | Unchanged; such a button asks the recipe for `shape: "none"` |

Seen in Chromium 153 on the branch's Storybook: the five Material variants
with a cut shape, a project's `quiet` variant, the cut shape as the default
with one button keeping `round`, the focus ring, the outlined variant's line
and the elevation following the cut, a press moving 12 px to 6 px for `cut`
and staying at 12 px for `still`. `tsc --noEmit` passes.

Not done on the branch: screenshot baselines, play tests, the docs, and every
other component.

## 4. Doing the next component

For each one, in this order:

1. Read its recipe and list what is outside it: style tables, class strings
   in JSX, literals in `motion.ts` it uses. Move them into the recipe.
2. List its state-to-appearance rules (pressed, selected, hovered, focused →
   shape, elevation, scale). Each becomes classes inside a value, so a value
   can leave it out.
3. Export the recipe, add `extend<Name>Recipe` and `<Name>RecipeContext`.
4. Open the name types of each axis as interfaces.
5. Remove every prop default in code that the recipe can hold.
6. Give every part a `data-slot` and a `classNames` key, named as the
   recipe's slot.
7. Add a story that extends the recipe (a new value on each axis, a default
   changed, a state effect left out) and asserts the classes or computed
   styles. One story file per component is enough.
8. Run `npm run registry:build` and commit `RELEASE.json`; draw the new
   stories' baselines (`npm run screenshots:update -- <story file>`, or take
   them from the CI run's `screenshots` artifact where Docker cannot run).

An audit of v0.13.0 found, over 67 files: 55 of 57 recipes private; 52 files
type `className` as a string where React Aria takes a function of state; 11
files have `classNames`, against about 40 with several slots; 174 of 258 inner
React Aria parts take no props from the caller; no file reads a React Aria
context. Suggested order: the Button family (`IconButton`, `Chip`,
`SegmentedButton`, `SplitButton`, `ButtonGroup`, whose corner tables are in
`ButtonGroup.tsx` and `motion.ts`), then `Tag`, the fields (`field-styles.ts`
is already an exported style module), `Select`, `Link`, `Card`, then the rest.

## 5. Traps

- **Whole class names.** Tailwind reads the source text: a value is written
  out, never built from parts. The project's recipe file is in the project's
  own scan.
- **`"use client"`.** A recipe context is created in the component's file,
  which is a client file. Do not create contexts in `utils.ts`: server
  components import it.
- **`corner-shape` is not inherited** as a radius is, and is Chromium only
  today. Elsewhere a bevel falls back to a rounded corner of the same radius.
  A shape made of `border-radius` and `corner-shape` keeps the ring (a CSS
  outline), the border and the shadow. A `clip-path` shape cuts all three
  off: it needs the ring and the outline drawn as parts, which is a separate
  piece of work.
- **A project's value replaces, it does not merge with, Material's value of
  the same name**; classes given through `className` are merged after the
  recipe's and win by `tailwind-merge`.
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

- **Where identity is written for an agent.** `DESIGN.md` (Google Labs'
  format) has colours, typography and `rounded` (five radii). It has no place
  for a corner style, a per-state shape or motion; its component entries
  flatten states into separate names (`button-primary-hover`) and allow eight
  properties. Either the kit's generator reads an extension block and writes
  the project's recipes, or the `ds-theme` skill writes the recipe file
  directly. The second needs no change to the format.
- **One provider for all recipes**, or one context per component as here.
  Per component matches React Aria; a `KitProvider recipes={{ button, chip
  }}` is less to write. It can be added over the contexts later.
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

1. Take the kit update. Add the project's files: `kit.d.ts`,
   `kit.recipes.ts`, and the providers at the root, beside React Aria's
   router provider.
2. Write the board's values from its `DESIGN.md`: the cut shape (and its
   pressed form, or none), its variants.
3. Replace the hand-built part by the kit's component, one part per change,
   and compare the pictures.

| Board part | Used in | Needs from the kit |
|---|---|---|
| `CutButton`, `CutPress` | 64 files | `Button` (this pattern), `IconButton` |
| `TextLink` | 59 files | `Link` recipe |
| `CutTag`, `MeaningTag`, `OutcomeTag` | 40 files | `Tag` recipe, a project colour |
| `CutTextField`, `CutTextArea`, `CutField` | 22 files | field recipes (`field-styles.ts`) |
| `CutSelect`, `CutComboBox`, `CutSearch` | 11 files | `Select`, `ComboBox`, `Search` recipes |
| `Pager` | 2 files | the kit's pager block |

Until then the board changes nothing: a kit update without this pattern
gives it no reason to drop a part. The board's cut is two opposite corners
(`CUT = 12` in `CutButton.tsx`), which `corner-shape: bevel` draws in
Chromium; check Safari and Firefox before retiring a part, since the fallback
is a rounded corner.
