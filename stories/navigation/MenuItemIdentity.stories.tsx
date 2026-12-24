import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import Button from "@french-tech-homies/design-system/components/Button";
import { Menu } from "@french-tech-homies/design-system/components/Menu";
import {
  extendMenuItemRecipe,
  MenuItem,
} from "@french-tech-homies/design-system/components/MenuItem";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, partOf, style } from "../identity";
import { realPointer } from "../interactions/real-pointer";
import { settled } from "../settled";

/**
 * A project's identity on the kit's menu item, read on the rows a `Menu`
 * draws: a `selected` of its own, and no answer to the pointer.
 */
const meta = {
  title: "MD3/Navigation/Menu item/Project identity",
  component: MenuItem,
  parameters: { layout: "centered" },
  args: { label: "Newest" },
} satisfies Meta<typeof MenuItem>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  menuItem: extendMenuItemRecipe({
    slots: { stateLayer: "group-hover:opacity-0" },
    variants: {
      selection: { selected: { base: "border-l-4 border-tertiary", label: "text-tertiary" } },
    },
  }),
};

export const InAMenu: Story = {
  // The menu is clicked open: see .storybook/screenshot.setup.ts.
  parameters: { screenshot: { placeAgain: true } },
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Menu
        triggerButton={<Button>Sort</Button>}
        items={[
          { id: "new", label: "Newest" },
          { id: "old", label: "Oldest" },
        ]}
        selectionMode="single"
        defaultSelectedKeys={["new"]}
      />
    </RecipesProvider>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Sort" }));
    const row = async (name: string) =>
      partOf(await screen.findByRole("menuitemradio", { name }), "menu-item-content");
    const selected = await row("Newest");
    await expect(style(selected).borderLeftColor).toBe(colorOf(selected, "tertiary"));
    await expect(style(selected).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    await expect(style(partOf(selected, "menu-item-label")).color).toBe(
      colorOf(selected, "tertiary"),
    );
    const pointer = await realPointer();
    if (!pointer) return;
    const other = await row("Oldest");
    await pointer.hover(other);
    await waitFor(() => expect(other.matches(":hover")).toBe(true));
    // React Aria moves the focus to the row under the pointer: that layer, for
    // the keyboard alone, stays away too.
    await waitFor(() => expect(other.closest('[role="menuitemradio"]')).toHaveFocus());
    await settled();
    await expect(style(partOf(other, "state-layer")).opacity).toBe("0");
  },
};
