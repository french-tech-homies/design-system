import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import {
  Divider,
  extendDividerRecipe,
} from "@french-tech-homies/design-system/components/Divider";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, style } from "../identity";

/**
 * A project's identity on the kit's divider: a variant of its own, thicker in
 * either orientation, and its default.
 */
const meta = {
  title: "MD3/Communication/Divider/Project identity",
  component: Divider,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj;

// The project says its names to TypeScript, once.
declare module "@french-tech-homies/design-system/components/Divider" {
  interface DividerVariants {
    strong: true;
  }
}

// Once, outside every component.
const recipes = {
  divider: extendDividerRecipe({
    variants: { variant: { strong: "bg-outline" } },
    compoundVariants: [
      { variant: "strong", orientation: "horizontal", class: "h-[3px]" },
      { variant: "strong", orientation: "vertical", class: "w-[3px]" },
    ],
    defaultVariants: { variant: "strong" },
  }),
};

export const OwnVariant: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="flex h-24 w-80 gap-4">
        <div className="flex flex-1 flex-col justify-center gap-6">
          <Divider />
          <Divider variant="inset" />
        </div>
        <Divider orientation="vertical" />
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const [row, inset, column] = canvasElement.querySelectorAll('[data-slot="divider"]');
    await expect(row).toHaveAttribute("data-variant", "strong");
    await expect(style(row!).backgroundColor).toBe(colorOf(row!, "outline"));
    await expect(style(row!).height).toBe("3px");
    await expect(style(column!).width).toBe("3px");
    await expect(style(inset!).height).toBe("1px");
    await expect(style(inset!).marginInlineStart).toBe("16px");
  },
};
