import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, spyOn, within } from "storybook/test";
import { Button } from "@french-tech-homies/design-system/components/Button";
import {
  extendLoadingIndicatorRecipe,
  LoadingIndicator,
  loadingIndicatorRecipe,
} from "@french-tech-homies/design-system/components/LoadingIndicator";
import { Label } from "@french-tech-homies/design-system/primitives/Typography";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, partOf, style } from "../identity";

/**
 * A project's identity on the kit's LoadingIndicator: which of the seven
 * shapes it draws, and in which order. The project chooses once, through
 * `RecipesProvider`, and one indicator chooses for itself with `shapes`.
 */
const meta = {
  title: "MD3/Communication/LoadingIndicator/Project identity",
  component: LoadingIndicator,
  parameters: { layout: "centered" },
  args: { "aria-label": "Loading" },
} satisfies Meta<typeof LoadingIndicator>;

export default meta;
type Story = StoryObj<typeof meta>;

const SEVEN = [
  "soft-burst",
  "9-sided-cookie",
  "pentagon",
  "pill",
  "sunny",
  "4-sided-cookie",
  "oval",
] as const;

/** An indicator over the words that say what it is, which also name it. */
const Named = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <div className="flex w-28 flex-col items-center gap-2">
    {children}
    <Label className="text-center">{name}</Label>
  </div>
);

/** The numbers of a path: the browser writes it with spaces of its own. */
const outline = (d: unknown) => (String(d).match(/-?\d+(\.\d+)?/g) ?? []).map(Number).join(" ");

/** What the indicator named `name` draws: its outline at rest, the outlines
 *  its morph goes through, and its turn. */
function drawn(canvasElement: HTMLElement, name: string) {
  const path = within(canvasElement)
    .getByRole("progressbar", { name })
    .querySelector('[data-slot="loading-indicator-active-indicator"]')!;
  const moves = (path.getAnimations() as CSSAnimation[]).map((animation) => ({
    name: animation.animationName,
    duration: animation.effect!.getTiming().duration,
    frames: (animation.effect as KeyframeEffect).getKeyframes(),
  }));
  const morphs = moves.filter(({ frames }) => frames.some((frame) => "d" in frame));
  const turns = moves.filter(({ frames }) => frames.some((frame) => "transform" in frame));
  return {
    rest: outline(path.getAttribute("d")),
    morphs: morphs.map(({ frames }) => frames.map((frame) => outline(frame.d))),
    turns: turns.map((turn) => ({ name: turn.name, duration: turn.duration })),
  };
}

/** The seven by name, each alone: it turns and does not morph. Beside them,
 *  Material's sequence, which is those seven in this order. */
export const EachByName: Story = {
  render: () => (
    <div className="grid grid-cols-4 gap-6">
      {SEVEN.map((shape) => (
        <Named key={shape} name={shape}>
          <LoadingIndicator shapes={[shape]} size={72} aria-label={shape} />
        </Named>
      ))}
      <Named name="no choice">
        <LoadingIndicator size={72} aria-label="no choice" />
      </Named>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const alone = SEVEN.map((shape) => drawn(canvasElement, shape));
    for (const { morphs, turns } of alone) {
      await expect(morphs).toHaveLength(0);
      await expect(turns).toHaveLength(1);
    }
    const outlines = alone.map(({ rest }) => rest);
    await expect(new Set(outlines).size).toBe(7);

    const material = drawn(canvasElement, "no choice");
    await expect(material.rest).toBe(outlines[0]);
    await expect(material.morphs).toEqual([[...outlines, outlines[0]]]);
  },
};

// Once, outside every component.
const one = { loadingIndicator: extendLoadingIndicatorRecipe({ shapes: ["sunny"] }) };
const two = { loadingIndicator: extendLoadingIndicatorRecipe({ shapes: ["pill", "oval"] }) };

/** One shape for a whole project, two for another, and one indicator that
 *  chooses for itself. Only the chosen shapes are drawn, in their order, and
 *  a shorter list turns no faster. */
