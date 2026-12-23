import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, userEvent, waitFor } from "storybook/test";
import { extendFieldRecipe } from "@french-tech-homies/design-system/components/field-recipe";
import {
  extendNumberFieldRecipe,
  NumberField,
} from "@french-tech-homies/design-system/components/NumberField";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";

import { settled } from "../settled";

/**
 * A project's identity on the kit's number field: its box is the recipe every
 * field shares (`field`, see the text field's "Project identity"), and its
 * steppers are its own (`numberField`).
 */
const meta = {
  title: "MD3/Text inputs/Number field/Project identity",
  component: NumberField,
  parameters: { layout: "centered" },
} satisfies Meta<typeof NumberField>;

export default meta;
type Story = StoryObj<typeof meta>;

declare module "@french-tech-homies/design-system/components/field-recipe" {
  interface FieldShapes {
    cut: true;
  }
}

const CUT = "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel]";
const field = extendFieldRecipe({
  variants: { shape: { cut: { container: CUT } } },
  defaultVariants: { shape: "cut" },
});
const numberField = extendNumberFieldRecipe({
  slots: {
    steppers: "mr-2 gap-1",
    // Its own shape and colour, and no tint under a press.
    stepper:
      "size-9 rounded-none rounded-tr-[8px] rounded-bl-[8px] [corner-shape:bevel] bg-secondary-container text-on-secondary-container data-pressed:bg-secondary-container",
  },
});
const recipes = { field, numberField };

const Stack = ({ children }: { children: React.ReactNode }) => (
  <div className="flex w-80 flex-col gap-6">{children}</div>
);
const style = (el: Element) => getComputedStyle(el);
const steppersOf = (canvasElement: HTMLElement, index = 0) =>
  canvasElement
    .querySelectorAll('[data-slot="number-field"]')
    [index]!.querySelectorAll<HTMLElement>('[data-slot="stepper"]');

/** The project's steppers beside Material's, on the project's box. */
export const ItsOwnSteppers: Story = {
  render: () => (
    <Stack>
      <NumberField label="Material's" steppers defaultValue={2} />
      <RecipesProvider recipes={recipes}>
        <NumberField label="Project's" steppers defaultValue={2} />
      </RecipesProvider>
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    const [kit] = steppersOf(canvasElement);
    const [own] = steppersOf(canvasElement, 1);
    await expect(style(own!).borderTopRightRadius).toBe("8px");
    await expect(style(own!).width).toBe("36px");
    await expect(style(own!.closest('[data-slot="number-field-container"]')!).borderTopRightRadius).toBe(
      "12px",
    );
    // Material's stepper answers a press with a tint; this one stays still.
    // One user, so that the second call releases what the first pressed: a
    // stepper that is held keeps stepping.
    const user = userEvent.setup();
    for (const [stepper, moves] of [
      [kit!, true],
      [own!, false],
    ] as const) {
      const rest = style(stepper).backgroundColor;
      await user.pointer({ keys: "[MouseLeft>]", target: stepper });
      await waitFor(() => expect(stepper).toHaveAttribute("data-pressed"));
      await settled();
      if (moves) await expect(style(stepper).backgroundColor).not.toBe(rest);
      else await expect(style(stepper).backgroundColor).toBe(rest);
      await user.pointer({ keys: "[/MouseLeft]", target: stepper });
      await waitFor(() => expect(stepper).not.toHaveAttribute("data-pressed"));
    }
  },
};

/** The keyboard's focus on the project's shape. The steppers are no tab stop:
 *  the arrow keys step the value. */
export const KeyboardRing: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Stack>
        <NumberField label="Tables" steppers defaultValue={12} />
      </Stack>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const box = canvasElement.querySelector('[data-slot="number-field-container"]')!;
    await userEvent.tab();
    await waitFor(() => expect(style(box).outlineWidth).toBe("3px"));
    await expect(style(box).outlineStyle).toBe("solid");
    await expect(style(box).borderBottomLeftRadius).toBe("12px");
  },
};
