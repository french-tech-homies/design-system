<!-- motion -->
- **Chips make room by themselves** in a `ChipGroup` (filter chips) and a
  `ChipSet` (input chips, a few assist chips): they glide when one is added,
  removed or widens. Give the set its chips as direct children, each with a
  `key`, and not a `div` or a fragment around them. A removed chip fades for
  200 ms and is `inert` meanwhile: a test waits for it to go, and code that
  looks for the next chip to focus passes over it
  (`[data-slot=chip]:not([inert])`). Import nothing from `motion` for it.

<!-- named-parts -->
`Chip` and `ChipGroup`
