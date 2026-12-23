import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { parseDate } from "@internationalized/date";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import {
  DatePicker,
  DateRangePicker,
  extendDatePickerRecipe,
} from "@french-tech-homies/design-system/components/DatePicker";
import { extendFieldRecipe } from "@french-tech-homies/design-system/components/field-recipe";
import { extendPickerDialogRecipe } from "@french-tech-homies/design-system/components/picker-dialog-recipe";
import { TimePicker } from "@french-tech-homies/design-system/components/TimePicker";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";

import { settled } from "../settled";

/**
 * A project's identity on the kit's date pickers: the box is the recipe every
 * field shares (`field`, see the text field's "Project identity"), the
 * calendar is `datePicker`, and the dialog, the time picker's too,
 * `pickerDialog`.
 */
// `DatePicker` is generic, so the meta does not bind `component`.
const meta = {
  title: "MD3/Selection/Date picker/Project identity",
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
const recipes = {
  field: extendFieldRecipe({
    variants: { shape: { cut: { container: CUT } } },
    defaultVariants: { shape: "cut" },
  }),
  datePicker: extendDatePickerRecipe({
    slots: {
      popover: CUT,
      day: "rounded-none rounded-tr-[8px] [corner-shape:bevel]",
      // The open menu does not turn it.
      menuIcon: "group-aria-expanded/dpi:rotate-0",
    },
    compoundVariants: [
      {
        range: false,
        class: {
          day: "group-data-selected/dpi:bg-tertiary group-data-selected/dpi:text-on-tertiary",
          dayStateLayer: "group-data-selected/dpi:bg-on-tertiary",
        },
      },
    ],
  }),
  pickerDialog: extendPickerDialogRecipe({
    compoundVariants: [
      {
        layout: "dialog",
        class: { container: "rounded-none rounded-tr-[24px] [corner-shape:bevel] shadow-none" },
      },
    ],
  }),
};

const june = parseDate("2026-06-15");
const Page = ({ children }: { children: React.ReactNode }) => (
  <RecipesProvider recipes={recipes}>
    <div className="flex h-[560px] w-90 flex-col gap-6">{children}</div>
  </RecipesProvider>
);
const style = (el: Element) => getComputedStyle(el);
const openPicker = async (root: HTMLElement) => {
  await userEvent.click(within(root).getByRole("button", { name: /^Open calendar/ }));
  return screen.findByRole("grid");
};
/** The box a date is drawn in, and its state layer. */
const dayOf = (grid: HTMLElement, name: RegExp) => {
  const cell = within(grid).getByRole("button", { name });
  const day = cell.querySelector<HTMLElement>('[data-slot="date-picker-day-box"]')!;
  return { cell, day, layer: day.querySelector<HTMLElement>('[data-slot="state-layer"]')! };
};

/** The project's calendar under the project's field: its corners, those of a
 *  date and of its state layer, and a chosen date's colour. */
export const ItsOwnCalendar: Story = {
  render: () => (
    <Page>
      <DatePicker label="Date" defaultValue={june} />
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const grid = await openPicker(canvasElement);
    const popover = grid.closest<HTMLElement>('[data-slot="date-picker-popover"]')!;
    await expect(style(popover).borderTopRightRadius).toBe("12px");
    const { day, layer } = dayOf(grid, /June 15, 2026/);
    for (const el of [day, layer]) {
      await expect(style(el).borderTopRightRadius).toBe("8px");
      await expect(style(el).borderTopLeftRadius).toBe("0px");
    }
    await expect(day).toHaveClass("group-data-selected/dpi:bg-tertiary");
    await expect(style(day).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    const menu = within(popover).getByRole("button", { name: /^Choose month/ });
    await userEvent.click(menu);
    await waitFor(() => expect(menu).toHaveAttribute("aria-expanded", "true"));
    await settled();
    await expect(style(menu.querySelector('[data-slot="date-picker-menu-icon"]')!).rotate).toBe("0deg");
    await userEvent.click(menu);
    await screen.findByRole("grid");
  },
};

/** One dialog recipe for every picker: the date picker's and the time
 *  picker's have the project's corner, and a full-screen one keeps its own. */
export const ItsOwnDialog: Story = {
  render: () => (
    <Page>
      <DatePicker label="Date" layout="modal" defaultValue={june} />
      <TimePicker label="Alarm" />
      <DateRangePicker label="Stay" defaultValue={{ start: june, end: june.add({ days: 3 }) }} />
    </Page>
  ),
  play: async ({ canvasElement }) => {
    for (const [slot, corner] of [
      ["date-range-picker", "0px"],
      ["time-picker", "24px"],
      ["date-picker", "24px"],
    ]) {
      const root = canvasElement.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;
      await userEvent.click(within(root).getAllByRole("button").at(-1)!);
      const dialog = await waitFor(() => {
        const el = document.querySelector<HTMLElement>(`[data-slot="${slot}-dialog"]`);
        if (!el) throw new Error(`${slot}: no dialog`);
        return el;
      });
      await expect([slot, style(dialog).borderTopRightRadius]).toEqual([slot, corner]);
      // The last one stays open, for the picture.
      if (slot === "date-picker") break;
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(dialog).not.toBeInTheDocument());
    }
  },
};

/** The keyboard's ring on a date of the project's shape. */
export const KeyboardRing: Story = {
  render: () => (
    <Page>
      <DatePicker label="Date" defaultValue={june} />
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const grid = await openPicker(canvasElement);
    await userEvent.keyboard("{ArrowRight}");
    const { cell, day } = dayOf(grid, /June 16, 2026/);
    await waitFor(() => expect(cell).toHaveAttribute("data-focus-visible"));
    await expect(style(day).outlineStyle).toBe("solid");
    await expect(style(day).borderTopRightRadius).toBe("8px");
  },
};
