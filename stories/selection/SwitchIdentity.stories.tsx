import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import Switch, { extendSwitchRecipe } from "@french-tech-homies/design-system/components/Switch";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, CUT, expectCut, partOf, pressing, style, tabTo } from "../identity";

/**
 * A project's identity on the kit's switch: a square track and handle in its own
 * colours, a handle that does not grow under a press, and a label that comes
 * first by default.
 */
const meta = {
  title: "MD3/Selection/Switch/Project identity",
  component: Switch,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  switch: extendSwitchRecipe({
    slots: { track: "rounded-none", target: CUT, handle: "rounded-none" },
    variants: {
      selection: {
        // It names no size under a press: the handle does not grow.
        selected: {
          base: "text-tertiary",
          track: "border-tertiary bg-tertiary",
          target: "left-4",
          handle: "size-5 bg-on-tertiary",
          stateLayer: "bg-tertiary",
          icon: "text-tertiary",
        },
      },
    },
    defaultVariants: { labelPosition: "start" },
  }),
};

export const OwnTrackAndHandle: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="flex w-72 flex-col gap-2">
        <Switch defaultSelected>Wi-Fi</Switch>
        <Switch supportingText="A sound for each message">Sounds</Switch>
        <Switch labelPosition="end">Bluetooth</Switch>
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const control = (name: string) => {
      const input = within(canvasElement).getByRole("switch", { name });
      return { input, root: input.closest<HTMLElement>('[data-slot="switch"]')! };
    };
    const { input, root } = control("Wi-Fi");
    const track = partOf(root, "switch-track");
    const handle = partOf(root, "switch-handle");
    const layer = partOf(root, "state-layer");
    await expect(style(track).backgroundColor).toBe(colorOf(track, "tertiary"));
    await expect(style(track).borderRadius).toBe("0px");
    // The label too, and of the one that is on alone.
    await expect(style(root).color).toBe(colorOf(track, "tertiary"));
    await expect(style(control("Bluetooth").root).color).toBe(colorOf(track, "on-surface"));
    // The label comes first, by default, with a line under it or not.
    const labelIsFirst = ({ root }: { root: HTMLElement }) =>
      partOf(root, "switch-text")?.getBoundingClientRect().left <
      partOf(root, "switch-track").getBoundingClientRect().left;
    await expect(labelIsFirst(control("Wi-Fi"))).toBe(true);
    await expect(labelIsFirst(control("Sounds"))).toBe(true);
    await expect(control("Bluetooth").root).toHaveAttribute("data-label-position", "end");
    await expect(partOf(control("Bluetooth").root, "switch-text")).toBeNull();
    // The keyboard's focus is the layer, in the project's shape.
    await expect(style(layer).opacity).toBe("0");
    await tabTo(input);
    await waitFor(() => expect(Number(style(layer).opacity)).toBeGreaterThan(0));
    await expectCut(layer);
    await pressing(
      input,
      async () => {
        // As long as the kit's handle takes to grow, and more.
        await new Promise((done) => setTimeout(done, 400));
        await expect(style(handle).width).toBe("20px");
      },
      { key: " ", marked: root },
    );
    // The press turned it off: once more, for the picture.
    await userEvent.keyboard(" ");
    await expect(input).toBeChecked();
    input.blur();
  },
};
