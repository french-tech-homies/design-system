import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";
import Radio, {
  extendRadioGroupRecipe,
  extendRadioRecipe,
  RadioGroup,
} from "@french-tech-homies/design-system/components/Radio";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, CUT, expectCut, partOf, pressing, style, tabTo } from "../identity";

/**
 * A project's identity on the kit's radio button: a ring and a dot of its own,
 * a cut state layer, and a group that is a row by default.
 */
const meta = {
  title: "MD3/Selection/Radio/Project identity",
  component: Radio,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Radio>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  radio: extendRadioRecipe({
    slots: { target: CUT, ring: "rounded-[4px]", dot: "rounded-[1px] transition-none" },
    variants: {
      selection: {
        selected: { base: "text-tertiary", ring: "border-tertiary", dot: "bg-tertiary", stateLayer: "bg-tertiary" },
      },
    },
  }),
  radioGroup: extendRadioGroupRecipe({ defaultVariants: { orientation: "horizontal" } }),
};

export const OwnRingAndRow: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <RadioGroup label="Size" defaultValue="s">
        <Radio value="s">Small</Radio>
        <Radio value="l">Large</Radio>
      </RadioGroup>
      <RadioGroup label="Colour" orientation="vertical" defaultValue="red">
        <Radio value="red">Red</Radio>
        <Radio value="blue">Blue</Radio>
      </RadioGroup>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("radio", { name: "Small" });
    const small = input.closest<HTMLElement>('[data-slot="radio"]')!;
    const ring = partOf(small, "radio-ring");
    const layer = partOf(small, "state-layer");
    await expect(style(ring).borderTopColor).toBe(colorOf(ring, "tertiary"));
    await expect(style(ring).borderRadius).toBe("4px");
    await expect(style(partOf(small, "radio-dot")).backgroundColor).toBe(colorOf(ring, "tertiary"));
    // The label too, and of the chosen one alone.
    const large = canvas.getByRole("radio", { name: "Large" }).closest("label")!;
    await expect(style(small).color).toBe(colorOf(ring, "tertiary"));
    await expect(style(large).color).toBe(colorOf(ring, "on-surface"));
    // The default is the recipe's, for what is drawn and for React Aria.
    const size = canvas.getByRole("radiogroup", { name: "Size" });
    await expect(size).toHaveAttribute("aria-orientation", "horizontal");
    await expect(style(size).flexDirection).toBe("row");
    const colour = canvas.getByRole("radiogroup", { name: "Colour" });
    await expect(style(colour).flexDirection).toBe("column");
    // The keyboard's focus is the layer, in the project's shape.
    await expect(style(layer).opacity).toBe("0");
    await tabTo(input);
    await waitFor(() => expect(Number(style(layer).opacity)).toBeGreaterThan(0));
    await expectCut(layer);
    // Material's `selected` changes the layer's colour under a press: this
    // one names no such change.
    await pressing(
      input,
      () => expect(style(layer).backgroundColor).toBe(colorOf(layer, "tertiary")),
      { key: " ", marked: small },
    );
    input.blur();
  },
};
