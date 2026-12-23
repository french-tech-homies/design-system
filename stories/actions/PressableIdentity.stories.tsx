import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";
import { Body } from "@french-tech-homies/design-system/primitives/Typography";
import {
  extendPressableRecipe,
  Pressable,
} from "@french-tech-homies/design-system/components/Pressable";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { realPointer } from "../interactions/real-pointer";
import { CUT, expectCut, partOf, style, tabTo } from "../identity";

/**
 * A project's identity on the kit's pressable, whose recipe has no axis: a
 * class added to a part wins over the kit's of the same property and state.
 */
const meta = {
  title: "MD3/Actions/Pressable/Project identity",
  component: Pressable,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Pressable>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  pressable: extendPressableRecipe({
    slots: { base: `${CUT} bg-surface-container p-4`, stateLayer: "group-hover/pressable:opacity-0" },
  }),
};

/** The project's corners reach the state layer and the keyboard's ring, and
 *  nothing is drawn under the pointer. */
export const CutWithNoHover: Story = {
  render: () => (
    <div className="flex gap-4">
      <Pressable className="p-4">
        <Body component="span">The kit&apos;s</Body>
      </Pressable>
      <RecipesProvider recipes={recipes}>
        <Pressable>
          <Body component="span">Cut</Body>
        </Pressable>
      </RecipesProvider>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const named = (name: string) => within(canvasElement).getByRole("button", { name });
    const layer = (name: string) => style(partOf(named(name), "state-layer"));
    await expectCut(named("Cut"));
    await expectCut(partOf(named("Cut"), "state-layer"));
    const pointer = await realPointer();
    if (pointer) {
      await pointer.hover(named("The kit's"));
      await waitFor(() => expect(Number(layer("The kit's").opacity)).toBeGreaterThan(0));
      await pointer.hover(named("Cut"));
      await waitFor(() => expect(layer("The kit's").opacity).toBe("0"));
      await expect(layer("Cut").opacity).toBe("0");
      await pointer.unhover(named("Cut"));
    }
    await tabTo(named("Cut"));
    await expect(style(named("Cut")).outlineStyle).toBe("solid");
    await waitFor(() => expect(Number(layer("Cut").opacity)).toBeGreaterThan(0));
    named("Cut").blur();
  },
};
