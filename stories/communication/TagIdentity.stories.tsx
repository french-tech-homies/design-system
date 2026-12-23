import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { extendTagRecipe, Tag } from "@french-tech-homies/design-system/components/Tag";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, CUT, expectCut, style } from "../identity";

/**
 * A project's identity on the kit's tag: a colour written once that works in
 * every variant, a variant that draws the kit's colours, a cut corner, and
 * both defaults its own.
 */
const meta = {
  title: "MD3/Communication/Tag/Project identity",
  component: Tag,
  parameters: { layout: "centered" },
  args: { children: "Waiting" },
} satisfies Meta<typeof Tag>;

export default meta;
type Story = StoryObj;

// The project says its names to TypeScript, once.
declare module "@french-tech-homies/design-system/components/Tag" {
  interface TagVariants {
    underlined: true;
  }
  interface TagColors {
    waiting: true;
  }
}

// Once, outside every component.
const recipes = {
  tag: extendTagRecipe({
    slots: { base: CUT },
    variants: {
      color: {
        waiting:
          "[--tag-tonal:rgb(255,224,138)] [--tag-on-tonal:rgb(61,46,0)] [--tag-filled:rgb(102,76,0)] [--tag-on-filled:rgb(255,255,255)] [--tag-outline:rgb(102,76,0)] [--tag-on-outline:var(--md-sys-color-on-surface)]",
      },
      variant: {
        underlined:
          "bg-surface text-on-surface border-b-2 border-[color:var(--tag-filled)]",
      },
    },
    defaultVariants: { variant: "underlined", color: "waiting" },
  }),
};

export const OwnColourInEveryVariant: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="flex gap-3">
        <Tag variant="tonal" color="waiting">Tonal</Tag>
        <Tag variant="filled" color="waiting">Filled</Tag>
        <Tag variant="outlined" color="waiting">Outlined</Tag>
        <Tag>By default</Tag>
        <Tag color="error">Kit colour</Tag>
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const tag = (name: string) =>
      within(canvasElement).getByText(name).closest<HTMLElement>('[data-slot="tag"]')!;
    await expect(style(tag("Tonal")).backgroundColor).toBe("rgb(255, 224, 138)");
    await expect(style(tag("Tonal")).color).toBe("rgb(61, 46, 0)");
    await expect(style(tag("Filled")).backgroundColor).toBe("rgb(102, 76, 0)");
    await expect(style(tag("Filled")).color).toBe("rgb(255, 255, 255)");
    await expect(style(tag("Outlined")).borderTopColor).toBe("rgb(102, 76, 0)");
    await expect(style(tag("Outlined")).color).toBe(colorOf(tag("Outlined"), "on-surface"));
    await expectCut(tag("Tonal"));
    // Both defaults, and the project's variant in one of the kit's colours.
    await expect(tag("By default")).toHaveAttribute("data-variant", "underlined");
    await expect(tag("By default")).toHaveAttribute("data-color", "waiting");
    await expect(style(tag("By default")).borderBottomColor).toBe("rgb(102, 76, 0)");
    await expect(style(tag("Kit colour")).borderBottomColor).toBe(colorOf(tag("Kit colour"), "error"));
  },
};
