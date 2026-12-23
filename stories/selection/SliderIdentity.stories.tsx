import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, waitFor, within } from "storybook/test";
import { extendSliderRecipe, Slider } from "@french-tech-homies/design-system/components/Slider";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, style, tabTo } from "../identity";

/**
 * A project's identity on the kit's slider: square ends, a wider gap, its own
 * colour, and a handle that does not narrow while it is held.
 */
const meta = {
  title: "MD3/Selection/Slider/Project identity",
  component: Slider,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  slider: extendSliderRecipe({
    slots: {
      track: "[--slider-gap:12px]",
      segment: "rounded-none data-first:rounded-l-none data-last:rounded-r-none",
      // As wide held as at rest.
      thumb: "w-2 rounded-none data-dragging:w-2",
    },
    // A state's rule reaches every part.
    compoundVariants: [{ isDisabled: true, class: { label: "text-on-surface-variant" } }],
    variants: { track: { active: { segment: "bg-tertiary", stop: "bg-on-tertiary" } } },
  }),
};

export const OwnTrackAndHandle: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="flex w-72 flex-col gap-4">
        <Slider label="Price" defaultValue={[20, 80]} thumbLabels={["From", "To"]} />
        <Slider label="Weight" defaultValue={40} isDisabled />
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const all = (slot: string) => [
      ...canvasElement.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`),
    ];
    const [first, active, last] = all("slider-segment");
    await expect(style(active!).backgroundColor).toBe(colorOf(active!, "tertiary"));
    for (const segment of [first!, active!, last!]) {
      await expect(style(segment).borderRadius).toBe("0px");
    }
    const [price, weight] = all("slider-label");
    await expect(style(price!).color).toBe(colorOf(price!, "on-surface"));
    await expect(style(weight!).color).toBe(colorOf(weight!, "on-surface-variant"));
    // The gap is the project's on both sides of each handle.
    const [from] = all("slider-thumb");
    const middle = from!.getBoundingClientRect().left + from!.getBoundingClientRect().width / 2;
    await expect(middle - first!.getBoundingClientRect().right).toBeCloseTo(12, 0);
    await expect(active!.getBoundingClientRect().left - middle).toBeCloseTo(12, 0);
    // The ring follows the handle's corners.
    const input = within(canvasElement).getByRole("slider", { name: /From/ });
    await tabTo(input);
    await expect(style(from!).outlineStyle).toBe("solid");
    await expect(style(from!).borderRadius).toBe("0px");
    input.blur();
    // Held, it does not narrow.
    await fireEvent.pointerDown(from!, { pointerId: 1, button: 0, clientX: middle, clientY: 0 });
    await waitFor(() => expect(from).toHaveAttribute("data-dragging"));
    await new Promise((done) => setTimeout(done, 150));
    await expect(style(from!).width).toBe("8px");
    await fireEvent.pointerUp(from!, { pointerId: 1, button: 0, clientX: middle, clientY: 0 });
    await waitFor(() => expect(from).not.toHaveAttribute("data-dragging"));
  },
};
