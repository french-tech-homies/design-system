import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";
import { GridList, GridListItem } from "@french-tech-homies/design-system/components/GridList";
import ListItem, {
  extendListItemRecipe,
} from "@french-tech-homies/design-system/components/ListItem";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, partOf, style } from "../identity";
import { realPointer } from "../interactions/real-pointer";
import { settled } from "../settled";

/**
 * A project's identity on the kit's list item: a `selected` of its own, a
 * line at the row's edge in place of Material's container, and no answer to
 * the pointer.
 */
const meta = {
  title: "MD3/Containment/List item/Project identity",
  component: ListItem,
  parameters: { layout: "centered" },
  args: { headline: "Order" },
} satisfies Meta<typeof ListItem>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  listItem: extendListItemRecipe({
    slots: { stateLayer: "group-hover/grid-list-item:opacity-0" },
    variants: { selection: { selected: { base: "border-l-4 border-tertiary" } } },
  }),
};

export const OwnSelectedNoHover: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-6">
      <RecipesProvider recipes={recipes}>
        <GridList aria-label="Orders" selectionMode="none">
          <GridListItem id="own" textValue="Own">
            <ListItem headline="Own" supportingText="Selected" isSelected />
          </GridListItem>
        </GridList>
      </RecipesProvider>
      <GridList aria-label="Material's" selectionMode="none">
        <GridListItem id="kit" textValue="Material's">
          <ListItem headline="Material's" supportingText="Selected" isSelected />
        </GridListItem>
      </GridList>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const row = (name: string) =>
      within(canvasElement).getByText(name).closest<HTMLElement>('[data-slot="list-item"]')!;
    const own = row("Own");
    await expect(style(own).borderLeftColor).toBe(colorOf(own, "tertiary"));
    await expect(style(own).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    await expect(style(partOf(own, "list-item-headline")).color).toBe(colorOf(own, "on-surface"));
    await expect(style(partOf(own, "list-item-supporting-text")).color).toBe(
      colorOf(own, "on-surface-variant"),
    );
    const pointer = await realPointer();
    if (!pointer) return;
    const layer = (name: string) => partOf(row(name), "state-layer");
    await pointer.hover(row("Material's"));
    await waitFor(() => expect(Number(style(layer("Material's")).opacity)).toBeGreaterThan(0));
    await pointer.hover(own);
    await waitFor(() => expect(own.matches(":hover")).toBe(true));
    await settled();
    await expect(style(layer("Own")).opacity).toBe("0");
    await pointer.unhover(own);
  },
};
