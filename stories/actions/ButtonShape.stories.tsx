import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, screen, spyOn, userEvent, waitFor, within } from "storybook/test";
import Button, {
  ButtonRecipeContext,
  type ButtonRecipeExtension,
  defineButtonShape,
  extendButtonRecipe,
} from "@french-tech-homies/design-system/components/Button";
import {
  extendLoadingIndicatorRecipe,
  LoadingIndicator,
  LoadingIndicatorRecipeContext,
} from "@french-tech-homies/design-system/components/LoadingIndicator";
import { Menu } from "@french-tech-homies/design-system/components/Menu";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { Download } from "lucide-react";

/**
 * A project's identity on the kit's Button: React Aria's behaviour, Material's
 * sizes, colours and state layer, and a shape and a variant the project
 * named. No component is copied, and no kit file is edited.
 */
const meta = {
  title: "MD3/Actions/Button/Project identity",
  component: Button,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

// 1. The project says its names to TypeScript, once.
declare module "@french-tech-homies/design-system/components/Button" {
  interface ButtonShapes {
    cut: true;
    still: true;
  }
  interface ButtonVariants {
    quiet: true;
  }
}

const CUT = "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel]";

// 2. It extends Material's recipe with what they mean.
const identity = {
  variants: {
    shape: {
      // Two corners cut, and cut a little less under a press. A value may
      // name an inner part too: the state layer is a little stronger here.
      cut: {
        base: `${CUT} data-pressed:rounded-tr-[6px] data-pressed:rounded-bl-[6px]`,
        stateLayer: "group-hover/button:opacity-20",
      },
      // The same corners with no pressed ones: the press does not move them.
      still: CUT,
    },
    variant: {
      quiet: { base: "bg-surface-container-high text-on-surface", stateLayer: "bg-on-surface" },
    },
  },
  // What the project's variant is in `color="error"`: its own to say.
  compoundVariants: [
    { variant: "quiet", color: "error", class: { base: "text-error", stateLayer: "bg-error" } },
  ],
} satisfies ButtonRecipeExtension;
const recipe = extendButtonRecipe(identity);

const Row = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-4">{children}</div>
);

const material = ["filled", "tonal", "elevated", "outlined", "text"] as const;

const style = (el: Element, pseudo?: string) => getComputedStyle(el, pseudo);
const named = (canvasElement: HTMLElement, name: string) =>
  within(canvasElement).getByRole("button", { name });
/** Holds Enter on `button`, runs `held`, and lets go. */
async function pressing(button: HTMLElement, held: () => Promise<void>) {
  // One session: a key held in one is not let go by another.
  const user = userEvent.setup();
  button.focus();
  await user.keyboard("{Enter>}");
  await waitFor(() => expect(button).toHaveAttribute("data-pressed"));
  await held();
  await user.keyboard("{/Enter}");
  await waitFor(() => expect(button).not.toHaveAttribute("data-pressed"));
}

/** 3. It gives the recipe once, above its pages, and uses the names as props. */
export const NamedInTheRecipe: Story = {
  render: () => (
    <ButtonRecipeContext.Provider value={recipe}>
      <div className="flex flex-col gap-6">
        <Row>
          {material.map((variant) => (
            <Button key={variant} variant={variant}>
              Material
            </Button>
          ))}
        </Row>
        <Row>
          {material.map((variant) => (
            <Button key={variant} variant={variant} shape="cut" icon={Download}>
              Project
            </Button>
          ))}
          <Button variant="quiet" shape="cut">
            Quiet
          </Button>
        </Row>
      </div>
    </ButtonRecipeContext.Provider>
  ),
  play: async ({ canvasElement }) => {
    const round = within(canvasElement).getAllByRole("button", { name: "Material" })[0]!;
    const cut = within(canvasElement).getAllByRole("button", { name: "Project" })[0]!;
    const quiet = named(canvasElement, "Quiet");
    await expect(round).toHaveAttribute("data-shape", "round");
    await expect(cut).toHaveAttribute("data-shape", "cut");
    await expect(style(cut).borderTopRightRadius).toBe("12px");
    await expect(style(cut).borderTopLeftRadius).toBe("0px");
    await expect(quiet).toHaveAttribute("data-variant", "quiet");
    // The state layer keeps inside the cut, as the ring and the outline do.
    const layer = cut.querySelector('[data-slot="state-layer"]')!;
    await expect(style(layer).borderTopRightRadius).toBe("12px");
    await expect(style(layer).getPropertyValue("corner-shape")).toBe(
      style(cut).getPropertyValue("corner-shape"),
    );
    // A value's classes for an inner part follow the button's shape, not the
    // recipe's default.
    await expect(layer.className).toContain("group-hover/button:opacity-20");
    await expect(round.querySelector('[data-slot="state-layer"]')!.className).not.toContain(
      "group-hover/button:opacity-20",
    );
  },
};

