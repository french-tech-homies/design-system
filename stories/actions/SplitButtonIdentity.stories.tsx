import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import {
  ButtonGroup,
  extendButtonGroupRecipe,
} from "@french-tech-homies/design-system/components/ButtonGroup";
import {
  extendSplitButtonRecipe,
  SplitButton,
} from "@french-tech-homies/design-system/components/SplitButton";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { realPointer } from "../interactions/real-pointer";
import { pressing, style, tabTo } from "../identity";
import { settled } from "../settled";

/**
 * A project's identity on the kit's split button: corners of its own on each
 * half, in every state, and its own defaults.
 */
const meta = {
  title: "MD3/Actions/Split button/Project identity",
  component: SplitButton,
  parameters: { layout: "centered" },
  args: {
    children: "Watch",
    menuLabel: "More options",
    items: [
      { id: "later", label: "Watch later" },
      { id: "share", label: "Share" },
    ],
  },
} satisfies Meta<typeof SplitButton>;

export default meta;
type Story = StoryObj<typeof meta>;

// The project says its name to TypeScript, once.
declare module "@french-tech-homies/design-system/components/SplitButton" {
  interface SplitButtonShapes {
    cut: true;
  }
}

const recipe = extendSplitButtonRecipe({
  variants: {
    shape: {
      cut: {
        leading: "rounded-none rounded-bl-[12px] [corner-shape:bevel]",
        trailing: "rounded-none rounded-tr-[12px] [corner-shape:bevel]",
      },
    },
  },
  defaultVariants: { shape: "cut", variant: "tonal", size: "medium" },
});
// Once, outside every component. The group's recipe is here to show that a
// split button inside a group keeps its own corners.
const recipes = {
  splitButton: recipe,
  buttonGroup: extendButtonGroupRecipe({
    variants: { shape: { round: { item: "rounded-[3px]" } } },
  }),
};

const LEADING = "0px 0px 0px 12px";
const TRAILING = "0px 12px 0px 0px";
/** Once what moves has ended: a corner on its way to Material's still reads as
 *  the project's. */
async function expectCorners(el: Element, own: string) {
  await settled();
  await expect(style(el).borderRadius).toBe(own);
}

/** The project's corners hold at rest, under the pointer, pressed, under the
 *  keyboard's ring and while the menu is open. */
export const EveryState: Story = {
  render: (args) => (
    <RecipesProvider recipes={recipes}>
      <SplitButton {...args} />
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const leading = canvas.getByRole("button", { name: "Watch" });
    const trailing = canvas.getByRole("button", { name: "More options" });
    const pointer = await realPointer();
    for (const half of [leading, trailing]) {
      await expect(half).toHaveAttribute("data-variant", "tonal");
      await expect(style(half).height).toBe("56px");
      const own = half === leading ? LEADING : TRAILING;
      await expectCorners(half, own);
      await pointer?.hover(half);
      await expectCorners(half, own);
      await pointer?.unhover(half);
      await tabTo(half);
      await expect(style(half).outlineStyle).toBe("solid");
      await expectCorners(half, own);
    }
    await pressing(leading, () => expectCorners(leading, LEADING));
    await userEvent.click(trailing);
    await screen.findByRole("menu");
    await expect(trailing).toHaveAttribute("aria-expanded", "true");
    await expectCorners(trailing, TRAILING);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    trailing.blur();
  },
};

/** In a connected group it is no button of the group: its halves keep the
 *  split button's corners. */
export const InsideAGroup: Story = {
  render: (args) => (
    <RecipesProvider recipes={recipes}>
      <ButtonGroup variant="connected" selectionMode="multiple" aria-label="Group">
        <SplitButton {...args} />
      </ButtonGroup>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expectCorners(canvas.getByRole("button", { name: "Watch" }), LEADING);
    await expectCorners(canvas.getByRole("button", { name: "More options" }), TRAILING);
  },
};
