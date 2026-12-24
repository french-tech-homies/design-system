# GrowSurface

What a recipe is, how it is given and what every one follows:
[Theming](../theming.md#a-components-recipe-shapes-variants-and-defaults-of-your-own).

| Key | Parts beside `base` | Axes (**default**) |
| --- | --- | --- |
| `growSurface` | `surface`, `head`, `close`, `title`, `body` | none |

**A surface that grows in place** (`extendGrowSurfaceRecipe`, the provider's key
`growSurface`) has its look on `surface`, never on `base`: that part is what
grows, from the trigger's own corners, colour and outline to these.

```tsx
const growSurface = extendGrowSurfaceRecipe({
  slots: {
    // The ground of an outlined field's label, where the surface's colour changes.
    base: "[--md3-field-notch:var(--md-sys-color-surface-container)]",
    surface:
      "rounded-none rounded-tr-[16px] [corner-shape:bevel] border border-outline bg-surface-container shadow-none",
  },
});
```

A rule may name `head`, `trigger` (the trigger's row, with the cross) or
`title`. `stories/containment/GrowSurfaceIdentity.stories.tsx` draws one.
