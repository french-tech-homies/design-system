import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { expect, waitFor, within } from "storybook/test";
import { Button, extendButtonRecipe } from "@french-tech-homies/design-system/components/Button";
import {
  ButtonGroup,
  extendButtonGroupRecipe,
} from "@french-tech-homies/design-system/components/ButtonGroup";
import {
  extendIconButtonRecipe,
  IconButton,
} from "@french-tech-homies/design-system/components/IconButton";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { Star } from "lucide-react";
import { CUT, expectCut, pressing, style, tabTo } from "../identity";

/**
 * A project's identity on the kit's button groups: the corners of a connected
 * group are the group's recipe's, not `Button`'s, and a standard group's
 * widening is a value a project leaves out.
 */
const meta = {
  title: "MD3/Actions/Button group/Project identity",
  component: ButtonGroup,
  parameters: { layout: "centered" },
} satisfies Meta<typeof ButtonGroup>;

export default meta;
type Story = StoryObj;

// The project says its name to TypeScript, once.
declare module "@french-tech-homies/design-system/components/ButtonGroup" {
  interface ButtonGroupShapes {
    cut: true;
  }
}

// Once, outside every component.
const cutButtons = {
  button: extendButtonRecipe({ variants: { shape: { round: CUT } } }),
  iconButton: extendIconButtonRecipe({ variants: { shape: { round: CUT } } }),
};
const cutGroups = {
  ...cutButtons,
  buttonGroup: extendButtonGroupRecipe({
    // The group's own part of the shape: a wider space.
    variants: { shape: { cut: { base: "gap-2", item: CUT } } },
    defaultVariants: { shape: "cut" },
  }),
};
const stillGroups = {
  buttonGroup: extendButtonGroupRecipe({ defaultVariants: { press: "none", size: "xsmall" } }),
};

const Connected = ({ label, shape }: { label: string; shape?: "round" }) => (
  <ButtonGroup
    variant="connected"
    selectionMode="multiple"
    defaultSelectedKeys={["b"]}
    aria-label={label}
    shape={shape}
  >
    <Button isToggle id="a">{`${label} A`}</Button>
    <Button isToggle id="b">{`${label} B`}</Button>
    <IconButton isToggle id="c" icon={Star} aria-label={`${label} C`} />
  </ButtonGroup>
);

const named = (canvasElement: HTMLElement, name: string) =>
  within(canvasElement).getByRole("button", { name });

/** A connected group draws its own recipe's corners: a project's cut buttons
 *  keep Material's in one until the group is given the cut too. */
export const ConnectedCorners: Story = {
  render: () => (
    <div className="flex w-96 flex-col gap-6">
      <Connected label="Material" />
      <RecipesProvider recipes={cutButtons}>
        <Connected label="Buttons" />
      </RecipesProvider>
      <RecipesProvider recipes={cutGroups}>
        <Connected label="Group" />
        <Connected label="Round" shape="round" />
      </RecipesProvider>
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const place of ["A", "B", "C"]) {
      const theirs = style(named(canvasElement, `Material ${place}`));
      for (const label of ["Buttons", "Round"]) {
        const button = style(named(canvasElement, `${label} ${place}`));
        await expect(button.borderRadius).toBe(theirs.borderRadius);
        await expect(button.getPropertyValue("corner-shape")).toBe(
          theirs.getPropertyValue("corner-shape"),
        );
      }
      // At rest, selected (B) and pressed: nothing of Material's comes back.
      const own = named(canvasElement, `Group ${place}`);
      await expectCut(own);
      await pressing(own, () => expectCut(own));
    }
    // The space is the cut's: a group given another shape does not have it.
    const gap = (label: string) =>
      style(named(canvasElement, `${label} A`).parentElement!).columnGap;
    await expect(gap("Group")).toBe("8px");
    await expect(gap("Round")).toBe("2px");
    const last = named(canvasElement, "Group C");
    // The arrow keys move inside a group: the press above left the focus here.
    await tabTo(last);
    await expect(style(last).outlineStyle).toBe("solid");
    await expectCut(last);
    last.blur();
  },
};

const Standard = ({ children, label }: { children?: ReactNode; label: string }) => (
  <ButtonGroup aria-label={label}>
    <Button>{`${label} save`}</Button>
    <IconButton icon={Star} aria-label={`${label} star`} />
    {children}
  </ButtonGroup>
);

/** With no widening the button's own dip is back; and a default size is the
 *  group's space alone, never its buttons' size. */
export const NoWidening: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <Standard label="Material" />
      <RecipesProvider recipes={stillGroups}>
        <Standard label="Still" />
      </RecipesProvider>
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const part of ["save", "star"]) {
      const wide = named(canvasElement, `Material ${part}`);
      const rest = parseFloat(style(wide).width);
      await pressing(wide, async () => {
        await waitFor(() => expect(parseFloat(style(wide).width)).toBeCloseTo(rest + 6, 1));
        await expect(style(wide).scale).toBe("none");
      });
    }
    // One group, then the other: a toolbar entered again gives the focus back
    // to the button that had it.
    for (const part of ["save", "star"]) {
      const still = named(canvasElement, `Still ${part}`);
      const { width } = style(still);
      await pressing(still, async () => {
        await waitFor(() => expect(style(still).scale).toBe("0.97"));
        await expect(style(still).width).toBe(width);
      });
      await expect(style(still).height).toBe("40px");
    }
    named(canvasElement, "Still star").blur();
    const gap = (label: string) =>
      style(within(canvasElement).getByRole("toolbar", { name: label })).columnGap;
    await expect(gap("Material")).toBe("12px");
    await expect(gap("Still")).toBe("18px");
  },
};
