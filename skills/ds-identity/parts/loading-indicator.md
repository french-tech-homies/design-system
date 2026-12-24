<!-- recipes -->
| `loadingIndicator` | `LoadingIndicator.tsx` | `svg`, `container`, `activeIndicator` | `variant` (no new name), and `shapes`, below |

<!-- sections -->
### The loading indicator's shapes

**The loading indicator's shapes** are chosen the same way. Material's
indicator morphs through seven shapes; a project may keep one, or a few in its
own order. Ask which, write it in words under `## Shapes and variants`
("Loading: the sunny shape alone, turning."), then add it to the recipe file:

```tsx
const loadingIndicator = extendLoadingIndicatorRecipe({ shapes: ["sunny"] });
const recipes = { button, iconButton, loadingIndicator };
```

- The seven names, in Material's order: `soft-burst`, `9-sided-cookie`,
  `pentagon`, `pill`, `sunny`, `4-sided-cookie`, `oval`. There is no eighth: a
  shape of the project's own is asked of the kit.
- One shape turns without morphing. A shape with many equal sides (`sunny`,
  the cookies) hardly seems to turn at 24 px, nor at the 20 px it has in a
  small button: look at it at the size used.
- Put first the shape that could stand alone: it is what reduced motion
  shows, still, and what Safari turns without morphing.
- One indicator chooses for itself with `shapes={["pill", "oval"]}`.
- The choice reaches every loading `Button` (`isLoading`) under the provider:
  a link, a toggle, a FAB and a dialog's actions too. The shapes stand in the
  icon's place, at its size (20 px in the two smaller sizes) and in the
  button's own colour. There is no second switch: a recipe that changes only
  the indicator's colours gives the buttons Material's seven.
- With no `loadingIndicator` in the recipes, a loading button keeps its round
  arc, while `LoadingIndicator` draws Material's seven. To have the seven in
  the buttons too, give `loadingIndicatorRecipe` itself, from
  `<kit>/components/LoadingIndicator.tsx`.
