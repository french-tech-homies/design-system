<!-- recipes -->
| `tag` | `Tag.tsx` | `label` | `variant`, `color` |

<!-- rules -->
- A tag's colour is one entry that works in every variant: it sets
  `--tag-tonal`, `--tag-on-tonal`, `--tag-filled`, `--tag-on-filled`, and,
  where the outline is coloured too, `--tag-outline` and
  `--tag-on-outline`:
  `extendTagRecipe({ variants: { color: { waiting: "[--tag-tonal:#ffe08a] [--tag-on-tonal:#3d2e00] …" } } })`.
  Name it in `TagColors`. Each text colour reads on its ground at 4.5:1.
