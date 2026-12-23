import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { extendFieldRecipe } from "@french-tech-homies/design-system/components/field-recipe";
import {
  extendSelectRecipe,
  Select,
  SelectItem,
} from "@french-tech-homies/design-system/components/Select";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";

import { settled } from "../settled";

/**
 * A project's identity on the kit's select: its box is the recipe every field
 * shares (`field`, see the text field's "Project identity"), and its chevron
 * and its menu are its own (`select`).
 */
// `Select` is generic, so the meta does not bind `component`.
const meta = {
  title: "MD3/Selection/Select/Project identity",
  parameters: { layout: "centered" },
} satisfies Meta;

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
const select = extendSelectRecipe({
  slots: {
    popover: `${CUT} bg-surface-container-lowest`,
    // The open menu does not turn it.
    chevron: "group-data-open/tf:rotate-0",
  },
});
const recipes = { field, select };

const courses = [
  { id: "starters", name: "Starters" },
  { id: "mains", name: "Mains" },
];
const Course = (props: { label: string; variant?: "filled" }) => (
  <Select {...props} items={courses} defaultValue="mains" className="w-72">
    {(item) => <SelectItem id={item.id} label={item.name} />}
  </Select>
);
const Stack = ({ children }: { children: React.ReactNode }) => (
  <div className="flex flex-col gap-6">{children}</div>
);
const style = (el: Element) => getComputedStyle(el);

/** The project's field and the project's menu, given together: one key does
 *  not take the other's place. */
export const ItsOwnMenu: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Stack>
        <Course label="Course" />
        <Course label="Filled" variant="filled" />
      </Stack>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const triggers = canvasElement.querySelectorAll<HTMLElement>('[data-slot="select-trigger"]');
    for (const trigger of triggers) {
      await expect(style(trigger).borderTopRightRadius).toBe("12px");
    }
    const [trigger] = triggers;
    await userEvent.click(trigger!);
    const list = await screen.findByRole("listbox");
    const popover = list.closest<HTMLElement>('[data-slot="select-popover"]')!;
    await expect(style(popover).borderTopRightRadius).toBe("12px");
    await expect(style(popover).borderTopLeftRadius).toBe("0px");
    await expect(popover).toHaveClass("bg-surface-container-lowest");
    await settled();
    await expect(style(trigger!.querySelector('[data-slot="select-chevron"]')!).rotate).toBe("0deg");
    // Open, Material's outline is drawn on the project's corners.
    await expect(style(trigger!).outlineStyle).toBe("solid");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  },
};

/** The keyboard's ring on the project's shape: the closed select's outline. */
export const KeyboardRing: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Course label="Course" />
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-slot="select-trigger"]')!;
    await userEvent.tab();
    await expect(trigger).toHaveFocus();
    await waitFor(() => expect(style(trigger).outlineStyle).toBe("solid"));
    await expect(style(trigger).outlineWidth).toBe("3px");
    await expect(style(trigger).borderTopRightRadius).toBe("12px");
  },
};
