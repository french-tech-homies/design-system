import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { extendMeterRecipe, Meter } from "@french-tech-homies/design-system/components/Meter";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, partOf, style } from "../identity";

/**
 * A project's identity on the kit's meter: a colour of its own, which is the
 * default, on a square bar.
 */
const meta = {
  title: "MD3/Communication/Meter/Project identity",
  component: Meter,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Meter>;

export default meta;
type Story = StoryObj;

// The project says its name to TypeScript, once.
declare module "@french-tech-homies/design-system/components/Meter" {
  interface MeterColors {
    quota: true;
  }
}

// Once, outside every component.
const recipes = {
  meter: extendMeterRecipe({
    slots: { track: "rounded-none", activeIndicator: "rounded-none", remainingTrack: "rounded-none" },
    variants: {
      color: { quota: { activeIndicator: "bg-on-surface", stopIndicator: "bg-on-surface" } },
    },
    defaultVariants: { color: "quota" },
  }),
};

export const OwnColourByDefault: Story = {
  render: () => (
    <div className="flex w-72 flex-col gap-4">
      <RecipesProvider recipes={recipes}>
        <Meter label="Storage used" value={62} thickness={8} showValue />
        <Meter label="Over your plan" value={100} thickness={8} color="error" />
      </RecipesProvider>
      <Meter label="Material's" value={62} thickness={8} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const own = within(canvasElement).getByRole("meter", { name: "Storage used" });
    await expect(own).toHaveAttribute("data-color", "quota");
    const ink = colorOf(own, "on-surface");
    await expect(style(partOf(own, "meter-active-indicator")).backgroundColor).toBe(ink);
    await expect(style(partOf(own, "meter-stop-indicator")).backgroundColor).toBe(ink);
  },
};
