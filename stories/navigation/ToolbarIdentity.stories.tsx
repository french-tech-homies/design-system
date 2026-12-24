import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { Button } from "@french-tech-homies/design-system/components/Button";
import { IconButton } from "@french-tech-homies/design-system/components/IconButton";
import { extendToolbarRecipe, Toolbar } from "@french-tech-homies/design-system/components/Toolbar";
import { CheckIcon, UserIcon, XIcon } from "@french-tech-homies/design-system/icons";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, partOf, style } from "../identity";

/**
 * A project's identity on the kit's toolbar: a colour of its own, which is the
 * default and which it paints onto the icon buttons in it, and square corners
 * where it floats, by a rule.
 */
const meta = {
  title: "MD3/Navigation/Toolbar/Project identity",
  component: Toolbar,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Toolbar>;

export default meta;
type Story = StoryObj;

// The project says its name to TypeScript, once.
declare module "@french-tech-homies/design-system/components/Toolbar" {
  interface ToolbarColors {
    ink: true;
  }
}

// Once, outside every component.
const recipes = {
  toolbar: extendToolbarRecipe({
    variants: {
      color: {
        ink: {
          base: "bg-inverse-surface text-inverse-on-surface [&_[data-slot=icon-button-icon]]:text-inverse-on-surface",
          fab: "[&_[data-slot=button]]:bg-inverse-surface [&_[data-slot=button]_*]:text-inverse-on-surface",
        },
      },
    },
    compoundVariants: [{ variant: "floating", class: { base: "rounded-none" } }],
    defaultVariants: { color: "ink" },
  }),
};

export const OwnColourByDefault: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Toolbar
        aria-label="Message"
        variant="floating"
        fab={<Button variant="fab" icon={UserIcon} aria-label="Assign" />}
      >
        <IconButton variant="standard" icon={CheckIcon} aria-label="Done" />
        <IconButton variant="standard" icon={XIcon} aria-label="Dismiss" />
      </Toolbar>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const bar = within(canvasElement).getByRole("toolbar");
    await expect(bar).toHaveAttribute("data-color", "ink");
    await expect(style(bar).backgroundColor).toBe(colorOf(bar, "inverse-surface"));
    await expect(style(bar).borderTopLeftRadius).toBe("0px");
    await expect(style(partOf(bar, "icon-button-icon")).color).toBe(
      colorOf(bar, "inverse-on-surface"),
    );
    await expect(
      style(within(canvasElement).getByRole("button", { name: "Assign" })).backgroundColor,
    ).toBe(colorOf(bar, "inverse-surface"));
  },
};
