import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { Carousel, CarouselItem, extendCarouselRecipe } from "@french-tech-homies/design-system/components/Carousel";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { CUT, expectCut, expectNoHover, expectRing, partOf, style } from "../identity";

/**
 * A project's identity on the kit's carousel: its cut corner on the items, no
 * answer to the pointer, and the full-screen item still square, with its ring
 * inside.
 */
const meta = {
  title: "MD3/Containment/Carousel/Project identity",
  component: Carousel,
  parameters: { layout: "centered" },
  args: { "aria-label": "Row" },
} satisfies Meta<typeof Carousel>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  carousel: extendCarouselRecipe({
    slots: {
      container: `${CUT} bg-tertiary-container text-on-tertiary-container`,
      content: "grid place-items-center",
      stateLayer: "group-data-hovered/carousel-item:opacity-0",
    },
  }),
};
const nothing = () => undefined;

export const OwnItems: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="flex w-[480px] flex-col gap-4">
        <Carousel aria-label="Row" layout="uncontained">
          <CarouselItem onPress={nothing}>One</CarouselItem>
          <CarouselItem onPress={nothing}>Two</CarouselItem>
        </Carousel>
        <div className="h-40">
          <Carousel aria-label="Screen" layout="full-screen">
            <CarouselItem onPress={nothing}>Full</CarouselItem>
          </Carousel>
        </div>
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const item = (name: string) => within(canvasElement).getByRole("button", { name });
    const layer = partOf(item("One"), "state-layer");
    await expectCut(item("One"));
    await expectCut(layer);
    await expectNoHover(item("One"), layer);
    await expect(style(item("Full")).borderTopRightRadius).toBe("0px");
    await expectRing(item("Full"), { inside: true });
  },
};
