import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen } from "storybook/test";
import { BottomSheet, extendBottomSheetRecipe } from "@french-tech-homies/design-system/components/BottomSheet";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, partOf, style, tabTo } from "../identity";

/**
 * A project's identity on the kit's bottom sheet: square corners on the modal
 * sheet alone, by a rule, which leaves its height, and the handle's pill in its
 * colour.
 */
const meta = {
  title: "MD3/Containment/BottomSheet/Project identity",
  component: BottomSheet,
  parameters: { layout: "fullscreen" },
  args: { isOpen: true, children: "" },
} satisfies Meta<typeof BottomSheet>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  bottomSheet: extendBottomSheetRecipe({
    slots: { dragHandlePill: "bg-tertiary" },
    compoundVariants: [
      { variant: "modal", class: { base: "rounded-t-none border-t-4 border-tertiary" } },
    ],
  }),
};

export const ModalAlone: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="relative h-dvh overflow-hidden">
        <BottomSheet isOpen aria-label="Standard">
          A standard sheet keeps Material&apos;s corners.
        </BottomSheet>
        <BottomSheet variant="modal" isOpen aria-label="Modal">
          A modal one has the project&apos;s edge.
        </BottomSheet>
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const modal = await screen.findByRole("dialog", { name: "Modal" });
    await expect(style(modal).borderTopLeftRadius).toBe("0px");
    await expect(style(modal).borderTopWidth).toBe("4px");
    // Half the screen, Material's greatest height for one that is not expanded.
    await expect(parseFloat(style(modal).maxHeight)).toBeCloseTo(window.innerHeight / 2, 0);
    const standard = partOf(canvasElement, "bottom-sheet");
    await expect(style(standard).borderTopWidth).toBe("0px");
    await expect(parseFloat(style(standard).borderTopLeftRadius)).toBeGreaterThan(0);

    const pill = partOf(modal, "bottom-sheet-drag-handle-pill");
    await expect(style(pill).backgroundColor).toBe(colorOf(pill, "tertiary"));
    await tabTo(partOf(modal, "bottom-sheet-drag-handle"));
    await expect(style(pill).outlineStyle).toBe("solid");
  },
};
