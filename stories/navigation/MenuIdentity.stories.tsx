import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, screen, userEvent, waitFor, within } from "storybook/test";
import { Button } from "@french-tech-homies/design-system/components/Button";
import { ContextMenu } from "@french-tech-homies/design-system/components/ContextMenu";
import { extendMenuRecipe, Menu } from "@french-tech-homies/design-system/components/Menu";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, CUT, expectCut, partOf, style } from "../identity";

/**
 * A project's identity on the kit's menu: one recipe draws the surface and the
 * divider of a menu, and those of a context menu.
 */
const meta = {
  title: "MD3/Navigation/Menu/Project identity",
  component: Menu,
  parameters: { layout: "centered" },
  args: { items: [], triggerButton: null },
} satisfies Meta<typeof Menu>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  menu: extendMenuRecipe({ slots: { base: CUT, divider: "bg-tertiary" } }),
};
const ENTRIES = [
  { id: "rename", label: "Rename" },
  { id: "line", type: "divider" as const },
  { id: "delete", label: "Delete" },
];

/** The menu that is open, drawn with the project's recipe. */
async function expectOwn() {
  const list = await screen.findByRole("menu");
  const surface = list.closest<HTMLElement>('[data-slot="menu-popover"]')!;
  await expectCut(surface);
  const divider = partOf(list, "menu-divider");
  await expect(style(divider).backgroundColor).toBe(colorOf(divider, "tertiary"));
  await expect(style(divider).height).toBe("1px");
}

export const OneLookForBoth: Story = {
  // The menu is clicked open: see .storybook/screenshot.setup.ts.
  parameters: { screenshot: { placeAgain: true } },
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="flex h-60 w-80 items-start justify-between">
        <Menu triggerButton={<Button variant="outlined">Actions</Button>} items={ENTRIES} />
        <ContextMenu aria-label="File actions" items={ENTRIES}>
          <p className="text-body-medium font-body-medium p-4">November.pdf</p>
        </ContextMenu>
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await fireEvent.contextMenu(canvas.getByText("November.pdf"), { button: 2, clientX: 40, clientY: 40 });
    await expectOwn();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

    await userEvent.click(canvas.getByRole("button", { name: "Actions" }));
    await expectOwn();
  },
};
