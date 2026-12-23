import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import EmptyState, {
  extendEmptyStateRecipe,
} from "@french-tech-homies/design-system/components/EmptyState";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { Inbox } from "lucide-react";
import { colorOf, partOf, style } from "../identity";

/**
 * A project's identity on the kit's empty state: a size of its own, its
 * default, whose drawing fills the box it gives, and the kit's `sm` replaced.
 */
const meta = {
  title: "MD3/Communication/Empty state/Project identity",
  component: EmptyState,
  parameters: { layout: "centered" },
  args: { title: "Nothing here" },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj;

// The project says its names to TypeScript, once.
declare module "@french-tech-homies/design-system/components/EmptyState" {
  interface EmptyStateSizes {
    tiny: true;
  }
}

// Once, outside every component.
const recipes = {
  emptyState: extendEmptyStateRecipe({
    slots: { base: "w-80", title: "text-tertiary" },
    variants: { size: { tiny: { base: "p-[10px]", media: "size-[30px]" }, sm: { base: "p-[14px]" } } },
    defaultVariants: { size: "tiny" },
  }),
};

export const OwnSize: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="flex flex-col gap-4">
        <EmptyState title="Nothing here" description="Orders land here." media={Inbox} />
        <EmptyState title="Small" size="sm" media={Inbox} />
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const [own, small] = canvasElement.querySelectorAll('[data-slot="empty-state"]');
    if (!own || !small) throw new Error("two empty states");
    await expect(own).toHaveAttribute("data-size", "tiny");
    await expect(style(own).padding).toBe("10px");
    const drawing = partOf(own, "empty-state-media").querySelector("svg")!;
    await expect(drawing.getBoundingClientRect().width).toBe(30);
    await expect(drawing.getBoundingClientRect().height).toBe(30);
    await expect(style(partOf(own, "empty-state-title")).color).toBe(colorOf(own, "tertiary"));
    // Replaced whole: none of the kit's `sm` space is left under the drawing.
    await expect(style(small).padding).toBe("14px");
    await expect(style(partOf(small, "empty-state-media-container")).marginBottom).toBe("0px");
  },
};