const ownDefaults = extendButtonRecipe(
  { defaultVariants: { shape: "cut", variant: "outlined", size: "medium", color: "error" } },
  recipe,
);

/** The project's defaults, on every axis: no button names them, and one that
 *  names Material's keeps Material's. */
export const AsTheDefault: Story = {
  render: () => (
    <ButtonRecipeContext.Provider value={ownDefaults}>
      <Row>
        <Button>Delete</Button>
        <Button isToggle>Pin</Button>
        <Button shape="round" variant="filled" size="small" color="primary">
          Material's
        </Button>
      </Row>
    </ButtonRecipeContext.Provider>
  ),
  play: async ({ canvasElement }) => {
    const own = named(canvasElement, "Delete");
    for (const [name, value] of [
      ["data-shape", "cut"],
      ["data-variant", "outlined"],
      ["data-size", "medium"],
      ["data-color", "error"],
    ] as const) {
      await expect(own).toHaveAttribute(name, value);
    }
    await expect(style(own).height).toBe("56px");
    await expect(style(own).borderTopWidth).toBe("1px");
    const toggle = named(canvasElement, "Pin");
    await expect(toggle).toHaveAttribute("data-shape", "cut");
    await expect(toggle).toHaveAttribute("data-variant", "outlined");
    const theirs = named(canvasElement, "Material's");
    await expect(theirs).toHaveAttribute("data-shape", "round");
    await expect(style(theirs).height).toBe("40px");
    // A toggle has one colour, whatever the recipe's default.
    await expect(style(toggle).color).not.toBe(style(own).color);
  },
};

const squaredRound = extendButtonRecipe({ variants: { shape: { round: "rounded-none" } } });

/** A value under a name Material has takes its place whole: this `round` has
 *  none of Material's corners left, at any size or under a press. */
export const AMaterialNameRedefined: Story = {
  render: () => (
    <ButtonRecipeContext.Provider value={squaredRound}>
      <Row>
        <Button size="xsmall">Extra small</Button>
        <Button>Small</Button>
        <Button size="medium">Medium</Button>
        <Button shape="square">Square</Button>
      </Row>
    </ButtonRecipeContext.Provider>
  ),
  play: async ({ canvasElement }) => {
    for (const name of ["Extra small", "Small", "Medium"]) {
      const button = named(canvasElement, name);
      await expect(button).toHaveAttribute("data-shape", "round");
      await expect(style(button).borderTopLeftRadius).toBe("0px");
    }
    const small = named(canvasElement, "Small");
    await pressing(small, async () => {
      await expect(style(small).borderTopLeftRadius).toBe("0px");
    });
    // Material's other shape is untouched.
    const square = named(canvasElement, "Square");
    await expect(style(square).borderTopLeftRadius).toBe(
      style(square).getPropertyValue("--button-corner-square"),
    );
  },
};

const ownFilled = extendButtonRecipe({
  variants: {
    variant: { filled: { base: "bg-tertiary text-on-tertiary", stateLayer: "bg-on-tertiary" } },
  },
});

/** A variant under a name Material has takes Material's rules for it away
 *  too: this `filled` has none of Material's error or toggle colours left, and
 *  a button that asks it for `color="error"` says that no rule draws it. */
