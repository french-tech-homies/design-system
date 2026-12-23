import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, spyOn, userEvent, waitFor, within } from "storybook/test";
import { Mail } from "lucide-react";
import {
  extendFieldRecipe,
  type FieldRecipeExtension,
} from "@french-tech-homies/design-system/components/field-recipe";
import { TextField } from "@french-tech-homies/design-system/components/TextField";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";

import { settled } from "../settled";

/**
 * A project's identity on the kit's text field, through the recipe every
 * field shares (`extendFieldRecipe`): a shape and a variant of its own, its
 * defaults, and what a state does. That the one recipe reaches every field is
 * `FieldRecipe.stories.tsx`; what `recipe.ts` does for all, Button's.
 */
const meta = {
  title: "MD3/Text inputs/Text field/Project identity",
  component: TextField,
  parameters: { layout: "centered" },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

// The project says its names to TypeScript, once.
declare module "@french-tech-homies/design-system/components/field-recipe" {
  interface FieldShapes {
    cut: true;
    wide: true;
  }
  interface FieldVariants {
    quiet: true;
  }
}

const identity = {
  variants: {
    shape: {
      cut: { container: "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel]" },
      // A corner wider than Material's inset: the text and the notch start past it.
      wide: { container: "rounded-[28px] [--field-inset:2rem]" },
    },
    variant: {
      // Colours alone, and what its lines are: the structure is the recipe's.
      quiet: {
        container:
          "bg-surface-container-high outline-2 -outline-offset-2 outline-transparent group-data-invalid/tf:outline-error",
      },
    },
  },
  compoundVariants: [
    {
      variant: "quiet",
      kind: ["text", "composite", "segmented"],
      class: { container: "focus-within:outline-tertiary" },
    },
  ],
} satisfies FieldRecipeExtension;

// Once, outside every component.
const recipe = extendFieldRecipe(identity);
const recipes = { field: recipe };

const Stack = ({ children }: { children: React.ReactNode }) => (
  <div className="flex w-80 flex-col gap-6">{children}</div>
);

const style = (el: Element) => getComputedStyle(el);
const fieldOf = (canvasElement: HTMLElement, name: string | RegExp) => {
  const input = within(canvasElement).getByRole("textbox", { name });
  const root = input.closest<HTMLElement>('[data-slot="text-field"]')!;
  const part = (slot: string) => root.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;
  return {
    root,
    input,
    container: part("text-field-container"),
    label: part("label"),
    line: part("active-indicator"),
    layer: part("state-layer"),
  };
};
/** How far the label's middle is from the top of the box. */
const labelAt = ({ label, container }: ReturnType<typeof fieldOf>) => {
  const box = label.getBoundingClientRect();
  return box.top + box.height / 2 - container.getBoundingClientRect().top;
};
/** The Editorial preset stacks the label above the box, in CSS of its own: it
 *  neither floats nor cuts a notch there, and only that is left unread. */
const labelFloats = (canvasElement: HTMLElement) => !canvasElement.closest(".preset-editorial");
const corners = (el: Element) => {
  const s = style(el);
  return [
    s.borderTopLeftRadius,
    s.borderTopRightRadius,
    s.borderBottomRightRadius,
    s.borderBottomLeftRadius,
    s.getPropertyValue("corner-shape"),
  ].join(" ");
};

/** A shape and a variant of the project's, beside Material's, by name. The
 *  variant sets colours only: it has the padding and the floating label. */
export const NamedInTheRecipe: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Stack>
        <TextField label="Round" />
        <TextField label="Cut" shape="cut" />
        <TextField label="Cut filled" shape="cut" variant="filled" defaultValue="Habibiz" />
        <TextField label="Quiet" shape="cut" variant="quiet" leadingIcon={Mail} />
        <TextField label="Quiet typed" shape="cut" variant="quiet" prefix="€" suffix="EUR" />
      </Stack>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    await expect(fieldOf(canvasElement, "Round").root).toHaveAttribute("data-shape", "round");
    const cut = fieldOf(canvasElement, "Cut");
    await expect(cut.root).toHaveAttribute("data-shape", "cut");
    await expect(style(cut.container).borderTopRightRadius).toBe("12px");
    await expect(style(cut.container).borderTopLeftRadius).toBe("0px");

    const quiet = fieldOf(canvasElement, "Quiet");
    await expect(quiet.root).toHaveAttribute("data-variant", "quiet");
    await expect(style(quiet.input).paddingLeft).toBe("16px");
    await expect(quiet.container.getBoundingClientRect().height).toBeGreaterThan(50);

    const typed = fieldOf(canvasElement, /^Quiet typed/);
    if (labelFloats(canvasElement)) {
      const middle = typed.container.getBoundingClientRect().height / 2;
      await expect(Math.abs(labelAt(typed) - middle)).toBeLessThan(1);
    }
    await userEvent.type(typed.input, "12");
    // The focus is the variant's own to show, and it does.
    await waitFor(() =>
      expect(style(typed.container).outlineColor).not.toBe(style(quiet.container).outlineColor),
    );
    typed.input.blur();
    if (!labelFloats(canvasElement)) return;
    await waitFor(() => expect(Math.abs(labelAt(typed))).toBeLessThan(1));
  },
};

