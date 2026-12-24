import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen } from "storybook/test";
import { Button } from "@french-tech-homies/design-system/components/Button";
import { extendPopoverRecipe, Popover, PopoverTrigger } from "@french-tech-homies/design-system/components/Popover";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { CUT, expectCut, style } from "../identity";

/**
 * A project's identity on the kit's popover: its cut corner, and more room
 * around the content.
 */
const meta = {
  title: "MD3/Containment/Popover/Project identity",
  component: Popover,
  parameters: { layout: "centered" },
  args: { children: "" },
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  popover: extendPopoverRecipe({ slots: { base: CUT, content: "p-8" } }),
};

export const OwnSurface: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <PopoverTrigger isOpen>
        <Button variant="outlined">Filters</Button>
        <Popover aria-label="Filters">Nothing to filter yet.</Popover>
      </PopoverTrigger>
    </RecipesProvider>
  ),
  play: async () => {
    const content = await screen.findByRole("dialog", { name: "Filters" });
    await expectCut(content.closest('[data-slot="popover"]')!);
    await expect(style(content).paddingTop).toBe("32px");
  },
};
