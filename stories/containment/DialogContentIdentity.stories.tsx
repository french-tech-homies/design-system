import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen } from "storybook/test";
import {
  DialogContent,
  extendDialogContentRecipe,
} from "@french-tech-homies/design-system/components/DialogContent";
import { ModalDialog } from "@french-tech-homies/design-system/components/ModalDialog";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, CUT, expectCut, partOf, style } from "../identity";

/**
 * A project's identity on what the kit's dialogs hold, read in an open
 * `ModalDialog`: a cut box, and a headline in the project's
 * colour.
 */
const meta = {
  title: "MD3/Containment/Dialog content/Project identity",
  component: DialogContent,
  parameters: { layout: "centered" },
  args: { title: "Close the kitchen?" },
} satisfies Meta<typeof DialogContent>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  dialogContent: extendDialogContentRecipe({
    slots: { base: CUT, title: "text-tertiary" },
  }),
};

const noop = fn();

export const InAModalDialog: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <ModalDialog
        isOpen
        onClose={noop}
        title="Close the kitchen?"
        supportingText="Orders already placed are still prepared."
        actions={{
          cancel: { label: "Cancel", onPress: noop },
          confirm: { label: "Close", onPress: noop },
        }}
      />
    </RecipesProvider>
  ),
  play: async () => {
    const dialog = await screen.findByRole("dialog", { name: "Close the kitchen?" });
    const own = partOf(dialog, "dialog-content");
    await expectCut(own);
    await expect(style(partOf(own, "dialog-content-title")).color).toBe(colorOf(own, "tertiary"));
  },
};