const ownOutlined = {
  field: extendFieldRecipe({
    variants: {
      variant: {
        outlined: {
          container: "border-2 border-outline-variant",
          label: "bg-[var(--md3-field-notch,var(--md-sys-color-surface))]",
          stateLayer: "hidden",
        },
      },
    },
    compoundVariants: [
      { variant: "outlined", kind: "text", class: { container: "focus-within:border-tertiary" } },
    ],
  }),
};

/** A value under a name Material has takes its place whole: this `outlined`
 *  has none of Material's focus outline, and its label still floats. */
export const AMaterialNameRedefined: Story = {
  render: () => (
    <RecipesProvider recipes={ownOutlined}>
      <Stack>
        <TextField label="Name" />
        <TextField label="Material's" variant="filled" />
      </Stack>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const own = fieldOf(canvasElement, "Name");
    const rest = style(own.container).borderTopColor;
    await userEvent.type(own.input, "Ada");
    await waitFor(() => expect(style(own.container).borderTopColor).not.toBe(rest));
    await expect(style(own.container).outlineStyle).toBe("none");
    await expect(style(own.container).borderTopWidth).toBe("2px");
    if (!labelFloats(canvasElement)) return;
    await waitFor(() => expect(Math.abs(labelAt(own))).toBeLessThan(3));
  },
};

const ownDefaults = {
  field: extendFieldRecipe({ defaultVariants: { variant: "quiet", shape: "cut" } }, recipe),
};

/** The project's defaults: no field names them, and one that names Material's
 *  keeps Material's. */
export const AsTheDefault: Story = {
  render: () => (
    <RecipesProvider recipes={ownDefaults}>
      <Stack>
        <TextField label="Name" />
        <TextField label="Material's" variant="filled" shape="round" />
      </Stack>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const own = fieldOf(canvasElement, "Name");
    await expect(own.root).toHaveAttribute("data-variant", "quiet");
    await expect(own.root).toHaveAttribute("data-shape", "cut");
    await expect(style(own.container).borderTopRightRadius).toBe("12px");
    await expect(own.container).toHaveClass("bg-surface-container-high");
    const theirs = fieldOf(canvasElement, "Material's");
    await expect(theirs.root).toHaveAttribute("data-variant", "filled");
    await expect(style(theirs.container).borderTopRightRadius).not.toBe("12px");
    await expect(style(theirs.line).borderBottomWidth).toBe("1px");
  },
};

const stillLine = {
  field: extendFieldRecipe({
    variants: {
      variant: {
        filled: {
          container:
            "bg-surface-container-highest [--field-padding-top:1.5rem] [--field-padding-bottom:0.5rem] [--field-label-top:0.5rem] [--field-label-shift:0px] [--field-label-inset:0px]",
          indicator: "border-b border-on-surface-variant",
        },
      },
    },
    compoundVariants: [
      { variant: "filled", kind: "text", class: { indicator: "peer-focus:border-primary" } },
    ],
  }),
};

/** What a state does is part of the value: a project's `filled` whose line
 *  changes colour with the focus, and no more. */
export const NoThickerLine: Story = {
  render: () => (
    <Stack>
      <TextField label="Material's" variant="filled" />
      <RecipesProvider recipes={stillLine}>
        <TextField label="Still" variant="filled" />
      </RecipesProvider>
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    const kit = fieldOf(canvasElement, "Material's");
    await userEvent.click(kit.input);
    await waitFor(() => expect(style(kit.line).borderBottomWidth).toBe("2px"));
    const still = fieldOf(canvasElement, "Still");
    const rest = style(still.line).borderBottomColor;
    await userEvent.click(still.input);
    await waitFor(() => expect(style(still.line).borderBottomColor).not.toBe(rest));
    await settled();
    await expect(style(still.line).borderBottomWidth).toBe("1px");
  },
};

