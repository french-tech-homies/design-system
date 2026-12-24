import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen } from "storybook/test";
import { extendSideSheetRecipe, SideSheet } from "@french-tech-homies/design-system/components/SideSheet";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, partOf, style } from "../identity";

/**
 * A project's identity on the kit's side sheet: a square modal sheet, by a rule,
 * which leaves its width, and its own line over the footer of both.
 */
const meta = {
  title: "MD3/Containment/Side sheet/Project identity",
  component: SideSheet,
  parameters: { layout: "fullscreen" },
  args: { isOpen: true, children: "" },
} satisfies Meta<typeof SideSheet>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  sideSheet: extendSideSheetRecipe({
    slots: { footer: "border-t-2 border-tertiary" },
    compoundVariants: [{ variant: "modal", class: { base: "rounded-none" } }],
  }),
};

export const ModalAlone: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="flex h-dvh">
        <SideSheet isOpen footer="Two files">
          A standard sheet keeps Material&apos;s corners.
        </SideSheet>
        <SideSheet variant="modal" isOpen aria-label="Modal" footer="Two files">
          A modal one is square.
        </SideSheet>
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const modal = await screen.findByRole("dialog", { name: "Modal" });
    await expect(style(modal).borderTopLeftRadius).toBe("0px");
    await expect(style(modal).width).toBe(
      window.innerWidth < 640 ? `${window.innerWidth - 56}px` : "560px",
    );
    const standard = partOf(canvasElement, "side-sheet");
    await expect(parseFloat(style(standard).borderTopLeftRadius)).toBeGreaterThan(0);
    for (const sheet of [modal, standard]) {
      const footer = partOf(sheet, "side-sheet-footer");
      await expect(style(footer).borderTopColor).toBe(colorOf(footer, "tertiary"));
    }
  },
};
