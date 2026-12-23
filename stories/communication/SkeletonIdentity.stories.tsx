import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import {
  extendSkeletonRecipe,
  Skeleton,
  SkeletonGroup,
} from "@french-tech-homies/design-system/components/Skeleton";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { CUT, expectCut, style } from "../identity";

/**
 * A project's identity on the kit's skeleton: a shape of its own, its default,
 * and no pulse.
 */
const meta = {
  title: "MD3/Communication/Skeleton/Project identity",
  component: Skeleton,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj;

// The project says its names to TypeScript, once.
declare module "@french-tech-homies/design-system/components/Skeleton" {
  interface SkeletonShapes {
    button: true;
  }
}

// Once, outside every component.
const recipes = {
  skeleton: extendSkeletonRecipe({
    slots: { base: "motion-safe:animate-none" },
    variants: { shape: { button: `h-10 w-24 ${CUT}` } },
    defaultVariants: { shape: "button" },
  }),
};

export const OwnShapeStill: Story = {
  render: () => (
    <SkeletonGroup className="flex w-80 items-center gap-4">
      <RecipesProvider recipes={recipes}>
        <Skeleton />
        <Skeleton shape="circle" className="size-10" />
      </RecipesProvider>
      <Skeleton />
    </SkeletonGroup>
  ),
  play: async ({ canvasElement }) => {
    const [own, circle, kits] = canvasElement.querySelectorAll('[data-slot="skeleton"]');
    await expect(own).toHaveAttribute("data-shape", "button");
    await expectCut(own!);
    await expect(style(own!).animationName).toBe("none");
    await expect(style(circle!).animationName).toBe("none");
    await expect(style(kits!).animationName).toBe("pulse");
  },
};
