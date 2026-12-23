import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import {
  extendSegmentedButtonRecipe,
  Segment,
  SegmentedButton,
} from "@french-tech-homies/design-system/components/SegmentedButton";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, partOf, pressing, style, tabTo } from "../identity";

/**
 * A project's identity on the kit's segmented button: a square row, a selected
 * segment in its own colours, and no dip under a press.
 */
const meta = {
  title: "MD3/Actions/Segmented button/Project identity",
  component: SegmentedButton,
  parameters: { layout: "centered" },
} satisfies Meta<typeof SegmentedButton>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  segmentedButton: extendSegmentedButtonRecipe({
    slots: { segment: "first:rounded-s-none last:rounded-e-none" },
    variants: {
      selection: {
        selected: { segment: "bg-primary text-on-primary", stateLayer: "bg-on-primary" },
      },
    },
    defaultVariants: { press: "none" },
  }),
};

export const SquareAndStill: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <SegmentedButton
        aria-label="Sort by"
        defaultSelectedKeys={["day"]}
        disallowEmptySelection
        className="w-80"
      >
        <Segment id="day">Day</Segment>
        <Segment id="week">Week</Segment>
        <Segment id="month">Month</Segment>
      </SegmentedButton>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const segment = (name: string) => within(canvasElement).getByRole("radio", { name });
    const day = segment("Day");
    await expect(style(day).backgroundColor).toBe(colorOf(day, "primary"));
    await expect(partOf(day, "state-layer")).toHaveClass("bg-on-primary");
    for (const name of ["Day", "Month"]) await expect(style(segment(name)).borderRadius).toBe("0px");
    await tabTo(day);
    await expect(style(day).outlineStyle).toBe("solid");
    await expect(style(day).borderRadius).toBe("0px");
    await pressing(day, async () => {
      await expect(style(day).scale).toBe("none");
      await expect(style(day, "::before").scale).toBe("none");
    });
    day.blur();
  },
};