export const ChosenByTheProject: Story = {
  render: () => (
    <div className="flex gap-6">
      <RecipesProvider recipes={one}>
        <Named name="One shape">
          <LoadingIndicator size={72} aria-label="One shape" />
        </Named>
        <Named name="Its own">
          <LoadingIndicator shapes={["pentagon", "soft-burst"]} size={72} aria-label="Its own" />
        </Named>
      </RecipesProvider>
      <RecipesProvider recipes={two}>
        <Named name="Two shapes">
          <LoadingIndicator variant="contained" size={72} aria-label="Two shapes" />
        </Named>
      </RecipesProvider>
      <Named name="Material's">
        <LoadingIndicator size={72} aria-label="Material's" />
      </Named>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const material = drawn(canvasElement, "Material's");
    // `EachByName` holds that these are the seven, in this order.
    const outlineOf = Object.fromEntries(
      loadingIndicatorRecipe.shapes.map((shape, i) => [shape, material.morphs[0]![i]]),
    );

    const single = drawn(canvasElement, "One shape");
    await expect(single.rest).toBe(outlineOf.sunny);
    await expect(single.morphs).toHaveLength(0);

    const pair = drawn(canvasElement, "Two shapes");
    await expect(pair.rest).toBe(outlineOf.pill);
    await expect(pair.morphs).toEqual([[outlineOf.pill, outlineOf.oval, outlineOf.pill]]);

    // The prop wins over the provider.
    const own = drawn(canvasElement, "Its own");
    await expect(own.rest).toBe(outlineOf.pentagon);
    await expect(own.morphs).toEqual([
      [outlineOf.pentagon, outlineOf["soft-burst"], outlineOf.pentagon],
    ]);

    await expect(material.turns).toHaveLength(1);
    for (const { turns } of [single, pair, own]) await expect(turns).toEqual(material.turns);
  },
};

const coloured = {
  loadingIndicator: extendLoadingIndicatorRecipe(
    {
      variants: {
        variant: {
          contained: { container: "fill-tertiary-container", activeIndicator: "fill-on-tertiary-container" },
        },
      },
      defaultVariants: { variant: "contained" },
    },
    one.loadingIndicator,
  ),
};

/** A project's own `contained`, which its indicators are where they do not
 *  say, on the shapes of the recipe it was made from. A loading button draws
 *  those in its own colour, with no circle. */
export const OwnColoursContainedByDefault: Story = {
  render: () => (
    <RecipesProvider recipes={coloured}>
      <div className="flex items-center gap-6">
        <LoadingIndicator size={72} aria-label="Its colours" />
        <Button isLoading>Save</Button>
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const own = within(canvasElement).getByRole("progressbar", { name: "Its colours" });
    await expect(own).toHaveAttribute("data-variant", "contained");
    await expect(style(partOf(own, "loading-indicator-container")).fill).toBe(
      colorOf(own, "tertiary-container"),
    );
    await expect(style(partOf(own, "loading-indicator-active-indicator")).fill).toBe(
      colorOf(own, "on-tertiary-container"),
    );
    // One shape, as the recipe it extends: it does not morph.
    await expect(drawn(canvasElement, "Its colours").morphs).toHaveLength(0);
    const save = within(canvasElement).getByRole("button", { name: /Save/ });
    await expect(partOf(save, "loading-indicator-container")).toBeNull();
    await expect(style(partOf(save, "loading-indicator-active-indicator")).fill).toBe(
      style(save).color,
    );
  },
};

/** A wrong name is refused where the recipe is made, and so is an empty list;
 *  an indicator given one says so in the console, and still draws. */
export const WrongNamesAreRefused: Story = {
  // The console is watched from before the first render: a message is said once.
  beforeEach: () => {
    const said = spyOn(console, "error").mockImplementation(() => undefined);
    return () => said.mockRestore();
  },
  render: () => (
    <div className="flex gap-6">
      <Named name="Misspelt">
        {/* @ts-expect-error: `star` is not one of the seven. */}
        <LoadingIndicator shapes={["star", "sunny", "pill"]} size={72} aria-label="Misspelt" />
      </Named>
      <Named name="Empty">
        {/* @ts-expect-error: a list names one shape at least. */}
        <LoadingIndicator shapes={[]} size={72} aria-label="Empty" />
      </Named>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(() => extendLoadingIndicatorRecipe({ shapes: ["star" as never] })).toThrow(
      new RegExp(
        `^LoadingIndicator recipe: .*"star" is not one of ${SEVEN.map((name) => `"${name}"`).join(", ")}`,
      ),
    );
    await expect(() => extendLoadingIndicatorRecipe({ shapes: [] as never })).toThrow(
      /^LoadingIndicator recipe: /,
    );

    const misspelt = drawn(canvasElement, "Misspelt");
    const [seven] = drawn(canvasElement, "Empty").morphs;
    await expect(seven).toHaveLength(8);
    const [sunny, pill] = [seven![4], seven![3]];
    await expect(misspelt.morphs).toEqual([[sunny, pill, sunny]]);

    const messages = (console.error as unknown as { mock: { calls: unknown[][] } }).mock.calls
      .map((call) => String(call[0]))
      .filter((message) => message.startsWith("LoadingIndicator:"));
    await expect(messages).toHaveLength(2);
    await expect(messages[0]).toMatch(/"star" is not one of/);
  },
};
