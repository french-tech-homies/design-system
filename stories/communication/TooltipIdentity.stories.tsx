import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, waitFor } from "storybook/test";
import { Button } from "@french-tech-homies/design-system/components/Button";
import { extendTooltipRecipe, Tooltip, TooltipTrigger } from "@french-tech-homies/design-system/components/Tooltip";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, CUT, expectCut, style } from "../identity";

/**
 * A project's identity on the kit's tooltip: a `plain` of its own, and, in
 * another project, `rich` where the tooltip does not say.
 */
const meta = {
  title: "MD3/Communication/Tooltip/Project identity",
  component: TooltipTrigger,
  parameters: { layout: "centered" },
  args: { children: "" },
} satisfies Meta<typeof TooltipTrigger>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const cut = {
  tooltip: extendTooltipRecipe({
    variants: {
      variant: { plain: { base: `${CUT} bg-tertiary text-on-tertiary px-3 py-2`, arrow: "fill-tertiary" } },
    },
  }),
};
const rich = { tooltip: extendTooltipRecipe({ defaultVariants: { variant: "rich" } }) };

export const OwnPlainAndRichByDefault: Story = {
  render: () => (
    <div className="flex h-40 items-center gap-32">
      <RecipesProvider recipes={cut}>
        <TooltipTrigger isOpen>
          <Button variant="text">Export</Button>
          <Tooltip showArrow>Its own plain</Tooltip>
        </TooltipTrigger>
      </RecipesProvider>
      <RecipesProvider recipes={rich}>
        <TooltipTrigger isOpen>
          <Button variant="text">Share</Button>
          <Tooltip>Rich by default</Tooltip>
        </TooltipTrigger>
      </RecipesProvider>
    </div>
  ),
  play: async () => {
    const tip = (text: string) =>
      screen.getByText(text).closest<HTMLElement>('[data-slot="tooltip"]')!;
    const own = await waitFor(() => tip("Its own plain"));
    await expectCut(own);
    await expect(style(own).backgroundColor).toBe(colorOf(own, "tertiary"));
    // Nothing of Material's plain is left: its greatest width went with it.
    await expect(style(own).maxWidth).toBe("none");
    // The default decides where it opens too.
    const other = tip("Rich by default");
    await expect(other).toHaveAttribute("data-variant", "rich");
    await expect(other).toHaveAttribute("data-placement", "bottom");
  },
};
