import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { extendNavigationDrawerRecipe, NavigationDrawer } from "@french-tech-homies/design-system/components/NavigationDrawer";
import { Folder, House, User } from "lucide-react";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, CUT, expectCut, expectNoHover, expectRing, partOf, style } from "../identity";

/**
 * A project's identity on the kit's navigation drawer: its cut corner on the row,
 * which is the active indicator whole, a `selected` of its own, and no answer to
 * the pointer.
 */
const meta = {
  title: "MD3/Navigation/NavigationDrawer/Project identity",
  component: NavigationDrawer,
  parameters: { layout: "padded" },
  args: { items: [] },
} satisfies Meta<typeof NavigationDrawer>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  navigationDrawer: extendNavigationDrawerRecipe({
    slots: {
      destination: CUT,
      stateLayer: "group-data-hovered/navigation-drawer-item:opacity-0",
    },
    variants: {
      selection: {
        selected: {
          destination: "bg-tertiary-container",
          icon: "text-on-tertiary-container",
          label: "text-on-tertiary-container",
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

export const OwnRowNoHover: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="h-80">
        <NavigationDrawer items={ITEMS} defaultSelectedKey="home" headline="Acme" />
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const item = (name: string) => within(canvasElement).getByRole("button", { name });
    const home = item("Home");
    // The whole row is the indicator.
    await expectCut(home);
    await expectCut(partOf(home, "state-layer"));
    await expect(style(home).backgroundColor).toBe(colorOf(home, "tertiary-container"));
    await expect(style(partOf(home, "navigation-drawer-label")).color).toBe(
      colorOf(home, "on-tertiary-container"),
    );
    await expectNoHover(item("Boards"), partOf(item("Boards"), "state-layer"));
    await expectRing(home);
  },
};