export const AMaterialVariantRedefined: Story = {
  // The console is watched from before the first render: a message is said once.
  beforeEach: () => {
    const said = spyOn(console, "error").mockImplementation(() => undefined);
    return () => said.mockRestore();
  },
  render: () => (
    <ButtonRecipeContext.Provider value={ownFilled}>
      <Row>
        <Button>Plain</Button>
        <Button color="error">Error</Button>
        <Button isToggle>Unselected</Button>
        <Button variant="tonal" color="error">
          Material's
        </Button>
      </Row>
    </ButtonRecipeContext.Provider>
  ),
  play: async ({ canvasElement }) => {
    const plain = named(canvasElement, "Plain");
    await expect(plain).toHaveClass("bg-tertiary");
    for (const name of ["Error", "Unselected"]) {
      await expect(style(named(canvasElement, name)).backgroundColor).toBe(
        style(plain).backgroundColor,
      );
    }
    await expect(named(canvasElement, "Material's")).toHaveClass("bg-error-container");
    const messages = (console.error as unknown as { mock: { calls: unknown[][] } }).mock.calls
      .map((call) => String(call[0]))
      .filter((message) => message.startsWith("Button:"));
    await expect(messages).toHaveLength(1);
    await expect(messages[0]).toMatch(/variant "filled" has no rule for color "error"/);
  },
};

/** The morph is the shape's: one that names no pressed corners keeps still. */
export const NoMorph: Story = {
  render: () => (
    <ButtonRecipeContext.Provider value={recipe}>
      <Row>
        <Button shape="cut">Morphs</Button>
        <Button shape="still">Keeps still</Button>
      </Row>
    </ButtonRecipeContext.Provider>
  ),
  play: async ({ canvasElement }) => {
    const cut = named(canvasElement, "Morphs");
    await pressing(cut, () =>
      waitFor(() => expect(style(cut).borderTopRightRadius).toBe("6px")),
    );
    await waitFor(() => expect(style(cut).borderTopRightRadius).toBe("12px"));
    const still = named(canvasElement, "Keeps still");
    await pressing(still, async () => {
      await expect(still.getAnimations().filter((a) => a instanceof CSSTransition &&
        a.transitionProperty.startsWith("border"))).toHaveLength(0);
      await expect(style(still).borderTopRightRadius).toBe("12px");
    });
  },
};

const ownSize = extendButtonRecipe({ variants: { size: { small: { base: "h-9 px-3" } } } });

/** A size of the project's own keeps what the size gives a shape and the
 *  pointer: the corner measures and the 48dp target. And the measures are
 *  read where the button is, so a part of a page with its own shape tokens
 *  is followed. */
export const ASizeOfItsOwn: Story = {
  render: () => (
    <ButtonRecipeContext.Provider value={ownSize}>
      <Row>
        <Button shape="square">Lower</Button>
        <div style={{ "--md-sys-shape-corner-medium": "5px" } as React.CSSProperties}>
          <Button shape="square">Scoped</Button>
        </div>
      </Row>
    </ButtonRecipeContext.Provider>
  ),
  play: async ({ canvasElement }) => {
    const lower = named(canvasElement, "Lower");
    await expect(style(lower).height).toBe("36px");
    await expect(style(lower).borderTopLeftRadius).toBe(
      style(lower).getPropertyValue("--md-sys-shape-corner-medium"),
    );
    await expect(style(lower, "::before").content).not.toBe("none");
    await expect(style(named(canvasElement, "Scoped")).borderTopLeftRadius).toBe("5px");
  },
};

const noDip = extendButtonRecipe({ defaultVariants: { press: "none" } });
const deeperDip = extendButtonRecipe({
  variants: { press: { dip: "transition-[scale] duration-short-2 data-pressed:scale-90" } },
});

/** The dip under a press is a value too (`press`): a project turns it off as
 *  its default, or writes its own in the place of the kit's. */
export const ThePressDip: Story = {
  render: () => (
    <Row>
      <Button>Material's</Button>
      <ButtonRecipeContext.Provider value={noDip}>
        <Button>None</Button>
      </ButtonRecipeContext.Provider>
      <ButtonRecipeContext.Provider value={deeperDip}>
        <Button>Deeper</Button>
      </ButtonRecipeContext.Provider>
    </Row>
  ),
  play: async ({ canvasElement }) => {
    const scaleOf = (name: string) => () => style(named(canvasElement, name)).scale;
    const kit = scaleOf("Material's");
    const none = scaleOf("None");
    const deeper = scaleOf("Deeper");
    await pressing(named(canvasElement, "Material's"), () =>
      waitFor(() => expect(kit()).toBe("0.97")),
    );
    const still = named(canvasElement, "None");
    await pressing(still, async () => {
      await expect(none()).toBe("none");
      // Nor does the area that answers the dip grow.
      await expect(style(still, "::before").scale).toBe("none");
    });
    await pressing(named(canvasElement, "Deeper"), () =>
      waitFor(() => expect(deeper()).toBe("0.9")),
    );
  },
};

