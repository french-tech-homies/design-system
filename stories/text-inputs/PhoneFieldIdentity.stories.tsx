import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { extendFieldRecipe } from "@french-tech-homies/design-system/components/field-recipe";
import {
  extendPhoneFieldRecipe,
  PhoneField,
} from "@french-tech-homies/design-system/components/PhoneField";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";

import { settled } from "../settled";

/**
 * A project's identity on the kit's phone field: its box is the recipe every
 * field shares (`field`, see the text field's "Project identity"), and its
 * country picker is its own (`phoneField`). A row of the list is `MenuItem`'s.
 */
const meta = {
  title: "MD3/Text inputs/Phone field/Project identity",
  component: PhoneField,
  parameters: { layout: "centered" },
} satisfies Meta<typeof PhoneField>;

export default meta;
type Story = StoryObj<typeof meta>;

declare module "@french-tech-homies/design-system/components/field-recipe" {
  interface FieldShapes {
    cut: true;
  }
}

const field = extendFieldRecipe({
  variants: {
    shape: {
      cut: { container: "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel]" },
    },
  },
  defaultVariants: { shape: "cut" },
});
const phoneField = extendPhoneFieldRecipe({
  slots: {
    trigger: "rounded-none rounded-bl-[8px] [corner-shape:bevel]",
    // The open list does not turn it.
    chevron: "group-data-open/cs:rotate-0",
    popover: "rounded-none bg-surface-container-lowest",
  },
});
const recipes = { field, phoneField };

const Stack = ({ children }: { children: React.ReactNode }) => (
  <div className="flex w-80 flex-col gap-6">{children}</div>
);
const style = (el: Element) => getComputedStyle(el);
const part = (root: ParentNode, slot: string) =>
  root.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;

/** The project's picker on the project's box. The label keeps its place after
 *  the picker, at rest and floated. */
export const ItsOwnCountryPicker: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Stack>
        <PhoneField label="Empty" />
        <PhoneField label="Phone" defaultValue="+33612345678" />
      </Stack>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    for (const root of canvasElement.querySelectorAll('[data-slot="phone-field"]')) {
      const trigger = part(root, "phone-field-country-trigger").getBoundingClientRect();
      const label = part(root, "label").getBoundingClientRect();
      await expect(label.left).toBeGreaterThan(trigger.right);
      await expect(style(part(root, "phone-field-container")).borderTopRightRadius).toBe("12px");
    }
    const trigger = part(canvasElement, "phone-field-country-trigger");
    await expect(style(trigger).borderBottomLeftRadius).toBe("8px");
    await userEvent.click(trigger);
    const list = await screen.findByRole("listbox");
    const popover = list.closest<HTMLElement>('[data-slot="phone-field-country-popover"]')!;
    await expect(style(popover).borderTopLeftRadius).toBe("0px");
    await expect(popover).toHaveClass("bg-surface-container-lowest");
    await settled();
    await expect(style(part(trigger, "phone-field-country-chevron")).rotate).toBe("0deg");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  },
};

/** The keyboard's ring on the picker of the project's shape. */
export const KeyboardRing: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Stack>
        <PhoneField label="Phone" defaultCountry="FR" />
      </Stack>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const trigger = part(canvasElement, "phone-field-country-trigger");
    await userEvent.tab();
    await expect(trigger).toHaveFocus();
    await waitFor(() => expect(style(trigger).outlineStyle).toBe("solid"));
    await expect(style(trigger).borderBottomLeftRadius).toBe("8px");
  },
};
