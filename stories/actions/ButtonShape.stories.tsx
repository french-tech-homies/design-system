import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import Button, {
  ButtonRecipeContext,
  defineButtonShape,
  extendButtonRecipe,
} from "@french-tech-homies/design-system/components/Button";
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
const values = {
  shape: {
    // Two corners cut, and cut a little less under a press.
    cut: `${CUT} data-pressed:rounded-tr-[6px] data-pressed:rounded-bl-[6px]`,
    // The same corners with no pressed ones: the press does not move them.
    still: CUT,
  },
  variant: {
    quiet: { base: "bg-surface-container-high text-on-surface", stateLayer: "bg-on-surface" },
  },
};
const recipe = extendButtonRecipe({ variants: values });
const cutByDefault = extendButtonRecipe({ variants: values, defaultVariants: { shape: "cut" } });

const Row = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-4">{children}</div>
);

const material = ["filled", "tonal", "elevated", "outlined", "text"] as const;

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
};

/** The project's shape as the default: no button names it, and one that
 *  names Material's keeps Material's. */
export const AsTheDefault: Story = {
  render: () => (
    <ButtonRecipeContext.Provider value={cutByDefault}>
      <Row>
        <Button>Save</Button>
        <Button variant="outlined" size="medium">
          Cancel
        </Button>
        <Button isToggle variant="tonal">
          Pin
        </Button>
        <Button shape="round" variant="text">
          Material's round
        </Button>
      </Row>
    </ButtonRecipeContext.Provider>
  ),
};

/** The morph is the shape's: one that names no pressed corners keeps still. */
export const NoMorph: Story = {
  render: () => (
    <ButtonRecipeContext.Provider value={recipe}>
      <Row>
        <Button shape="cut">Morphs under a press</Button>
        <Button shape="still">Keeps its shape</Button>
      </Row>
    </ButtonRecipeContext.Provider>
  ),
};

/** A shape for one button alone, with no recipe and no name. */
export const ForOneButton: Story = {
  render: () => (
    <Button shape={defineButtonShape("rounded-none rounded-tl-[16px] [corner-shape:bevel]")}>
      One of a kind
    </Button>
  ),
};
