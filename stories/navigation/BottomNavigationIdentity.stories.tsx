import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { extendBottomNavigationRecipe, BottomNavigation } from "@french-tech-homies/design-system/components/BottomNavigation";
import { Folder, House, User } from "lucide-react";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, CUT, expectCut, expectNoHover, expectRing, partOf, style } from "../identity";

/**
 * A project's identity on the kit's navigation bar: its cut corner on the active
 * indicator, a `selected` of its own, and no answer to the pointer.
 */
const meta = {
  title: "MD3/Navigation/Bottom navigation/Project identity",
  component: BottomNavigation,
  parameters: { layout: "padded" },
  args: { items: [] },
} satisfies Meta<typeof BottomNavigation>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  bottomNavigation: extendBottomNavigationRecipe({
    slots: {
      indicator: CUT,
      fill: "bg-tertiary-container",
      stateLayer: "group-data-hovered/bottom-navigation-item:opacity-0",
    },
    variants: {
      selection: {
        selected: {
          icon: "text-on-tertiary-container",
          label: "text-tertiary",
        },
      },
    },
  }),
};
const ITEMS = [
  { id: "home", label: "Home", icon: House },
  { id: "boards", label: "Boards", icon: Folder },
  { id: "people", label: "People", icon: User },
];

export const OwnIndicatorNoHover: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <BottomNavigation items={ITEMS} defaultSelectedKey="home" />
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const item = (name: string) => within(canvasElement).getByRole("button", { name });
    const home = item("Home");
    await expectCut(partOf(home, "bottom-navigation-indicator-box"));
    // What is drawn in the shape takes it: the fill, and the state layer.
    await expectCut(partOf(home, "bottom-navigation-indicator"));
    await expectCut(partOf(home, "state-layer"));
    const label = partOf(home, "bottom-navigation-label");
    await expect(style(label).color).toBe(colorOf(label, "tertiary"));
    // Nothing of Material's `selected` is left, but for how the fill comes.
    await expect(style(label).fontWeight).toBe(
      style(partOf(item("People"), "bottom-navigation-label")).fontWeight,
    );
    const fill = (name: string) => partOf(item(name), "bottom-navigation-indicator");
    await expect(style(fill("Home")).opacity).toBe("1");
    await expect(style(fill("People")).opacity).toBe("0");
    await expectNoHover(item("Boards"), partOf(item("Boards"), "state-layer"));
    await expectRing(home);
  },
};