/** The lines follow the project's corners: the filled field's active
 *  indicator, its state layer and the outlined field's focus outline. */
export const LinesOnAShape: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Stack>
        <TextField label="Filled" variant="filled" shape="cut" />
        <TextField label="Invalid" variant="filled" shape="cut" isInvalid errorMessage="Required" />
        <TextField label="Outlined" shape="cut" />
      </Stack>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    for (const name of ["Filled", "Invalid"]) {
      const field = fieldOf(canvasElement, name);
      await userEvent.click(field.input);
      await waitFor(() => expect(style(field.line).borderBottomWidth).toBe("2px"));
      // The line is an edge of a layer with the container's box and corners.
      await expect(corners(field.line)).toBe(corners(field.container));
      await expect(corners(field.line)).toContain("12px");
      await expect(corners(field.layer)).toBe(corners(field.container));
      const line = field.line.getBoundingClientRect();
      const box = field.container.getBoundingClientRect();
      await expect([line.top, line.width, line.height]).toEqual([box.top, box.width, box.height]);
    }
    const outlined = fieldOf(canvasElement, "Outlined");
    await userEvent.click(outlined.input);
    await waitFor(() => expect(style(outlined.container).outlineWidth).toBe("3px"));
    await expect(style(outlined.container).outlineStyle).toBe("solid");
    await expect(style(outlined.container).borderBottomLeftRadius).toBe("12px");
  },
};

/** The label's notch on a wide corner: the shape says where the text starts,
 *  and the notch is cut past the corner, in line with it. */
export const TheNotch: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Stack>
        <TextField label="Name" shape="wide" defaultValue="Ada" />
        <TextField label="Email" shape="wide" leadingIcon={Mail} defaultValue="ada@example.com" />
      </Stack>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    if (!labelFloats(canvasElement)) return;
    for (const name of ["Name", "Email"]) {
      const { label, input, container } = fieldOf(canvasElement, name);
      const left = label.getBoundingClientRect().left;
      const text = left + Number.parseFloat(style(label).paddingLeft);
      const typed =
        input.getBoundingClientRect().left + Number.parseFloat(style(input).paddingLeft);
      await expect(Math.abs(text - typed)).toBeLessThan(1);
      // The line starts at the end of the corner.
      await expect(left - container.getBoundingClientRect().left).toBeGreaterThanOrEqual(28);
      // And it is hidden behind the label, which is painted.
      await expect(style(label).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    }
  },
};

// The structure is not a project's to replace: a rule names it.
// @ts-expect-error `kind` is not an axis an extension gives values to.
void ({ variants: { kind: { text: "p-0" } } } satisfies FieldRecipeExtension);

/** A wrong name is refused where the recipe is made; a field given a name its
 *  recipe lacks says so in the console, and is still drawn. */
export const WrongNamesAreRefused: Story = {
  beforeEach: () => {
    const said = spyOn(console, "error").mockImplementation(() => undefined);
    return () => said.mockRestore();
  },
  render: () => (
    <Stack>
      <TextField label="Misspelt" shape={"cutt" as never} />
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    await expect(() =>
      extendFieldRecipe({ defaultVariants: { shape: "cutt" as never } }, recipe),
    ).toThrow(/^Field recipe: .*"cutt" is not one of .*"cut"/);
    await expect(fieldOf(canvasElement, "Misspelt").container).toBeVisible();
    await expect(console.error).toHaveBeenCalledWith(
      expect.stringMatching(/^Field: shape "cutt" is not in the recipe/),
    );
  },
};

/** The keyboard's focus on the project's shape. A text field's ring is its
 *  own outline, drawn inwards on the same corners. */
export const KeyboardRing: Story = {
  render: () => (
    <RecipesProvider recipes={ownDefaults}>
      <Stack>
        <TextField label="Outlined" variant="outlined" />
        <TextField label="Quiet" />
      </Stack>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const { input, container } = fieldOf(canvasElement, "Outlined");
    await userEvent.tab();
    await expect(input).toHaveFocus();
    await waitFor(() => expect(style(container).outlineWidth).toBe("3px"));
    await expect(style(container).outlineStyle).toBe("solid");
    await expect(style(container).borderTopRightRadius).toBe("12px");
  },
};