/** A variant of the project's in `color="error"`: drawn by the rule the
 *  project wrote for the two together. */
export const OwnVariantInError: Story = {
  render: () => (
    <ButtonRecipeContext.Provider value={recipe}>
      <Row>
        <Button variant="quiet">Archive</Button>
        <Button variant="quiet" color="error">
          Delete
        </Button>
        <Button variant="tonal" color="error">
          Material's
        </Button>
      </Row>
    </ButtonRecipeContext.Provider>
  ),
  play: async ({ canvasElement }) => {
    const plain = named(canvasElement, "Archive");
    const error = named(canvasElement, "Delete");
    await expect(style(error).color).not.toBe(style(plain).color);
    await expect(style(error).backgroundColor).toBe(style(plain).backgroundColor);
  },
};

const openIsItsOwn = extendButtonRecipe({
  variants: {
    shape: {
      // React Aria marks the button that opened a menu pressed while it is
      // open, and `aria-expanded` too: a value tells the two apart by it.
      // Said in one class, so that no order between two rules decides.
      round: "rounded-[20px] data-pressed:not-aria-expanded:rounded-[4px]",
    },
  },
});

/** A value tells a press from a menu left open: here the corners square
 *  under a press, and stay round while the menu is open. */
export const OpenIsNotPressed: Story = {
  render: () => (
    <ButtonRecipeContext.Provider value={openIsItsOwn}>
      <Button variant="tonal">Pressed</Button>
      <Menu
        triggerButton={<Button variant="tonal">Options</Button>}
        items={[
          { id: "rename", label: "Rename" },
          { id: "move", label: "Move" },
        ]}
      />
    </ButtonRecipeContext.Provider>
  ),
  play: async ({ canvasElement }) => {
    const trigger = named(canvasElement, "Options");
    const full = "20px";
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await screen.findByRole("menu");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(trigger).toHaveAttribute("data-pressed");
    await waitFor(() => expect(style(trigger).borderTopLeftRadius).toBe(full));
    await expect(trigger).toHaveAttribute("data-pressed");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    // A press alone squares the corners.
    const pressed = named(canvasElement, "Pressed");
    await pressing(pressed, () =>
      waitFor(() => expect(style(pressed).borderTopLeftRadius).toBe("4px")),
    );
  },
};

/** A shape for one button alone, with no recipe and no name. */
export const ForOneButton: Story = {
  render: () => (
    <Button shape={defineButtonShape("rounded-none rounded-tl-[16px] [corner-shape:bevel]")}>
      One of a kind
    </Button>
  ),
  play: async ({ canvasElement }) => {
    const button = named(canvasElement, "One of a kind");
    await expect(button).toHaveAttribute("data-shape", "custom");
    await expect(style(button).borderTopLeftRadius).toBe("16px");
    await expect(style(button).borderTopRightRadius).toBe("0px");
  },
};

const unruled = extendButtonRecipe({
  variants: { variant: { quiet: { base: "bg-surface-container-high text-on-surface" } } },
});

/** A wrong name is refused where the recipe is made, saying the names there
 *  are: a part, an axis, a value a rule or a default names. A button given a
 *  name its recipe lacks, or a colour its variant has no rule for, says so
 *  in the console and is still drawn. */
