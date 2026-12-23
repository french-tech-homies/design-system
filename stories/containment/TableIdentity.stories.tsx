import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Cell, Column, extendTableRecipe, Row, Table, TableBody, TableHeader } from "@french-tech-homies/design-system/components/Table";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, style, tabTo } from "../identity";
import { realPointer } from "../interactions/real-pointer";
import { settled } from "../settled";

/**
 * A project's identity on the kit's table: a density of its own, which every part
 * takes with none said, its own colour for the rows' lines, and no answer to the
 * pointer.
 */
const meta = {
  title: "MD3/Containment/Table/Project identity",
  component: Table,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj;

// The project says its name to TypeScript, once.
declare module "@french-tech-homies/design-system/components/Table" {
  interface TableDensities {
    airy: true;
  }
}

// Once, outside every component.
const recipes = {
  table: extendTableRecipe({
    slots: {
      row: "[--table-line:var(--md-sys-color-tertiary)] data-[interactive]:hover:bg-surface",
    },
    variants: { density: { airy: { column: "h-20", row: "h-16", cell: "px-8" } } },
    defaultVariants: { density: "airy" },
  }),
};

export const OwnDensityByDefault: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="w-96">
        <Table aria-label="Orders" onRowAction={() => undefined}>
          <TableHeader>
            <Column id="order" isRowHeader>Order</Column>
            <Column id="total" align="end">Total</Column>
          </TableHeader>
          <TableBody>
            <Row id="42">
              <Cell>42</Cell>
              <Cell>18.00</Cell>
            </Row>
            <Row id="43">
              <Cell>43</Cell>
              <Cell>7.50</Cell>
            </Row>
          </TableBody>
        </Table>
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const table = canvas.getByRole("grid");
    await expect(table).toHaveAttribute("data-density", "airy");
    await expect(style(canvas.getByRole("columnheader", { name: "Order" })).height).toBe("80px");
    const row = canvas.getByRole("row", { name: "42" });
    await expect(style(row).height).toBe("64px");
    const cell = canvas.getByRole("rowheader", { name: "42" });
    await expect(style(cell).paddingInlineStart).toBe("32px");

    // One measure for the line at rest and the line drawn while a row glides,
    // which RowMotion's stories hold is drawn.
    const line = colorOf(row, "tertiary");
    await expect(style(row).borderBottomColor).toBe(line);
    row.style.translate = "0px 1px";
    row.closest("table")!.setAttribute("data-glides", "");
    await expect(style(row).backgroundImage).toContain(line);
    row.style.removeProperty("translate");
    row.closest("table")!.removeAttribute("data-glides");

    const rest = style(row).backgroundColor;
    const pointer = await realPointer();
    if (pointer) {
      await pointer.hover(row);
      await waitFor(() => expect(row).toHaveAttribute("data-hovered"));
      await settled();
      await expect(style(row).backgroundColor).toBe(rest);
      await pointer.unhover(row);
    }

    // The arrow keys go from the row to its cells: the table clips, and the
    // ring is inside.
    await tabTo(row);
    await userEvent.keyboard("{ArrowRight}");
    await expect(cell).toHaveFocus();
    await expect(style(cell).outlineStyle).toBe("solid");
    await expect(parseFloat(style(cell).outlineOffset)).toBeLessThan(0);
  },
};
