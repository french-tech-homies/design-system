# FabMenu

What a recipe is, how it is given and what every one follows:
[Theming](../theming.md#a-components-recipe-shapes-variants-and-defaults-of-your-own).

| Key | Parts beside `base` | Axes (**default**) |
| --- | --- | --- |
| `fabMenu` | `fab`, `fabStateLayer`, `fabIcons`, `fabIcon`, `closeIcon`, `list`, `row`, `connector`, `item`, `itemStateLayer`, `icon`, `label` | `color` (**primary**), `size` (**medium**), `shape` (**round**), `motion` (**grow**, `none`), `press` (**dip**) |

**A FAB menu** is extended with `extendFabMenuRecipe` and given to
`RecipesProvider` as `fabMenu`, as every recipe is. It adds what a menu has:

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
