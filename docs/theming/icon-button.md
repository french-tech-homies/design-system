# IconButton

What a recipe is, how it is given and what every one follows:
[Theming](../theming.md#a-components-recipe-shapes-variants-and-defaults-of-your-own).

| Key | Parts beside `base` | Axes (**default**) |
| --- | --- | --- |
| `iconButton` | `stateLayer`, `icon` | `variant` (**filled**), `size` (**small**), `shape` (**round**), `press` (**dip**), `container` |

- **An icon button's variant says what it is in each state**, with a rule
  each, and nothing warns of one left out. `selection: "selected"`: without
  it a toggle looks the same on and off. `container: "none"` and `"drawn"`,
  what `isContained` asks: without them the prop changes nothing.
  `isDisabled: true`: without it a disabled button has Material's grey
  container, a transparent variant included.
