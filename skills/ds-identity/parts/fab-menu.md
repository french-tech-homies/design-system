<!-- recipes -->
| `fabMenu` | `FabMenu.tsx` | `fab`, `fabStateLayer`, `fabIcons`, `fabIcon`, `closeIcon`, `list`, `row`, `connector`, `item`, `itemStateLayer`, `icon`, `label` | `color`, `size`, `shape`, `motion`, `press` |

<!-- sections -->
### A FAB menu's recipe

`FabMenu` takes one too, under the provider's key `fabMenu`: what its FAB
becomes as the menu opens, how each item is drawn, and a line between them.
The comment on `extendFabMenuRecipe` in `<kit>/components/FabMenu.tsx` gives
the rules whole.

```tsx
const fabMenu = extendFabMenuRecipe({
  slots: {
    list: "pe-10", // room beside the items for the lines
    // From the middle of the item's edge, across and down to the FAB. It
    // comes with its item, on the same wait, and stays whole until its item
    // has left: it then waits for the item's own wait and fade.
    connector:
      "absolute start-full top-1/2 w-3 h-[calc(1.75rem+var(--fab-menu-index)*3.75rem+0.5rem)] border-t border-e border-outline transition-opacity duration-short-3 ease-standard delay-[calc(var(--md3-duration-short-2)*var(--fab-menu-rank))] motion-reduce:transition-none motion-safe:data-exiting:opacity-0 motion-safe:data-exiting:duration-short-1 motion-safe:data-exiting:delay-[calc(var(--md3-duration-short-2)*var(--fab-menu-rank)+var(--md3-duration-short-3))]",
  },
  variants: {
    shape: {
      round: {
        fab: "rounded-none rounded-tr-[16px] rounded-bl-[16px] [corner-shape:bevel]",
        item: "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel]",
      },
    },
    motion: {
      grow: {
        fab: "transition-[border-radius,background-color,color] duration-short-4 ease-standard motion-reduce:transition-none",
        item: "transition-opacity duration-short-3 ease-standard delay-[calc(var(--md3-duration-short-2)*var(--fab-menu-rank))] motion-reduce:transition-none motion-safe:data-exiting:opacity-0",
      },
    },
  },
  compoundVariants: [
    // Open: the cut closes and the colour changes.
    {
      state: "open",
      class: {
        fab: "rounded-tr-[0px] rounded-bl-[0px] bg-tertiary text-on-tertiary",
        fabStateLayer: "bg-on-tertiary",
      },
    },
    { enters: true, class: { item: "motion-safe:starting:opacity-0", connector: "motion-safe:starting:opacity-0" } },
  ],
});
```

- **Parts**: the table above has them all. `row` is an item's place, which
  keeps still; `connector` is drawn beside the item only where it has a class,
  and takes no pointer.
- **Values**: `color` (`primary`, `secondary`, `tertiary`, and the project's,
  named in `FabMenuColors`), `size` (the FAB's: `small`, `medium`, `large`),
  `shape` (`round`), `motion` (`grow`, `none`) and `press` (`dip`, `none`).
  A colour says all four of `fab`, `fabStateLayer`, `item` and
  `itemStateLayer`.
- **States**, which only a rule names: `state: "open"` and `"closed"`, and
  `enters: true` for where an item comes from. A menu that is closing is
  `closed` already: its items and connectors carry `data-exiting`. Open, the
  FAB is 56dp unless a `state: "open"` rule gives another width and height.
- **An item's place**: `--fab-menu-index` counts the items between it and the
  FAB (0 for the nearest), for a length; `--fab-menu-rank` goes from 0 to 1,
  for a delay. The connector's height in the example is half a 56dp item, then
  60dp an item (56 and the gap of 4), then the 8dp over the FAB: an item of
  another height or a label that wraps needs its own sum.
- **Motion**: `defaultVariants: { motion: "none" }` opens and closes at once.
  For another curve alone, `slots.base` sets
  `[--md-sys-motion-easing-expressive-fast-spatial:cubic-bezier(…)]`. A
  replaced `grow` is each part's whole transition, the shadow and the dip
  included, and needs its own `enters: true` rule. Keep each delay and its
  duration at 350 ms together: the items stay until the last connector has
  gone.
