import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect } from "storybook/test";
import { ComboBox, ComboBoxItem } from "@french-tech-homies/design-system/components/ComboBox";
import { extendFieldRecipe } from "@french-tech-homies/design-system/components/field-recipe";
import { NumberField } from "@french-tech-homies/design-system/components/NumberField";
import { PhoneField } from "@french-tech-homies/design-system/components/PhoneField";
import { Select, SelectItem } from "@french-tech-homies/design-system/components/Select";
import { TextField } from "@french-tech-homies/design-system/components/TextField";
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

const everyField = { field: cut };

const courses = [
  { id: "starters", name: "Starters" },
  { id: "mains", name: "Mains" },
];

/** Every field of the kit, by the `data-slot` of its box. */
const fields: Record<string, React.ReactNode> = {
  "text-field-container": <TextField label="Name" defaultValue="Ada" />,
  "number-field-container": <NumberField label="Tables" steppers defaultValue={12} />,
  "phone-field-container": <PhoneField label="Phone" defaultValue="+33612345678" />,
  "select-trigger": (
    <Select label="Course" items={courses} defaultValue="mains">
      {(item) => <SelectItem id={item.id} label={item.name} />}
    </Select>
  ),
  "combo-box-container": (
    <ComboBox label="Courses" selectionMode="multiple" items={courses} defaultValue={["mains"]}>
      {(item) => <ComboBoxItem id={item.id} label={item.name} />}
    </ComboBox>
  ),
};

const Grid = ({ children }: { children: React.ReactNode }) => (
  <div className="grid w-160 grid-cols-2 items-start gap-6">{children}</div>
);

const box = (canvasElement: HTMLElement, slot: string) =>
  canvasElement.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;

/** The project's shape, given once, on every field. */
export const EveryField: Story = {
  render: () => (
    <RecipesProvider recipes={everyField}>
      <Grid>
        {Object.entries(fields).map(([slot, field]) => (
          <React.Fragment key={slot}>{field}</React.Fragment>
        ))}
      </Grid>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    for (const slot of Object.keys(fields)) {
      const { borderTopRightRadius, borderTopLeftRadius } = getComputedStyle(
        box(canvasElement, slot),
      );
      await expect([slot, borderTopLeftRadius, borderTopRightRadius]).toEqual([slot, "0px", "12px"]);
    }
  },
};
