import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import {
  ComboBox,
  ComboBoxItem,
  extendComboBoxRecipe,
} from "@french-tech-homies/design-system/components/ComboBox";
import { extendFieldRecipe } from "@french-tech-homies/design-system/components/field-recipe";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";

/**
 * A project's identity on the kit's combo box: its box is the recipe every
 * field shares (`field`, see the text field's "Project identity"), and its
 * chips, its trigger and its menu are its own (`comboBox`).
 */
// `ComboBox` is generic, so the meta does not bind `component`.
const meta = {
  title: "MD3/Text inputs/ComboBox/Project identity",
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
  comboBox: extendComboBoxRecipe({
    slots: {
      // Its own corners, and no tint under the pointer.
      chip: "rounded-none rounded-tr-[8px] [corner-shape:bevel] bg-secondary-container text-on-secondary-container hover:bg-secondary-container",
      trigger: "rounded-none",
      popover: `${CUT} bg-surface-container-lowest`,
    },
  }),
};

const courses = [
  { id: "starters", name: "Starters" },
  { id: "mains", name: "Mains" },
  { id: "drinks", name: "Drinks" },
];
const Courses = () => (
  <ComboBox
    label="Courses"
    selectionMode="multiple"
    items={courses}
    defaultValue={["mains", "drinks"]}
    className="w-96"
  >
    {(item) => <ComboBoxItem id={item.id} label={item.name} />}
  </ComboBox>
);
const style = (el: Element) => getComputedStyle(el);
const part = (root: ParentNode, slot: string) =>
  root.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;

/** The project's chips and menu, in the project's field. */
export const ItsOwnChipsAndMenu: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Courses />
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    await expect(style(part(canvasElement, "combo-box-container")).borderTopRightRadius).toBe("12px");
    const chip = part(canvasElement, "input-chip");
    await expect(style(chip).borderTopRightRadius).toBe("8px");
    await expect(style(chip).borderTopLeftRadius).toBe("0px");
    await expect(chip).toHaveClass("hover:bg-secondary-container");
    await expect(chip).not.toHaveClass("hover:bg-surface-container-high");
    await userEvent.click(part(canvasElement, "combo-box-trigger"));
    const popover = (await screen.findByRole("listbox")).closest<HTMLElement>(
      '[data-slot="combo-box-popover"]',
    )!;
    await expect(style(popover).borderTopRightRadius).toBe("12px");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  },
};

/** The keyboard's ring on a chip of the project's shape. */
export const KeyboardRing: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Courses />
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const chip = part(canvasElement, "input-chip");
    chip.focus();
    await waitFor(() => expect(style(chip).outlineStyle).toBe("solid"));
    await expect(style(chip).borderTopRightRadius).toBe("8px");
  },
};
