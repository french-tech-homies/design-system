import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import Checkbox, {
  CheckboxGroup,
  extendCheckboxGroupRecipe,
  extendCheckboxRecipe,
} from "@french-tech-homies/design-system/components/Checkbox";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, CUT, expectCut, partOf, pressing, style, tabTo } from "../identity";

/**
 * A project's identity on the kit's checkbox: a square box in its own colour, a
 * cut state layer, and a tighter group.
 */
const meta = {
  title: "MD3/Selection/Checkbox/Project identity",
  component: Checkbox,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  checkbox: extendCheckboxRecipe({
    slots: { target: CUT, box: "rounded-none" },
    variants: {
      selection: {
        selected: { base: "text-tertiary", box: "border-tertiary bg-tertiary", stateLayer: "bg-tertiary", icon: "text-on-tertiary" },
      },
    },
  }),
  checkboxGroup: extendCheckboxGroupRecipe({ slots: { base: "gap-1", label: "uppercase" } }),
};

export const OwnBoxAndLayer: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <CheckboxGroup label="Toppings" defaultValue={["olives"]}>
        <Checkbox value="olives">Olives</Checkbox>
        <Checkbox value="capers">Capers</Checkbox>
      </CheckboxGroup>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("checkbox", { name: "Olives" });
    const olives = input.closest<HTMLElement>('[data-slot="checkbox"]')!;
    const box = partOf(olives, "checkbox-box");
    const layer = partOf(olives, "state-layer");
    await expect(style(box).backgroundColor).toBe(colorOf(box, "tertiary"));
    await expect(style(box).borderRadius).toBe("0px");
    await expect(style(partOf(olives, "checkbox-icon")).color).toBe(colorOf(box, "on-tertiary"));
    // The label too, and of the ticked one alone.
    const capers = canvas.getByRole("checkbox", { name: "Capers" }).closest("label")!;
    await expect(style(olives).color).toBe(colorOf(box, "tertiary"));
    await expect(style(capers).color).toBe(colorOf(box, "on-surface"));
    await expect(style(canvas.getByText("Toppings")).textTransform).toBe("uppercase");
    await expect(style(canvas.getByRole("group", { name: "Toppings" })).rowGap).toBe("4px");
    // The keyboard's focus is the layer, in the project's shape.
    await expect(style(layer).opacity).toBe("0");
    await tabTo(input);
    await waitFor(() => expect(Number(style(layer).opacity)).toBeGreaterThan(0));
    await expectCut(layer);
    // Under a press the layer keeps the project's colour: Material's `selected`
    // changes it, and that went with the value.
    await pressing(
      input,
      () => expect(style(layer).backgroundColor).toBe(colorOf(layer, "tertiary")),
      { key: " ", marked: olives },
    );
    // The press unticked it: once more, for the picture.
    await userEvent.keyboard(" ");
    await expect(input).toBeChecked();
    input.blur();
  },
};
