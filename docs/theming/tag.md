# Tag

What a recipe is, how it is given and what every one follows:
[Theming](../theming.md#a-components-recipe-shapes-variants-and-defaults-of-your-own).

| Key | Parts beside `base` | Axes (**default**) |
| --- | --- | --- |
| `tag` | `label` | `variant` (**tonal**), `color` (**secondary**) |

**A tag's colour is one entry**, which works in every variant: it sets the
measures the variants read. The two of the outline may be left out.

```tsx
// kit.d.ts
declare module "@/components/ui/ds/components/Tag" {
  interface TagColors { waiting: true }
}

// identity.tsx, in `recipes` as `tag`
const tag = extendTagRecipe({
  variants: {
    color: {
      waiting:
        "[--tag-tonal:#ffe08a] [--tag-on-tonal:#3d2e00] [--tag-filled:#7a5c00] [--tag-on-filled:#ffffff] [--tag-outline:#7a5c00] [--tag-on-outline:#7a5c00]",
    },
  },
});

// anywhere
<Tag color="waiting">Waiting</Tag>
<Tag color="waiting" variant="outlined">Waiting</Tag>
```
