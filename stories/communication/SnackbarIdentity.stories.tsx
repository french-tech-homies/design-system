import type { Meta, StoryObj } from "@storybook/react-vite";
import { within } from "storybook/test";
import { extendSnackbarRecipe, Snackbar } from "@french-tech-homies/design-system/components/Snackbar";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { CUT, expectCut, expectNoHover, expectRing, partOf } from "../identity";

/**
 * A project's identity on the kit's snackbar: its cut corner on the action, no
 * answer to the pointer there, and the ring kept.
 */
const meta = {
  title: "MD3/Communication/Snackbar/Project identity",
  component: Snackbar,
  parameters: { layout: "centered" },
  args: { toast: { key: "static", content: { text: "Email archived" } } },
} satisfies Meta<typeof Snackbar>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  snackbar: extendSnackbarRecipe({
    slots: {
      base: "rounded-none",
      action: CUT,
      actionStateLayer: "group-hover/snackbar-action:opacity-0",
    },
  }),
};

export const OwnActionNoHover: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Snackbar
        toast={{
          key: "static",
          content: { text: "Email archived", action: { label: "Undo", onPress: () => undefined } },
        }}
      />
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const action = within(canvasElement).getByRole("button", { name: "Undo" });
    const layer = partOf(action, "state-layer");
    await expectCut(action);
    await expectCut(layer);
    await expectNoHover(action, layer);
    await expectRing(action);
  },
};