export const WrongNamesAreRefused: Story = {
  // The console is watched from before the first render: each message is
  // said once.
  beforeEach: () => {
    const said = spyOn(console, "error").mockImplementation(() => undefined);
    return () => said.mockRestore();
  },
  render: () => (
    <ButtonRecipeContext.Provider value={unruled}>
      <Row>
        <Button shape={"cutt" as never}>Misspelt</Button>
        <Button variant="quiet" color="error">
          Unruled
        </Button>
        <Button variant="quiet">Plain</Button>
        <Button variant="fab" color="error" aria-label="Material's own" icon={Download} />
      </Row>
    </ButtonRecipeContext.Provider>
  ),
  play: async ({ canvasElement }) => {
    const wrong = (extension: unknown) => () =>
      extendButtonRecipe(extension as ButtonRecipeExtension, recipe);
    await expect(wrong({ defaultVariants: { shape: "cutt" } })).toThrow(/"cutt" is not one of .*"cut"/);
    await expect(wrong({ slots: { lable: "uppercase" } })).toThrow(/part "lable"/);
    await expect(wrong({ variants: { shapes: { cut: CUT } } })).toThrow(/axis "shapes"/);
    await expect(wrong({ variants: { variant: { quiet: { statelayer: "bg-error" } } } })).toThrow(
      /"statelayer"/,
    );
    await expect(
      wrong({ compoundVariants: [{ varient: "quiet", color: "error", class: "text-error" }] }),
    ).toThrow(/"varient"/);
    await expect(
      wrong({ compoundVariants: [{ variant: "quite", color: "error", class: "text-error" }] }),
    ).toThrow(/"quite"/);
    await expect(wrong({ defaultVariants: { shape: undefined } })).not.toThrow();
    // Each is still drawn, and the two that are wrong were said, alone.
    for (const name of ["Misspelt", "Unruled", "Plain", "Material's own"]) {
      await expect(named(canvasElement, name)).toBeVisible();
    }
    const messages = (console.error as unknown as { mock: { calls: unknown[][] } }).mock.calls
      .map((call) => String(call[0]))
      .filter((message) => message.startsWith("Button:"));
    await expect(messages).toHaveLength(2);
    await expect(messages[0]).toMatch(/shape "cutt" is not in the recipe/);
    await expect(messages[1]).toMatch(/variant "quiet" has no rule for color "error"/);
  },
};

const cutFab = extendButtonRecipe(
  { variants: { shape: { fab: CUT } }, defaultVariants: { shape: "cut" } },
  recipe,
);
// A variant `fab` of the project's own: the sizes of the plain FAB go with
// Material's, and the extended FAB's layout does not.
const ownFab = extendButtonRecipe(
  { variants: { variant: { fab: { base: "bg-tertiary text-on-tertiary", stateLayer: "bg-on-tertiary" } } } },
  cutFab,
);
// The same variant on Material's shapes.
const ownFabAlone = extendButtonRecipe({
  variants: { variant: { fab: { base: "size-14 bg-tertiary p-0 text-on-tertiary" } } },
});
const cutButtonsAlone = extendButtonRecipe({ defaultVariants: { shape: "cut" } }, recipe);

/** A FAB's corners are the shape `fab`: a project's replaces the FAB's and the
 *  extended FAB's, and its default shape reaches neither. A project's variant
 *  `fab` changes no corner. */
export const TheFab: Story = {
  render: () => (
    <Row>
      <ButtonRecipeContext.Provider value={cutButtonsAlone}>
        <Button variant="fab" icon={Download} aria-label="Material's" />
        <Button variant="fab" icon={Download}>
          Material&apos;s extended
        </Button>
      </ButtonRecipeContext.Provider>
      <ButtonRecipeContext.Provider value={cutFab}>
        <Button variant="fab" icon={Download} aria-label="Cut" />
        <Button variant="fab" icon={Download}>
          Cut extended
        </Button>
      </ButtonRecipeContext.Provider>
      <ButtonRecipeContext.Provider value={ownFab}>
        <Button variant="fab" icon={Download}>
          Own extended
        </Button>
      </ButtonRecipeContext.Provider>
      <ButtonRecipeContext.Provider value={ownFabAlone}>
        <Button variant="fab" icon={Download} aria-label="Own" />
      </ButtonRecipeContext.Provider>
    </Row>
  ),
  play: async ({ canvasElement }) => {
    // A variant of the project's own keeps the corner, which is the size's.
    for (const name of ["Material's", "Material's extended", "Own"])
      await expect(style(named(canvasElement, name)).borderRadius, name).toBe("16px");
    for (const name of ["Cut", "Cut extended"]) {
      const fab = named(canvasElement, name);
      await expect(style(fab).borderRadius).toBe("0px 12px");
      await expect(style(fab).height).toBe("56px");
    }
    const [own, kit] = [named(canvasElement, "Own extended"), named(canvasElement, "Cut extended")];
    await expect(style(own).backgroundColor).not.toBe(style(kit).backgroundColor);
    for (const property of ["paddingLeft", "minHeight", "borderRadius"] as const)
      await expect(style(own)[property]).toBe(style(kit)[property]);
    const label = (fab: Element) => style(fab.querySelector('[data-slot="button-label"]')!).fontSize;
    await expect(label(own)).toBe(label(kit));
  },
};

