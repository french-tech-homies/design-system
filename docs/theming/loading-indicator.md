# LoadingIndicator

What a recipe is, how it is given and what every one follows:
[Theming](../theming.md#a-components-recipe-shapes-variants-and-defaults-of-your-own).

| Key | Parts beside `base` | Axes (**default**) |
| --- | --- | --- |
| `loadingIndicator` | `svg`, `container`, `activeIndicator` | `variant` (**default**, `contained`), and `shapes`, below |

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

The shape names are kept by an update too, and a release that renames one lists
it as a break.
