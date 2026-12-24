<!-- recipes -->
| `button` | `Button.tsx` | `stateLayer`, `content`, `icon`, `label` | `variant`, `size`, `shape`, `color`, `press` |

<!-- rules -->
- A FAB takes no default shape: its corners are `Button`'s shape `fab`
  (`variants: { shape: { fab: cut } }`), which win over corners written in
  a variant `fab`.
