import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, userEvent, waitFor } from "storybook/test";
import {
  extendImageFieldRecipe,
  ImageField,
} from "@french-tech-homies/design-system/components/ImageField";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";

import { settled } from "../settled";

/**
 * A project's identity on the kit's image field: its corners, a ratio of its
 * own by name, its default and what a drag over it does. Its buttons are
 * `Button`'s and `IconButton`'s recipes.
 */
const meta = {
  title: "MD3/Text inputs/Image field/Project identity",
  component: ImageField,
  parameters: { layout: "centered" },
} satisfies Meta<typeof ImageField>;

export default meta;
type Story = StoryObj<typeof meta>;

declare module "@french-tech-homies/design-system/components/ImageField" {
  interface ImageFieldAspectRatios {
    "3:2": true;
  }
}

const CUT = "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel]";
const PHOTO =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='2'%3E%3Crect width='4' height='2' fill='%237d8fa3'/%3E%3C/svg%3E";

const recipes = {
  imageField: extendImageFieldRecipe({
    slots: {
      // The tint of a drag over the zone is turned off by naming it.
      dropZone: `${CUT} data-drop-target:bg-surface-container-low`,
      preview: CUT,
    },
    variants: { aspectRatio: { "3:2": { dropZone: "aspect-[3/2]", preview: "aspect-[3/2]" } } },
    defaultVariants: { aspectRatio: "3:2" },
  }),
};

const Stack = ({ children }: { children: React.ReactNode }) => (
  <div className="flex w-80 flex-col gap-6">{children}</div>
);
const style = (el: Element) => getComputedStyle(el);
const part = (root: ParentNode, slot: string) =>
  root.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;
const ratio = (el: HTMLElement) => el.offsetWidth / el.offsetHeight;

/** The project's corners and its own ratio, by default, empty and with an
 *  image; a field that names the kit's ratio keeps it. */
export const ItsOwnRatio: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Stack>
        <ImageField label="Photo" />
        <ImageField label="Chosen" defaultValue={PHOTO} />
        <ImageField label="Square" aspectRatio="1:1" />
      </Stack>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const [empty, chosen, square] = canvasElement.querySelectorAll('[data-slot="image-field"]');
    const zone = part(empty!, "drop-zone");
    for (const el of [zone, part(chosen!, "preview")]) {
      await expect(ratio(el)).toBeCloseTo(1.5, 1);
      await expect(style(el).borderTopRightRadius).toBe("12px");
    }
    await expect(ratio(part(square!, "drop-zone"))).toBeCloseTo(1, 1);
    const rest = style(zone).backgroundColor;
    zone.setAttribute("data-drop-target", "true");
    await settled();
    await expect(style(zone).backgroundColor).toBe(rest);
    zone.removeAttribute("data-drop-target");
  },
};

/** The keyboard's ring on the empty zone, of the project's shape. */
export const KeyboardRing: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Stack>
        <ImageField label="Photo" />
      </Stack>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const zone = part(canvasElement, "drop-zone");
    await userEvent.tab();
    await waitFor(() => expect(zone).toHaveAttribute("data-focus-visible"));
    await expect(style(zone).outlineStyle).toBe("solid");
    await expect(style(zone).borderBottomLeftRadius).toBe("12px");
  },
};
