import type { Meta, StoryObj } from "@storybook/react-vite";
import { Pencil, Plus } from "lucide-react";
import { expect, within } from "storybook/test";

import Button from "@french-tech-homies/design-system/components/Button";
import { FabMenu } from "@french-tech-homies/design-system/components/FabMenu";

/**
 * Floating action buttons are the `fab` variant of `Button`: icon-only at
 * three sizes, or extended when it has children.
 */
const meta = {
  title: "MD3/Actions/FAB",
  component: Button,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  args: { variant: "fab", icon: Plus, "aria-label": "Add" },
  argTypes: {
    size: { control: "select", options: ["small", "medium", "large"] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Small: Story = { args: { size: "small" } };

export const Medium: Story = { args: { size: "medium" } };

export const Large: Story = { args: { size: "large" } };

export const Extended: Story = {
  args: { children: "Compose", icon: Pencil, size: "medium" },
};

export const Loading: Story = { args: { isLoading: true } };

const SIZES = {
  small: { corner: "12px", icon: "24px" },
  medium: { corner: "16px", icon: "24px" },
  large: { corner: "28px", icon: "36px" },
} as const;

/** A FAB and the closed button of a FAB menu, side by side at each size: at
 *  rest they are one drawing, with Material's corners and icon. */
export const BesideTheFabMenu: Story = {
  render: () => (
    <div className="flex items-center gap-8">
      {(["small", "medium", "large"] as const).map((size) => (
        <div key={size} className="flex items-center gap-2">
          <Button variant="fab" size={size} icon={Plus} aria-label={`Add, ${size}`} />
          <FabMenu
            fabSize={size}
            icon={Plus}
            aria-label={`Create, ${size}`}
            items={[
              { id: "note", label: "Note", icon: Pencil },
              { id: "list", label: "List", icon: Plus },
            ]}
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    for (const [size, { corner, icon }] of Object.entries(SIZES))
      await step(size, async () => {
        const buttons = ["Add", "Create"].map((name) =>
          canvas.getByRole("button", { name: `${name}, ${size}` }),
        );
        const [fab, closed] = buttons.map((el) => getComputedStyle(el)) as [
          CSSStyleDeclaration,
          CSSStyleDeclaration,
        ];
        await expect(fab.borderTopLeftRadius).toBe(corner);
        for (const property of ["width", "height", "borderRadius", "backgroundColor"] as const)
          await expect(closed[property], property).toBe(fab[property]);
        for (const button of buttons)
          await expect(getComputedStyle(button.querySelector("svg")!).width, "icon").toBe(icon);
      });
  },
};
