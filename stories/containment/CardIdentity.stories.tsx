import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, waitFor, within } from "storybook/test";
import {
  Card,
  CardContent,
  extendCardRecipe,
} from "@french-tech-homies/design-system/components/Card";
import { GridList, GridListItem } from "@french-tech-homies/design-system/components/GridList";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, CUT, expectCut, partOf, style } from "../identity";
import { realPointer } from "../interactions/real-pointer";

/**
 * A project's identity on the kit's card: an `elevated` of its own with none
 * of Material's shadow, a variant that also styles the headline of the
 * `CardContent` inside it, the project's default, and a cut corner.
 */
const meta = {
  title: "MD3/Containment/Card/Project identity",
  component: Card,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj;

// The project says its names to TypeScript, once.
declare module "@french-tech-homies/design-system/components/Card" {
  interface CardVariants {
    quiet: true;
  }
}

// Once, outside every component.
const recipes = {
  card: extendCardRecipe({
    slots: { base: CUT },
    variants: {
      variant: {
        elevated: "bg-surface border-2 border-outline",
        quiet: { base: "bg-surface-container-low", headline: "text-tertiary", stateLayer: "hidden" },
      },
    },
    defaultVariants: { variant: "quiet" },
  }),
};

const cardOf = (canvasElement: HTMLElement, name: string) =>
  within(canvasElement).getByText(name).closest<HTMLElement>('[data-slot="card"]')!;

export const OwnVariants: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="flex gap-4">
        <Card>
          <CardContent headline="By default" supportingText="The project's own" />
        </Card>
        <Card variant="elevated" elevation="high">
          <CardContent headline="Elevated" supportingText="A line, no shadow" />
        </Card>
        <Card variant="elevated" isDragged>
          <CardContent headline="Dragged" supportingText="And none here" />
        </Card>
        <Card variant="filled">
          <CardContent headline="Filled" supportingText="Material's" />
        </Card>
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const own = cardOf(canvasElement, "By default");
    await expect(own).toHaveAttribute("data-variant", "quiet");
    // The card's own variant reaches a part `CardContent` draws.
    await expect(style(partOf(own, "card-headline")).color).toBe(colorOf(own, "tertiary"));
    const filled = cardOf(canvasElement, "Filled");
    await expect(style(partOf(filled, "card-headline")).color).toBe(colorOf(filled, "on-surface"));
    // Tailwind writes "no shadow" as a list of transparent ones.
    for (const name of ["Elevated", "Dragged"]) {
      const card = cardOf(canvasElement, name);
      await expect(card.className).not.toMatch(/shadow-/);
      await expect(style(card).boxShadow).toBe("none");
    }
    await expectCut(own);
    await expectCut(partOf(filled, "state-layer"));
  },
};

/** A variant with no state layer: its cards answer no hover in a list. */
export const NoHover: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <GridList aria-label="Cards" selectionMode="none" className="flex flex-col gap-4">
        {(["quiet", "filled"] as const).map((variant) => (
          <GridListItem key={variant} id={variant} textValue={variant} onAction={fn()}>
            <Card variant={variant}>
              <CardContent headline={variant} />
            </Card>
          </GridListItem>
        ))}
      </GridList>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const pointer = await realPointer();
    if (!pointer) return;
    const layer = (name: string) => partOf(cardOf(canvasElement, name), "state-layer");
    await pointer.hover(cardOf(canvasElement, "filled"));
    await waitFor(() => expect(Number(style(layer("filled")).opacity)).toBeGreaterThan(0));
    await pointer.hover(cardOf(canvasElement, "quiet"));
    await waitFor(() => expect(cardOf(canvasElement, "quiet").matches(":hover")).toBe(true));
    await expect(style(layer("quiet")).display).toBe("none");
    await pointer.unhover(cardOf(canvasElement, "quiet"));
  },
};
