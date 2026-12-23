import type { Meta, StoryObj } from "@storybook/react-vite";
import { screen } from "storybook/test";
import { Button } from "@french-tech-homies/design-system/components/Button";
import { extendPreviewCardRecipe, PreviewCard, PreviewTrigger } from "@french-tech-homies/design-system/components/PreviewTrigger";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { CUT, expectCut } from "../identity";

/**
 * A project's identity on the kit's preview card: its cut corner.
 */
const meta = {
  title: "MD3/Communication/Preview trigger/Project identity",
  component: PreviewTrigger,
  parameters: { layout: "centered" },
  args: { children: "" },
} satisfies Meta<typeof PreviewTrigger>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = { previewCard: extendPreviewCardRecipe({ slots: { base: CUT } }) };

export const OwnCorner: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <PreviewTrigger isOpen>
        <Button variant="text">Ada Martin</Button>
        <PreviewCard aria-label="Ada Martin">12 boards, 3 of them shared</PreviewCard>
      </PreviewTrigger>
    </RecipesProvider>
  ),
  play: async () => {
    await expectCut(await screen.findByRole("dialog", { name: "Ada Martin" }));
  },
};
