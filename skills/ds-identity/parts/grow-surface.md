<!-- recipes -->
| `growSurface` | `GrowSurface.tsx` | `surface`, `head`, `close`, `title`, `body` | none |

<!-- sections -->
### A grow surface's recipe

**A grow surface's look goes on `surface`, never on `base`**: its corners,
colour, outline and shadow are what grows out of the trigger. A surface of
another colour also says it to the fields it holds, on `base`:
`[--md3-field-notch:var(--md-sys-color-surface-container)]`.
