import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import {
  extendTopAppBarRecipe,
  TopAppBar,
} from "@french-tech-homies/design-system/components/TopAppBar";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, partOf, style } from "../identity";

/**
 * A project's identity on the kit's top app bar: a `large` of its own, its
 * title's type included, which is also its default.
 */
const meta = {
  title: "MD3/Navigation/TopAppBar/Project identity",
  component: TopAppBar,
  parameters: { layout: "fullscreen" },
  args: { title: "Orders" },
} satisfies Meta<typeof TopAppBar>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  topAppBar: extendTopAppBarRecipe({
    slots: { subtitle: "text-tertiary" },
    variants: {
      variant: {
        large: {
          base: "h-[130px] border-b-2 border-tertiary",
          title: "text-[40px] leading-[44px] uppercase",
        },
      },
    },
    defaultVariants: { variant: "large" },
  }),
};

export const OwnLarge: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <TopAppBar title="Orders" subtitle="Tonight" />
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const bar = partOf(canvasElement, "top-app-bar");
    await expect(bar).toHaveAttribute("data-variant", "large");
    await expect(bar.getBoundingClientRect().height).toBe(130);
    await expect(style(bar).borderBottomColor).toBe(colorOf(bar, "tertiary"));
    const title = partOf(bar, "top-app-bar-headline");
    await expect(style(title).fontSize).toBe("40px");
    await expect(style(title).textTransform).toBe("uppercase");
    await expect(style(partOf(bar, "top-app-bar-subtitle")).color).toBe(colorOf(bar, "tertiary"));
  },
};
