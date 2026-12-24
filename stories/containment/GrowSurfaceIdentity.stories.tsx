import type { Meta, StoryObj } from "@storybook/react-vite";
import { Plus } from "lucide-react";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";

import Button, { extendButtonRecipe } from "@french-tech-homies/design-system/components/Button";
import {
  extendGrowSurfaceRecipe,
  GrowSurface,
  GrowTrigger,
} from "@french-tech-homies/design-system/components/GrowSurface";
import { TextField } from "@french-tech-homies/design-system/components/TextField";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";

import { colorOf, partOf, style } from "../identity";
import { arrived, departed, hold, token } from "../interactions/motion-reading";

/**
 * A project's identity on a surface that grows in place: a FAB with a cut
 * corner grows into an outlined surface with a cut corner. Its recipe is given
 * once; the cut stays a cut, and the outline one pixel wide, all the way.
 */
const meta = {
  title: "MD3/Containment/GrowSurface/Project identity",
  component: GrowSurface,
  parameters: { layout: "fullscreen" },
  args: { title: "Add a catalog" },
} satisfies Meta<typeof GrowSurface>;

export default meta;
type Story = StoryObj<typeof meta>;

const CUT = "rounded-none rounded-tr-[16px] [corner-shape:bevel]";
// Once, outside every component.
const recipes = {
  button: extendButtonRecipe({
    variants: { shape: { fab: CUT } },
    compoundVariants: [{ shape: "fab", isExtended: true, class: CUT }],
  }),
  growSurface: extendGrowSurfaceRecipe({
    slots: {
      base: "[--md3-field-notch:var(--md-sys-color-surface-container-low)]",
      surface: `${CUT} border border-outline bg-surface-container-low shadow-none`,
      title: "uppercase",
    },
    compoundVariants: [{ head: "trigger", class: { head: "border-b border-outline-variant" } }],
  }),
};

const Form = ({ name }: { name: string }) => (
  <GrowTrigger>
    <Button variant="fab" icon={Plus}>
      {name}
    </Button>
    <GrowSurface title={name} className="w-90">
      <div className="flex flex-col gap-4 pt-4">
        <TextField label="Source" />
        <Button slot="close" className="self-end">
          Add
        </Button>
      </div>
    </GrowSurface>
  </GrowTrigger>
);

/** The project's look on the surface that grows, from its first frame to its
 *  last; with no recipe, Material's. */
export const ACutFabToACutForm: Story = {
  render: () => (
    <div className="flex min-h-100 items-start gap-60 p-6">
      <RecipesProvider recipes={recipes}>
        <Form name="Add a catalog" />
      </RecipesProvider>
      <Form name="Material's" />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const buttonOf = (name: string) => within(canvasElement).getByRole("button", { name });
    const layerOf = (el: Element) => partOf(el, "grow-surface-surface");
    const panelOf = async (name: string) =>
      (await screen.findByRole("dialog", { name })).closest<HTMLElement>(
        '[data-slot="grow-surface"]',
      )!;

    await step("Material's, with no recipe", async () => {
      await userEvent.click(buttonOf("Material's"));
      const layer = layerOf(await arrived(panelOf("Material's")));
      await expect(style(layer).borderTopWidth).toBe("0px");
      await expect(style(layer).getPropertyValue("corner-top-right-shape")).toMatch(
        /round|superellipse\(1\)/,
      );
      await expect(style(layer).backgroundColor).toBe(colorOf(layer, "surface-container-high"));
      await expect(style(layer).boxShadow).not.toBe("none");
      await userEvent.keyboard("{Escape}");
      await departed();
    });

    const isCut = async (layer: Element, when: string) => {
      await expect(style(layer).getPropertyValue("corner-top-right-shape"), when).toMatch(
        /bevel|superellipse\(0\)/,
      );
      await expect(style(layer).borderTopRightRadius, when).toBe("16px");
      await expect(style(layer).borderTopLeftRadius, when).toBe("0px");
    };

    await step("the project's, half way in and out", async () => {
      let held = hold();
      try {
        for (const way of ["in", "out"] as const) {
          if (way === "in") await userEvent.click(buttonOf("Add a catalog"));
          else await userEvent.keyboard("{Escape}");
          const panel = await panelOf("Add a catalog");
          const layer = layerOf(panel);
          await waitFor(() => expect(layer.getAnimations()).not.toHaveLength(0));
          if (way === "out") await expect(panel).toHaveAttribute("data-exiting");
          const time = token(way === "in" ? "medium-2" : "short-4");
          for (const share of [0, 0.5]) {
            held.at(time * share);
            await isCut(layer, `${way}, at ${share}`);
          }
          await expect(style(layer).borderTopWidth, way).toBe("1px");
          held.release();
          if (way === "in") {
            await arrived(Promise.resolve(panel));
            held = hold();
          }
        }
      } finally {
        held.release();
      }
      await departed();
    });

    // Open again, at rest, for the picture.
    await userEvent.click(buttonOf("Add a catalog"));
    const panel = await arrived(panelOf("Add a catalog"));
    const layer = layerOf(panel);
    await isCut(layer, "at rest");
    await expect(style(layer).backgroundColor).toBe(colorOf(layer, "surface-container-low"));
    await expect(style(layer).borderTopColor).toBe(colorOf(layer, "outline"));
    // Tailwind's `shadow-none` is a list of shadows nobody sees.
    await expect(style(layer).boxShadow).toMatch(/^(rgba\(0, 0, 0, 0\)( 0px){4}(, )?)+$/);
    await expect(style(partOf(panel, "grow-surface-title")).textTransform).toBe("uppercase");
    await expect(style(partOf(panel, "grow-surface-head")).borderBottomWidth).toBe("1px");
  },
};
