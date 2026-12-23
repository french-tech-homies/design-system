import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, spyOn, userEvent, waitFor, within } from "storybook/test";
import Button, { extendButtonRecipe } from "@french-tech-homies/design-system/components/Button";
import { ButtonGroup } from "@french-tech-homies/design-system/components/ButtonGroup";
import IconButton, {
  extendIconButtonRecipe,
  type IconButtonRecipeExtension,
} from "@french-tech-homies/design-system/components/IconButton";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { Bell, Pencil, Star } from "lucide-react";

/**
 * A project's identity on the kit's IconButton: a shape and a variant the
 * project named, its own defaults and its own press, with no component copied
 * and no kit file edited. What a wrong part, axis or rule does is Button's
 * story (`ButtonShape.stories.tsx`): the code is one.
 */
const meta = {
  title: "MD3/Actions/Icon button/Project identity",
  component: IconButton,
  parameters: { layout: "centered" },
  args: { icon: Star, "aria-label": "Star" },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

// The project says its names to TypeScript, once.
declare module "@french-tech-homies/design-system/components/IconButton" {
  interface IconButtonShapes {
    cut: true;
  }
  interface IconButtonVariants {
    quiet: true;
  }
}

const CUT = "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel]";

const identity = {
  variants: {
    shape: { cut: `${CUT} data-pressed:rounded-tr-[6px] data-pressed:rounded-bl-[6px]` },
    variant: {
      quiet: {
        base: "bg-surface-container-high",
        icon: "text-on-surface",
        stateLayer: "bg-on-surface",
      },
    },
  },
  // What the project's variant is selected, and with `isContained={false}`:
  // its own to say.
  compoundVariants: [
    {
      variant: "quiet",
      selection: "selected",
      class: { base: "bg-tertiary", icon: "text-on-tertiary", stateLayer: "bg-on-tertiary" },
    },
    { variant: "quiet", container: "none", class: { base: "bg-transparent" } },
  ],
} satisfies IconButtonRecipeExtension;

// Once, outside every component.
const recipe = extendIconButtonRecipe(identity);
const recipes = { iconButton: recipe };

const Row = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-4">{children}</div>
);

const material = ["filled", "tonal", "outlined", "standard"] as const;

const style = (el: Element, pseudo?: string) => getComputedStyle(el, pseudo);
const named = (canvasElement: HTMLElement, name: string) =>
  within(canvasElement).getByRole("button", { name });
const layerOf = (button: HTMLElement) => button.querySelector('[data-slot="state-layer"]')!;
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

/** A shape and a variant of the project's, beside Material's, by name. */
export const NamedInTheRecipe: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="flex flex-col gap-6">
        <Row>
          {material.map((variant) => (
            <IconButton key={variant} variant={variant} icon={Star} aria-label={`Round ${variant}`} />
          ))}
        </Row>
        <Row>
          {material.map((variant) => (
            <IconButton
              key={variant}
              variant={variant}
              shape="cut"
              icon={Star}
              aria-label={`Cut ${variant}`}
            />
          ))}
          <IconButton variant="quiet" shape="cut" icon={Pencil} aria-label="Quiet" />
          <IconButton
            variant="quiet"
            shape="cut"
            isToggle
            defaultSelected
            icon={Pencil}
            aria-label="Quiet selected"
          />
          <IconButton
            variant="quiet"
            shape="cut"
            isContained={false}
            icon={Pencil}
            aria-label="Quiet alone"
          />
        </Row>
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    await expect(named(canvasElement, "Round filled")).toHaveAttribute("data-shape", "round");
    const cut = named(canvasElement, "Cut filled");
    await expect(cut).toHaveAttribute("data-shape", "cut");
    await expect(style(cut).borderTopRightRadius).toBe("12px");
    await expect(style(cut).borderTopLeftRadius).toBe("0px");
    // The state layer keeps inside the cut.
    await expect(style(layerOf(cut)).borderTopRightRadius).toBe("12px");
    await expect(style(layerOf(cut)).getPropertyValue("corner-shape")).toBe(
      style(cut).getPropertyValue("corner-shape"),
    );
    // The project's variant draws every part, and what its rules say.
    const quiet = named(canvasElement, "Quiet");
    const selected = named(canvasElement, "Quiet selected");
    await expect(quiet).toHaveAttribute("data-variant", "quiet");
    await expect(layerOf(quiet)).toHaveClass("bg-on-surface");
    await expect(layerOf(selected)).toHaveClass("bg-on-tertiary");
    await expect(style(selected).backgroundColor).not.toBe(style(quiet).backgroundColor);
    await expect(style(named(canvasElement, "Quiet alone")).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    // Its pressed corners are the shape's own.
    await pressing(cut, () => waitFor(() => expect(style(cut).borderTopRightRadius).toBe("6px")));
  },
};