// Once, outside every component: the shapes this project waits with.
const waiting = { loadingIndicator: extendLoadingIndicatorRecipe({ shapes: ["pill", "oval"] }) };
const waitingHere = extendLoadingIndicatorRecipe({ shapes: ["pentagon"] });

const sizes = { xsmall: 20, small: 20, medium: 24, large: 32, xlarge: 40 } as const;
type Size = keyof typeof sizes;

/** Starts loading on its first press, and counts the presses it took. */
function SaveButton() {
  const [presses, setPresses] = React.useState(0);
  return (
    <>
      <Button icon={Download} isLoading={presses > 0} onPress={() => setPresses(presses + 1)}>
        Save
      </Button>
      <span data-testid="presses">{presses}</span>
    </>
  );
}

const SHAPE = '[data-slot="loading-indicator-active-indicator"]';
/** What draws the wait in `button`, and what its shape does. */
function spinnerOf(button: HTMLElement) {
  const svg = button.querySelector('[data-slot="button-spinner"] svg')!;
  return { svg, path: svg.querySelector<SVGPathElement>(SHAPE) };
}
const motions = (path: Element) =>
  (path.getAnimations() as CSSAnimation[]).map((animation) => animation.animationName);

/** The shapes a project chose for its loading indicator are drawn by its
 *  loading buttons too, at the icon's size and in the button's own colour. A
 *  project that chose none keeps the round arc. */
export const LoadingInTheProjectsShapes: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-6">
      <RecipesProvider recipes={waiting}>
        <Row>
          <LoadingIndicator aria-label="Reference" />
          <SaveButton />
          <Button variant="fab" isLoading aria-label="Fab" />
          <LoadingIndicatorRecipeContext.Provider value={waitingHere}>
            <Button variant="tonal" isLoading>
              Nearest
            </Button>
          </LoadingIndicatorRecipeContext.Provider>
        </Row>
        <Row>
          {(["xsmall", "small", "medium"] as const).map((size) => (
            <Button key={size} size={size} isLoading>
              {size}
            </Button>
          ))}
        </Row>
        <Row>
          {(["large", "xlarge"] as const).map((size) => (
            <Button key={size} size={size} isLoading>
              {size}
            </Button>
          ))}
        </Row>
      </RecipesProvider>
      <Button variant="outlined" isLoading>
        No choice
      </Button>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const reference = canvas
      .getByRole("progressbar", { name: "Reference" })
      .querySelector<SVGPathElement>(SHAPE)!;
    const morph = "md3-loading-indicator-morph-pill-oval";
    await expect(motions(reference)).toContain(morph);

    // The project's shapes, at the icon's size: no 24dp floor in a button.
    const expected = [...(Object.keys(sizes) as Size[]).map((size) => [size, sizes[size]] as const), ["Fab", 24] as const];
    for (const [name, size] of expected) {
      const { svg, path } = spinnerOf(named(canvasElement, name));
      await expect(path).not.toBeNull();
      await expect(path!.getAttribute("d")).toBe(reference.getAttribute("d"));
      await expect(motions(path!)).toEqual(motions(reference));
      await expect([style(svg).width, style(svg).height]).toEqual([`${size}px`, `${size}px`]);
    }

    // The press that starts the action is the last one taken; the button
    // keeps its name and stays one control.
    const save = named(canvasElement, "Save");
    await userEvent.click(save);
    await expect(save).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(save);
    await expect(save).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getByTestId("presses")).toHaveTextContent(/^1$/);
    await expect(named(canvasElement, "Save")).toBe(save);
    await expect(within(save).queryByRole("progressbar")).toBeNull();
    const saving = spinnerOf(save).path!;
    await expect(saving.getAttribute("d")).toBe(reference.getAttribute("d"));
    await expect(style(saving).fill).toBe(style(save).color);

    // The nearest choice wins, as it does for an indicator.
    const nearest = spinnerOf(named(canvasElement, "Nearest")).path!;
    await expect(nearest.getAttribute("d")).not.toBe(reference.getAttribute("d"));
    await expect(motions(nearest)).toEqual(["md3-loading-indicator-turn"]);

    // No choice: the round arc, turning.
    const arc = spinnerOf(named(canvasElement, "No choice"));
    await expect(arc.path).toBeNull();
    await expect(arc.svg).toHaveClass("animate-spin");
  },
};
