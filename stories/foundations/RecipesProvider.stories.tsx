import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, within } from "storybook/test";
import Button, {
  ButtonRecipeContext,
  extendButtonRecipe,
} from "@french-tech-homies/design-system/components/Button";
import IconButton, {
  extendIconButtonRecipe,
} from "@french-tech-homies/design-system/components/IconButton";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { Star } from "lucide-react";

/**
 * One provider gives a project's recipes to every component under it. Each
 * recipe here gives `round` corners of a measure of its own, which says which
 * recipe drew a button. What a recipe holds: "Project identity", under Button
 * and under Icon button.
 */
const meta = {
  title: "MD3/Foundations/Recipes provider",
  component: RecipesProvider,
  parameters: { layout: "centered" },
  args: { recipes: {} },
} satisfies Meta<typeof RecipesProvider>;

export default meta;
type Story = StoryObj<typeof meta>;

// Defined once, outside every component.
const recipes = {
  button: extendButtonRecipe({ variants: { shape: { round: "rounded-[4px]" } } }),
  iconButton: extendIconButtonRecipe({ variants: { shape: { round: "rounded-[4px]" } } }),
};
const innerRecipes = {
  iconButton: extendIconButtonRecipe({ variants: { shape: { round: "rounded-[10px]" } } }),
  // A key given `undefined` names nothing.
  button: undefined,
};
const buttonsOwn = extendButtonRecipe({ variants: { shape: { round: "rounded-[16px]" } } });

// @ts-expect-error -- a key no component adds is refused by its type.
void (<RecipesProvider recipes={{ iconButtn: recipes.iconButton }} />);

const Pair = ({ name }: { name: string }) => (
  <div className="flex items-center gap-4">
    <Button>{name}</Button>
    <IconButton icon={Star} aria-label={`${name} icon`} />
  </div>
);

const corner = (canvasElement: HTMLElement, name: string) =>
  getComputedStyle(within(canvasElement).getByRole("button", { name })).borderTopLeftRadius;

/** Every component whose key is given takes its recipe. An inner provider
 *  replaces the recipes it names and keeps the outer ones for the rest. */
export const Nested: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="flex flex-col gap-4">
        <Pair name="Outer" />
        <RecipesProvider recipes={innerRecipes}>
          <Pair name="Inner" />
        </RecipesProvider>
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    await expect(corner(canvasElement, "Outer")).toBe("4px");
    await expect(corner(canvasElement, "Outer icon")).toBe("4px");
    await expect(corner(canvasElement, "Inner")).toBe("4px");
    await expect(corner(canvasElement, "Inner icon")).toBe("10px");
  },
};

/** A component's own context wins over the provider, inside it or outside,
 *  and speaks for that component alone. */
export const AnOwnContextWins: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <RecipesProvider recipes={recipes}>
        <ButtonRecipeContext.Provider value={buttonsOwn}>
          <Pair name="Inside" />
        </ButtonRecipeContext.Provider>
      </RecipesProvider>
      <ButtonRecipeContext.Provider value={buttonsOwn}>
        <RecipesProvider recipes={recipes}>
          <Pair name="Outside" />
        </RecipesProvider>
      </ButtonRecipeContext.Provider>
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const name of ["Inside", "Outside"]) {
      await expect(corner(canvasElement, name)).toBe("16px");
      await expect(corner(canvasElement, `${name} icon`)).toBe("4px");
    }
  },
};
