import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { extendProgressIndicatorRecipe, ProgressIndicator } from "@french-tech-homies/design-system/components/ProgressIndicator";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, partOf, style } from "../identity";

/**
 * A project's identity on the kit's progress indicator: its own colour on the
 * line, the circle and the wave, and `wavy` where the indicator does not say.
 */
const meta = {
  title: "MD3/Communication/Progress indicator/Project identity",
  component: ProgressIndicator,
  parameters: { layout: "centered" },
} satisfies Meta<typeof ProgressIndicator>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  progressIndicator: extendProgressIndicatorRecipe({
    slots: {
      activeIndicator: "bg-tertiary",
      activeStroke: "stroke-tertiary",
      stopIndicator: "bg-tertiary",
      remainingTrack: "bg-tertiary-container",
      remainingStroke: "stroke-tertiary-container",
    },
    defaultVariants: { shape: "wavy" },
  }),
};

export const WavyByDefaultInItsColour: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="flex w-72 flex-col gap-6">
        <ProgressIndicator label="Wave" value={60} />
        <ProgressIndicator label="Line" shape="flat" value={60} />
        <div className="flex gap-6">
          <ProgressIndicator variant="circular" aria-label="Wavy circle" value={60} />
          <ProgressIndicator variant="circular" shape="flat" aria-label="Circle" value={60} />
        </div>
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const bar = (name: string) => within(canvasElement).getByRole("progressbar", { name });
    const own = colorOf(canvasElement, "tertiary");
    const track = colorOf(canvasElement, "tertiary-container");
    const wave = bar("Wave");
    await expect(wave).toHaveAttribute("data-shape", "wavy");
    await expect(style(partOf(wave, "progress-active-stroke")).stroke).toBe(own);
    // The box around the wave stays unpainted, though the part has a colour.
    await expect(style(partOf(wave, "progress-active-indicator")).backgroundColor).toBe(
      "rgba(0, 0, 0, 0)",
    );
    await expect(style(partOf(bar("Line"), "progress-active-indicator")).backgroundColor).toBe(own);
    await expect(style(partOf(bar("Line"), "progress-remaining-track")).backgroundColor).toBe(track);
    // A wavy circle is 48 wide where a flat one is 40.
    await expect(partOf(bar("Wavy circle"), "progress-circle")).toHaveAttribute("width", "48");
    for (const name of ["Wavy circle", "Circle"]) {
      await expect(style(partOf(bar(name), "progress-active-indicator")).stroke).toBe(own);
      await expect(style(partOf(bar(name), "progress-remaining-track")).stroke).toBe(track);
    }
  },
};
