import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { extendTreeRecipe, Tree, TreeItem } from "@french-tech-homies/design-system/components/Tree";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { CUT, expectCut, expectNoHover, expectRing, partOf, style } from "../identity";

/**
 * A project's identity on the kit's tree: a density of its own, which the rows
 * take with none said, its cut corner on each, and no answer to the pointer.
 */
const meta = {
  title: "MD3/Containment/Tree/Project identity",
  component: Tree,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Tree>;

export default meta;
type Story = StoryObj;

// The project says its name to TypeScript, once.
declare module "@french-tech-homies/design-system/components/Tree" {
  interface TreeDensities {
    compact: true;
  }
}

// Once, outside every component.
const recipes = {
  tree: extendTreeRecipe({
    slots: { item: CUT, stateLayer: "group-data-hovered/tree-item:opacity-0" },
    variants: {
      density: { compact: { row: "min-h-8", title: "text-body-medium font-body-medium" } },
    },
    defaultVariants: { density: "compact" },
  }),
};

export const OwnDensityByDefault: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Tree aria-label="Files" className="w-72" selectionMode="single" defaultExpandedKeys={["finance"]} defaultSelectedKeys={["invoices"]}>
        <TreeItem id="finance" title="Finance">
          <TreeItem id="invoices" title="Invoices" />
        </TreeItem>
        <TreeItem id="design" title="Design" />
      </Tree>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("treegrid")).toHaveAttribute("data-density", "compact");
    const row = canvas.getByRole("row", { name: "Invoices" });
    await expect(style(row).height).toBe("32px");
    const layer = partOf(row, "state-layer");
    await expectCut(row);
    await expectCut(layer);
    await expectNoHover(row, layer);
    await expectRing(row, { inside: true });
  },
};
