import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { Time } from "@internationalized/date";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { extendFieldRecipe } from "@french-tech-homies/design-system/components/field-recipe";
import {
  extendTimePickerRecipe,
  TimePicker,
} from "@french-tech-homies/design-system/components/TimePicker";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";

/**
 * A project's identity on the kit's time picker: the box is the recipe every
 * field shares (`field`, see the text field's "Project identity"), its
 * selectors and its dial are its own (`timePicker`), and its dialog is the
 * date picker's too (`pickerDialog`, shown there).
 */
const meta = {
  title: "MD3/Selection/Time picker/Project identity",
  component: TimePicker,
  parameters: { layout: "centered" },
} satisfies Meta<typeof TimePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

declare module "@french-tech-homies/design-system/components/field-recipe" {
  interface FieldShapes {
    cut: true;
    morphing: true;
  }
}

const field = extendFieldRecipe({
  variants: {
    shape: {
      cut: { container: "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel]" },
      // One corner for a press, another for as long as the dialog is open.
      morphing: {
        container:
          "rounded-none rounded-tr-[12px] [corner-shape:bevel] data-pressed:not-group-data-open/tf:rounded-tr-[6px] group-data-open/tf:rounded-tr-[2px]",
      },
    },
  },
  defaultVariants: { shape: "cut" },
});
const timePicker = extendTimePickerRecipe({
  slots: {
    selector:
      "rounded-none rounded-tr-[12px] [corner-shape:bevel] data-selected:bg-tertiary-container data-selected:text-on-tertiary-container",
    period: "rounded-none",
    handle: "bg-tertiary",
    track: "bg-tertiary",
    center: "bg-tertiary",
    number: "data-selected:text-on-tertiary",
    // No tint under the pointer.
    stateLayer: "hidden",
  },
  defaultVariants: { orientation: "horizontal" },
});
const recipes = { field, timePicker };

const Page = ({ children }: { children: React.ReactNode }) => (
  <RecipesProvider recipes={recipes}>
    <div className="w-72">{children}</div>
  </RecipesProvider>
);
const style = (el: Element) => getComputedStyle(el);
const part = (root: ParentNode, slot: string) =>
  root.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;

/** The project's dial and selectors, set side by side by its default. */
export const ItsOwnDial: Story = {
  render: () => (
    <Page>
      <TimePicker label="Alarm" defaultValue={new Time(7, 0)} />
    </Page>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(part(canvasElement, "time-picker-trigger"));
    const dialog = await screen.findByRole("dialog");
    const hour = part(dialog, "time-picker-hour");
    await expect(style(hour).borderTopRightRadius).toBe("12px");
    await expect(style(hour).borderTopLeftRadius).toBe("0px");
    await expect(style(hour.firstElementChild!).display).toBe("none");
    await expect(part(dialog, "time-picker-handle")).toHaveClass("bg-tertiary");
    // Horizontal, by the recipe: the dial is beside the selectors.
    await expect(part(dialog, "time-picker-dial").getBoundingClientRect().left).toBeGreaterThan(
      part(dialog, "time-picker-minute").getBoundingClientRect().right,
    );
  },
};

/** A press told from an open dialog. React Aria marks the trigger pressed for
 *  as long as its dialog is open; the field's root says it is open. This holds
 *  for every field drawn as a trigger, `Select` too. */
export const APressIsNotAnOpenDialog: Story = {
  render: () => (
    <Page>
      <TimePicker label="Alarm" shape="morphing" defaultValue={new Time(7, 0)} />
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const trigger = part(canvasElement, "time-picker-trigger");
    const corner = () => style(trigger).borderTopRightRadius;
    await expect(corner()).toBe("12px");
    const user = userEvent.setup();
    trigger.focus();
    await user.keyboard("{Enter>}");
    await waitFor(() => expect(trigger).toHaveAttribute("data-pressed"));
    await waitFor(() => expect(corner()).toBe("6px"));
    await user.keyboard("{/Enter}");
    await screen.findByRole("dialog");
    // Still marked pressed, and no longer drawn so.
    await expect(trigger).toHaveAttribute("data-pressed");
    await waitFor(() => expect(corner()).toBe("2px"));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(corner()).toBe("12px"));
  },
};

/** The keyboard's ring on a selector of the project's shape. */
export const KeyboardRing: Story = {
  render: () => (
    <Page>
      <TimePicker label="Alarm" defaultValue={new Time(7, 0)} />
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const trigger = part(canvasElement, "time-picker-trigger");
    await userEvent.tab();
    await waitFor(() => expect(style(trigger).outlineStyle).toBe("solid"));
    await expect(style(trigger).borderTopRightRadius).toBe("12px");
    await userEvent.keyboard("{Enter}");
    const hour = part(await screen.findByRole("dialog"), "time-picker-hour");
    await userEvent.tab();
    await expect(hour).toHaveFocus();
    await waitFor(() => expect(style(hour).outlineStyle).toBe("solid"));
    await expect(style(hour).borderTopRightRadius).toBe("12px");
  },
};
