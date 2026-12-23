import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, userEvent, waitFor } from "storybook/test";
import { Upload } from "lucide-react";
import {
  DropZone,
  extendDropZoneRecipe,
} from "@french-tech-homies/design-system/components/DropZone";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";

import { settled } from "../settled";

/**
 * A project's identity on the kit's drop zone: a look of its own, by name,
 * what a drag over it does, and its default.
 */
const meta = {
  title: "MD3/Text inputs/DropZone/Project identity",
  component: DropZone,
  parameters: { layout: "centered" },
} satisfies Meta<typeof DropZone>;

export default meta;
type Story = StoryObj<typeof meta>;

declare module "@french-tech-homies/design-system/components/DropZone" {
  interface DropZoneVariants {
    tray: true;
  }
}

// A box of the project's, which says nothing of a drag over it.
const recipe = extendDropZoneRecipe({
  variants: {
    variant: {
      tray: "flex items-center gap-3 rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel] bg-surface-container-high p-4 text-body-medium font-body-medium text-on-surface",
    },
  },
});
const recipes = { dropZone: recipe };
const byDefault = { dropZone: extendDropZoneRecipe({ defaultVariants: { variant: "tray" } }, recipe) };

const Stack = ({ children }: { children: React.ReactNode }) => (
  <div className="flex w-80 flex-col gap-6">{children}</div>
);
const Content = () => (
  <>
    <Upload size={24} aria-hidden="true" />
    <span>Drop files here</span>
  </>
);
const style = (el: Element) => getComputedStyle(el);
const zones = (canvasElement: HTMLElement) =>
  canvasElement.querySelectorAll<HTMLElement>('[data-slot="drop-zone"]');

/** A variant of the project's beside the kit's: it has none of the dashed
 *  box, and a drag over it changes nothing, since its value says nothing. */
export const NamedInTheRecipe: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Stack>
        <DropZone aria-label="The kit's">
          <Content />
        </DropZone>
        <DropZone aria-label="The project's" variant="tray">
          <Content />
        </DropZone>
      </Stack>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const [kit, tray] = zones(canvasElement);
    await expect(tray).toHaveAttribute("data-variant", "tray");
    await expect(style(tray!).borderTopWidth).toBe("0px");
    await expect(style(tray!).borderTopRightRadius).toBe("12px");
    // The mark React Aria sets while something is over the zone.
    for (const [zone, moves] of [
      [kit!, true],
      [tray!, false],
    ] as const) {
      const rest = style(zone).backgroundColor;
      zone.setAttribute("data-drop-target", "true");
      await settled();
      if (moves) await expect(style(zone).backgroundColor).not.toBe(rest);
      else await expect(style(zone).backgroundColor).toBe(rest);
      zone.removeAttribute("data-drop-target");
    }
  },
};

/** The project's default, and its keyboard's ring, drawn on its corners. */
export const KeyboardRing: Story = {
  render: () => (
    <RecipesProvider recipes={byDefault}>
      <DropZone aria-label="Upload files" className="w-80">
        <Content />
      </DropZone>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const [zone] = zones(canvasElement);
    await expect(zone).toHaveAttribute("data-variant", "tray");
    await userEvent.tab();
    await waitFor(() => expect(style(zone!).outlineStyle).toBe("solid"));
    await expect(style(zone!).borderBottomLeftRadius).toBe("12px");
  },
};
