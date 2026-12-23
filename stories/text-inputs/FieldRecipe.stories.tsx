import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { parseDate, Time } from "@internationalized/date";
import { expect } from "storybook/test";
import { ComboBox, ComboBoxItem } from "@french-tech-homies/design-system/components/ComboBox";
import {
  DatePicker,
  DateRangePicker,
} from "@french-tech-homies/design-system/components/DatePicker";
import { extendFieldRecipe } from "@french-tech-homies/design-system/components/field-recipe";
import { NumberField } from "@french-tech-homies/design-system/components/NumberField";
import { PhoneField } from "@french-tech-homies/design-system/components/PhoneField";
import { Select, SelectItem } from "@french-tech-homies/design-system/components/Select";
import { TextField } from "@french-tech-homies/design-system/components/TextField";
import { TimePicker } from "@french-tech-homies/design-system/components/TimePicker";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";

/**
 * One recipe restyles every field: a project gives its shape once, under the
 * key `field` of `RecipesProvider`, and the box of every field of the kit is
 * drawn with it. What a value may hold is the text field's page, "Project
 * identity".
 */
const meta = {
  title: "MD3/Text inputs/One recipe for every field",
  parameters: { layout: "centered" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

declare module "@french-tech-homies/design-system/components/field-recipe" {
  interface FieldShapes {
    cut: true;
  }
}

const cut = extendFieldRecipe({
  variants: {
    shape: {
      cut: { container: "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel]" },
    },
  },
  defaultVariants: { shape: "cut" },
});

// A rule for the fields that draw something after the text.
const everyField = {
  field: extendFieldRecipe(
    { compoundVariants: [{ hasTrailingIcon: true, class: { container: "scroll-mt-4" } }] },
    cut,
  ),
};

const courses = [
  { id: "starters", name: "Starters" },
  { id: "mains", name: "Mains" },
];

/** Every field of the kit, by the `data-slot` of its root and of its box. */
const fields: Record<string, React.ReactNode> = {
  "text-field text-field-container": <TextField label="Name" defaultValue="Ada" />,
  "number-field number-field-container": <NumberField label="Tables" steppers defaultValue={12} />,
  "phone-field phone-field-container": <PhoneField label="Phone" defaultValue="+33612345678" />,
  "select select-trigger": (
    <Select label="Course" items={courses} defaultValue="mains">
      {(item) => <SelectItem id={item.id} label={item.name} />}
    </Select>
  ),
  "combo-box combo-box-container": (
    <ComboBox label="Courses" selectionMode="multiple" items={courses} defaultValue={["mains"]}>
      {(item) => <ComboBoxItem id={item.id} label={item.name} />}
    </ComboBox>
  ),
  "date-picker date-picker-field": (
    <DatePicker label="Date" defaultValue={parseDate("2026-06-15")} />
  ),
  "date-range-picker date-picker-field": (
    <DateRangePicker
      label="Stay"
      defaultValue={{ start: parseDate("2026-06-15"), end: parseDate("2026-06-18") }}
    />
  ),
  "time-picker time-picker-trigger": <TimePicker label="Alarm" defaultValue={new Time(7, 0)} />,
};

const Grid = ({ children }: { children: React.ReactNode }) => (
  <div className="grid w-160 grid-cols-2 items-start gap-6">{children}</div>
);

const box = (canvasElement: HTMLElement, name: string) => {
  const [root, slot] = name.split(" ");
  return canvasElement.querySelector<HTMLElement>(`[data-slot="${root}"] [data-slot="${slot}"]`)!;
};

/** The project's shape, given once, on every field. */
export const EveryField: Story = {
  render: () => (
    <RecipesProvider recipes={everyField}>
      <Grid>
        {Object.entries(fields).map(([name, field]) => (
          <React.Fragment key={name}>{field}</React.Fragment>
        ))}
      </Grid>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    for (const name of Object.keys(fields)) {
      const { borderTopRightRadius, borderTopLeftRadius } = getComputedStyle(
        box(canvasElement, name),
      );
      await expect([name, borderTopLeftRadius, borderTopRightRadius]).toEqual([name, "0px", "12px"]);
    }
    // Steppers, chevrons, calendars and a clock: each of these fields says so.
    const trailing = Object.keys(fields).filter(
      (name) => getComputedStyle(box(canvasElement, name)).scrollMarginTop === "16px",
    );
    await expect(trailing.map((name) => name.split(" ")[0])).toEqual([
      "number-field",
      "select",
      "combo-box",
      "date-picker",
      "date-range-picker",
      "time-picker",
    ]);
  },
};

const selectDiffers = {
  field: extendFieldRecipe(
    {
      compoundVariants: [
        {
          component: "select",
          class: { container: "rounded-tr-[4px] bg-surface-container-high" },
        },
      ],
    },
    cut,
  ),
};

/** One field that differs, by a rule of the same recipe: it comes after the
 *  shared value and wins. The other field drawn as a trigger, and every other,
 *  keeps the shared one. */
export const OneComponentDiffers: Story = {
  render: () => (
    <RecipesProvider recipes={selectDiffers}>
      <Grid>
        {["select select-trigger", "time-picker time-picker-trigger"].map((name) => (
          <React.Fragment key={name}>{fields[name]}</React.Fragment>
        ))}
      </Grid>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const select = getComputedStyle(box(canvasElement, "select select-trigger"));
    const time = getComputedStyle(box(canvasElement, "time-picker time-picker-trigger"));
    await expect(select.borderTopRightRadius).toBe("4px");
    await expect(time.borderTopRightRadius).toBe("12px");
    await expect(select.backgroundColor).not.toBe(time.backgroundColor);
    // What the rule does not name is still the shared shape's.
    await expect(select.borderBottomLeftRadius).toBe("12px");
  },
};
