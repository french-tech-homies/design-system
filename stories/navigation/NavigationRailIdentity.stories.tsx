import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { extendNavigationRailRecipe, NavigationRail } from "@french-tech-homies/design-system/components/NavigationRail";
import { Folder, House, User } from "lucide-react";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, CUT, expectCut, expectNoHover, expectRing, partOf, style } from "../identity";

/**
 * A project's identity on the kit's navigation rail: its cut corner on the active
 * indicator, collapsed and expanded, a `selected` of its own, whose label a rule
 * colours again where it stands on the indicator, and no answer to the pointer.
 */
const meta = {
  title: "MD3/Navigation/NavigationRail/Project identity",
  component: NavigationRail,
  parameters: { layout: "padded" },
  args: { items: [] },
} satisfies Meta<typeof NavigationRail>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  navigationRail: extendNavigationRailRecipe({
    slots: {
      indicator: CUT,
      stateLayer: "group-hover/navigation-rail-item:opacity-0",
    },
    variants: {
      selection: {
        selected: {
          indicator: "bg-tertiary-container",
          icon: "text-on-tertiary-container",
          label: "text-tertiary",
        },
      },
    },
    compoundVariants: [
      { selection: "selected", isExpanded: true, class: { label: "text-on-tertiary-container" } },
    ],
  }),
};
const ITEMS = [
  { id: "home", label: "Home", icon: House },
  { id: "boards", label: "Boards", icon: Folder },
  { id: "people", label: "People", icon: User },
];

export const OwnIndicatorInBothStates: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="flex h-80 gap-6">
        <NavigationRail aria-label="Collapsed" items={ITEMS} defaultSelectedKey="home" />
        <NavigationRail aria-label="Expanded" items={ITEMS} defaultSelectedKey="home" isExpanded />
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const item = (rail: string, name: string) =>
      within(within(canvasElement).getByRole("navigation", { name: rail })).getByRole("button", {
        name,
      });
    for (const [rail, role] of [
      ["Collapsed", "tertiary"],
      ["Expanded", "on-tertiary-container"],
    ] as const) {
      const home = item(rail, "Home");
      const indicator = partOf(home, "navigation-rail-indicator");
      await expectCut(indicator);
      await expectCut(partOf(home, "state-layer"));
      await expect(style(indicator).backgroundColor).toBe(colorOf(home, "tertiary-container"));
      await expect(style(partOf(home, "navigation-rail-label")).color).toBe(colorOf(home, role));
    }
    const collapsed = item("Collapsed", "Home");
    await expectNoHover(collapsed, partOf(collapsed, "state-layer"), { pressed: true });
    await expectRing(item("Collapsed", "Home"));
  },
};
