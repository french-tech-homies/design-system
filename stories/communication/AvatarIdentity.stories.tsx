import type { Meta, StoryObj } from "@storybook/react-vite";
import { within } from "storybook/test";
import { Avatar, extendAvatarRecipe } from "@french-tech-homies/design-system/components/Avatar";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { CUT, expectCut } from "../identity";

/**
 * A project's identity on the kit's avatar: its cut corner, which clips the
 * picture too.
 */
const meta = {
  title: "MD3/Communication/Avatar/Project identity",
  component: Avatar,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = { avatar: extendAvatarRecipe({ slots: { base: CUT } }) };

export const OwnCorner: Story = {
  render: () => (
    <div className="flex gap-3">
      <RecipesProvider recipes={recipes}>
        <Avatar alt="Ada Martin" fallback="AM" />
        <Avatar size={56} alt="Yann Roux" fallback="YR" />
      </RecipesProvider>
      <Avatar alt="Material's" fallback="MK" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectCut(within(canvasElement).getByRole("img", { name: "Ada Martin" }));
  },
};
