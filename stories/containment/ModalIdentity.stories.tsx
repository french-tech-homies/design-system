import type { Meta, StoryObj } from "@storybook/react-vite";
import { Dialog } from "react-aria-components";
import { expect, screen } from "storybook/test";
import { Button } from "@french-tech-homies/design-system/components/Button";
import { extendModalRecipe, Modal } from "@french-tech-homies/design-system/components/Modal";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, CUT, expectCut, style } from "../identity";

/**
 * A project's identity on the kit's modal: its own scrim, and its cut corner on
 * the panel.
 */
const meta = {
  title: "MD3/Containment/Modal/Project identity",
  component: Modal,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  modal: extendModalRecipe({
    slots: { overlay: "bg-tertiary-container backdrop-blur-none", base: `${CUT} bg-surface p-6` },
  }),
};

export const OwnScrimAndPanel: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Modal isOpen>
        <Dialog aria-label="Delete the board" className="flex flex-col gap-4 outline-hidden">
          This board and its cards go.
          <Button variant="text">Delete</Button>
        </Dialog>
      </Modal>
    </RecipesProvider>
  ),
  play: async () => {
    const panel = (await screen.findByRole("dialog")).closest<HTMLElement>('[data-slot="modal"]')!;
    await expectCut(panel);
    const scrim = panel.closest<HTMLElement>('[data-slot="modal-overlay"]')!;
    await expect(style(scrim).backgroundColor).toBe(colorOf(scrim, "tertiary-container"));
  },
};
