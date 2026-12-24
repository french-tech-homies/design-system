# Button

What a recipe is, how it is given and what every one follows:
[Theming](../theming.md#a-components-recipe-shapes-variants-and-defaults-of-your-own).

| Key | Parts beside `base` | Axes (**default**) |
| --- | --- | --- |
| `button` | `stateLayer`, `content`, `icon`, `label` | `variant` (**filled**), `size` (**small**), `shape` (**round**, `square`; `fab` for a FAB), `color` (**primary**), `press` (**dip**) |

- **A FAB's corners are `Button`'s shape `fab`**, which a default shape does
  not change: `variants: { shape: { fab: cut } }` gives it to the FAB and the
  extended FAB. A FAB's own read `--fab-corner`, which its size sets (12, 16 or
  28dp in Material's), in `Button` and `FabMenu` alike.

A FAB's corners are the shape `fab`, and win over corners written in a variant
`fab` of the project's.
