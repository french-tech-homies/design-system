import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { extendGridListRecipe, GridList, GridListItem } from "@french-tech-homies/design-system/components/GridList";
import ListItem from "@french-tech-homies/design-system/components/ListItem";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { CUT, expectCut, style, tabTo } from "../identity";

/**
 * A project's identity on the kit's list: its cut corner on each row, which the
 * keyboard's ring follows, and room between the rows.
 */
const meta = {
  title: "MD3/Containment/List/Project identity",
  component: GridList,
  parameters: { layout: "centered" },
  args: { children: "" },
} satisfies Meta<typeof GridList>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  gridList: extendGridListRecipe({
    slots: {
      base: "flex flex-col gap-2",
      item: `${CUT} overflow-hidden bg-surface-container-high`,
    },
  }),
};

export const OwnRows: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <GridList aria-label="Boards" className="w-80">
        <GridListItem id="roadmap" textValue="Roadmap">
          <ListItem headline="Roadmap" />
        </GridListItem>
        <GridListItem id="incidents" textValue="Incidents">
          <ListItem headline="Incidents" />
        </GridListItem>
      </GridList>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const row = within(canvasElement).getByRole("row", { name: "Roadmap" });
    await expectCut(row);
    await expect(style(row.parentElement!).rowGap).toBe("8px");
    await tabTo(row);
    // The ring is the row's `::after`, inside it.
    const ring = style(row, "::after");
    await expect(ring.outlineStyle).toBe("solid");
    await expect(ring.borderTopRightRadius).toBe("12px");
    await expect(ring.getPropertyValue("corner-shape")).toBe(
      style(row).getPropertyValue("corner-shape"),
    );
  },
};
