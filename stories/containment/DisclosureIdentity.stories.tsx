import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { Disclosure, DisclosureHeader, DisclosurePanel, extendDisclosureRecipe } from "@french-tech-homies/design-system/components/Disclosure";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, CUT, expectCut, expectNoHover, expectRing, partOf, style } from "../identity";

/**
 * A project's identity on the kit's disclosure: a variant of its own, which is
 * the default for every part, and no answer to the pointer. The kit's outlined
 * one, whose box clips, draws its ring inside.
 */
const meta = {
  title: "MD3/Containment/Disclosure/Project identity",
  component: Disclosure,
  parameters: { layout: "centered" },
  args: { children: "" },
} satisfies Meta<typeof Disclosure>;

export default meta;
type Story = StoryObj;

// The project says its name to TypeScript, once.
declare module "@french-tech-homies/design-system/components/Disclosure" {
  interface DisclosureVariants {
    tinted: true;
  }
}

// Once, outside every component.
const recipes = {
  disclosure: extendDisclosureRecipe({
    slots: { stateLayer: "group-hover/disclosure-trigger:opacity-0" },
    variants: {
      variant: {
        tinted: {
          base: `${CUT} bg-surface-container-high overflow-hidden`,
          trigger: "-outline-offset-3",
          label: "text-tertiary",
          panelContent: "text-on-surface",
        },
      },
    },
    defaultVariants: { variant: "tinted" },
  }),
};

export const OwnVariantByDefault: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="flex w-80 flex-col gap-4">
        <Disclosure defaultExpanded>
          <DisclosureHeader>Its own</DisclosureHeader>
          <DisclosurePanel>Drawn with no variant said.</DisclosurePanel>
        </Disclosure>
        <Disclosure variant="outlined">
          <DisclosureHeader>The kit&apos;s outlined</DisclosureHeader>
          <DisclosurePanel>Hidden.</DisclosurePanel>
        </Disclosure>
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const trigger = (name: string) => within(canvasElement).getByRole("button", { name });
    const own = trigger("Its own");
    const box = own.closest<HTMLElement>('[data-slot="disclosure"]')!;
    await expect(box).toHaveAttribute("data-variant", "tinted");
    await expectCut(box);
    const label = partOf(own, "disclosure-label");
    await expect(style(label).color).toBe(colorOf(label, "tertiary"));
    const panel = partOf(box, "disclosure-panel-content");
    await expect(style(panel).color).toBe(colorOf(panel, "on-surface"));
    await expectNoHover(own, partOf(own, "state-layer"));
    await expectRing(trigger("The kit's outlined"), { inside: true });
  },
};
