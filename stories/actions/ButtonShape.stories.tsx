import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import Button, {
  ButtonShapeContext,
  defineButtonShape,
} from "@french-tech-homies/design-system/components/Button";
import { Download } from "lucide-react";

/**
 * A project's own shape on the kit's Button: the behaviour (React Aria's
 * press, focus and keyboard), Material's colours, sizes and state layer, and
 * corners the project drew. No component is copied.
 */
const meta = {
  title: "MD3/Actions/Button/Project shape",
  component: Button,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Two corners cut, and cut a little less under a press. */
const cut = defineButtonShape(
  "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel] " +
    "data-pressed:rounded-tr-[6px] data-pressed:rounded-bl-[6px]",
);

/** The same corners, with no press class: the press changes nothing. */
const still = defineButtonShape(
  "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel]",
);

const Row = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-4">{children}</div>
);

const variants = ["filled", "tonal", "elevated", "outlined", "text"] as const;

/** One prop on one button. */
export const OnOneButton: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <Row>
        {variants.map((variant) => (
          <Button key={variant} variant={variant}>
            Material
          </Button>
        ))}
      </Row>
      <Row>
        {variants.map((variant) => (
          <Button key={variant} variant={variant} shape={cut} icon={Download}>
            Project
          </Button>
        ))}
      </Row>
    </div>
  ),
};

/** Set once above the page: every button under it takes the shape, and one
 *  that names Material's keeps Material's. */
export const ForEveryButton: Story = {
  render: () => (
    <ButtonShapeContext.Provider value={cut}>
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
    </ButtonShapeContext.Provider>
  ),
};

/** No morph: the shape names no pressed corners. */
export const NoMorph: Story = {
  render: () => (
    <Row>
      <Button shape={cut}>Morphs under a press</Button>
      <Button shape={still}>Keeps its shape</Button>
    </Row>
  ),
};