const ownFilled = {
  iconButton: extendIconButtonRecipe({
    variants: {
      variant: {
        filled: { base: "bg-tertiary", icon: "text-on-tertiary", stateLayer: "bg-on-tertiary" },
      },
    },
  }),
};

/** A value under a name Material has takes its place whole, Material's rules
 *  for that name included: this `filled` has none of Material's colours left,
 *  as a toggle in either state or with `isContained={false}`. */
export const AMaterialNameRedefined: Story = {
  render: () => (
    <RecipesProvider recipes={ownFilled}>
      <Row>
        <IconButton icon={Star} aria-label="Plain" />
        <IconButton isToggle icon={Star} aria-label="Unselected" />
        <IconButton isToggle defaultSelected icon={Star} aria-label="Selected" />
        <IconButton isContained={false} icon={Star} aria-label="Not contained" />
        <IconButton variant="tonal" isContained={false} icon={Star} aria-label="Material's" />
      </Row>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const plain = named(canvasElement, "Plain");
    const own = style(plain).backgroundColor;
    await expect(plain).toHaveClass("bg-tertiary");
    for (const name of ["Unselected", "Selected", "Not contained"]) {
      const button = named(canvasElement, name);
      await expect(style(button).backgroundColor).toBe(own);
      await expect(layerOf(button)).toHaveClass("bg-on-tertiary");
    }
    // Material's other variants keep their rules.
    await expect(style(named(canvasElement, "Material's")).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  },
};

const ownDefaults = {
  iconButton: extendIconButtonRecipe(
    { defaultVariants: { shape: "cut", variant: "quiet", size: "medium", press: "none" } },
    recipe,
  ),
};

/** The project's defaults, on every axis: no button names them, and one that
 *  names Material's keeps Material's. */
export const AsTheDefault: Story = {
  render: () => (
    <RecipesProvider recipes={ownDefaults}>
      <Row>
        <IconButton icon={Pencil} aria-label="Edit" />
        <IconButton isToggle icon={Star} aria-label="Pin" />
        <IconButton shape="round" variant="filled" size="small" icon={Star} aria-label="Material's" />
      </Row>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    for (const name of ["Edit", "Pin"]) {
      const button = named(canvasElement, name);
      await expect(button).toHaveAttribute("data-shape", "cut");
      await expect(button).toHaveAttribute("data-variant", "quiet");
      await expect(button).toHaveAttribute("data-size", "medium");
      await expect(style(button).height).toBe("56px");
      await expect(style(button).borderTopRightRadius).toBe("12px");
      await pressing(button, async () => {
        await expect(style(button).scale).toBe("none");
      });
    }
    const theirs = named(canvasElement, "Material's");
    await expect(theirs).toHaveAttribute("data-shape", "round");
    await expect(theirs).toHaveAttribute("data-variant", "filled");
    await expect(style(theirs).height).toBe("40px");
  },
};

const still = { iconButton: extendIconButtonRecipe({ defaultVariants: { press: "none" } }) };

/** The dip under a press is a value (`press`): a project leaves it out. */
export const NoDip: Story = {
  render: () => (
    <Row>
      <IconButton icon={Star} aria-label="Material's" />
      <RecipesProvider recipes={still}>
        <IconButton icon={Star} aria-label="Still" />
      </RecipesProvider>
    </Row>
  ),
  play: async ({ canvasElement }) => {
    const kit = named(canvasElement, "Material's");
    await pressing(kit, () => waitFor(() => expect(style(kit).scale).toBe("0.97")));
    const none = named(canvasElement, "Still");
    await pressing(none, async () => {
      await expect(style(none).scale).toBe("none");
      // Nor does the area that answers the dip grow.
      await expect(style(none, "::before").scale).toBe("none");
    });
  },
};

const ownSize = {
  iconButton: extendIconButtonRecipe({ variants: { size: { small: { base: "w-9 h-9" } } } }),
};

/** A size of the project's own keeps the 48dp target: it is the size's rule. */
export const ASizeOfItsOwn: Story = {
  render: () => (
    <RecipesProvider recipes={ownSize}>
      <IconButton icon={Star} aria-label="Smaller" />
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const smaller = named(canvasElement, "Smaller");
    await expect(style(smaller).height).toBe("36px");
    await expect(style(smaller, "::before").content).not.toBe("none");
    await expect(style(smaller, "::before").height).toBe("48px");
    await expect(style(smaller, "::before").width).toBe("48px");
  },
};

const cutByDefault = { iconButton: extendIconButtonRecipe({ defaultVariants: { shape: "cut" } }, recipe) };

const Connected = ({ label }: { label: string }) => (
  <ButtonGroup variant="connected" selectionMode="multiple" aria-label={label}>
    <IconButton isToggle id="star" icon={Star} aria-label={`${label} star`} />
    <IconButton isToggle id="bell" icon={Bell} aria-label={`${label} bell`} />
  </ButtonGroup>
);

/** In a group the group's look holds, whatever the project's default: a
 *  connected group's corners, and a standard group's widening with no dip. */
export const InAGroup: Story = {
  render: () => (
    <div className="flex w-64 flex-col gap-6">
      <Connected label="Material" />
      <RecipesProvider recipes={cutByDefault}>
        <Connected label="Project" />
        <ButtonGroup aria-label="Standard">
          <IconButton icon={Star} aria-label="Widens" />
          <IconButton icon={Bell} aria-label="Beside" />
        </ButtonGroup>
      </RecipesProvider>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const corners = (name: string) => style(named(canvasElement, name)).borderRadius;
    for (const place of ["star", "bell"]) {
      await expect(corners(`Project ${place}`)).toBe(corners(`Material ${place}`));
    }
    const widens = named(canvasElement, "Widens");
    await expect(style(widens).borderTopRightRadius).toBe("12px");
    await pressing(widens, async () => {
      await waitFor(() => expect(style(widens).width).toBe("46px"));
      await expect(style(widens).scale).toBe("none");
    });
  },
};

/** A wrong name is refused where the recipe is made; a button given a name its
 *  recipe lacks says so in the console, once, and is still drawn. */
export const WrongNamesAreRefused: Story = {
  // The console is watched from before the first render: a message is said once.
  beforeEach: () => {
    const said = spyOn(console, "error").mockImplementation(() => undefined);
    return () => said.mockRestore();
  },
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Row>
        <IconButton shape={"cutt" as never} icon={Star} aria-label="Misspelt" />
        <IconButton shape={"cutt" as never} icon={Star} aria-label="Misspelt again" />
      </Row>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    await expect(() =>
      extendIconButtonRecipe({ defaultVariants: { shape: "cutt" as never } }, recipe),
    ).toThrow(/^IconButton recipe: .*"cutt" is not one of .*"cut"/);
    await expect(named(canvasElement, "Misspelt")).toBeVisible();
    const messages = (console.error as unknown as { mock: { calls: unknown[][] } }).mock.calls
      .map((call) => String(call[0]))
      .filter((message) => message.startsWith("IconButton:"));
    await expect(messages).toHaveLength(1);
    await expect(messages[0]).toMatch(/shape "cutt" is not in the recipe/);
  },
};

const cutBoth = {
  button: extendButtonRecipe({ variants: { shape: { round: CUT } } }),
  iconButton: cutByDefault.iconButton,
};

/** The keyboard's ring on the project's shape. It is drawn here whether a
 *  button holds the focus or not, for the pictures. */
export const KeyboardRing: Story = {
  tags: ["no-focus-check"],
  parameters: {
    focus: {
      reason:
        "The ring is always drawn here, to show it on the project's shape; every other story of this file is asked that it follows the focus.",
    },
  },
  render: () => (
    <RecipesProvider recipes={cutBoth}>
      <Row>
        <Button className="outline-solid">Save</Button>
        <IconButton icon={Star} aria-label="Star" className="outline-solid" />
        <IconButton variant="outlined" icon={Bell} aria-label="Bell" className="outline-solid" />
      </Row>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    for (const name of ["Save", "Star", "Bell"]) {
      const button = named(canvasElement, name);
      await expect(style(button).outlineStyle).toBe("solid");
      await expect(style(button).borderTopRightRadius).toBe("12px");
    }
  },
};
