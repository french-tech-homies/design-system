import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";
import Chip, {
  ChipGroup,
  ChipSet,
  extendChipGroupRecipe,
  extendChipRecipe,
} from "@french-tech-homies/design-system/components/Chip";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { Star } from "lucide-react";
import { colorOf, CUT, expectCut, partOf, pressing, style, tabTo } from "../identity";

/**
 * A project's identity on the kit's chips: its corners, a filter chip of its
 * own colours, no dip under a press, and a tighter set.
 */
const meta = {
  title: "MD3/Selection/Chip/Project identity",
  component: Chip,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  chip: extendChipRecipe({
    slots: { base: CUT },
    variants: {
      variant: {
        filter: {
          base: "bg-surface-container-high text-on-surface",
          stateLayer: "bg-on-surface",
        },
      },
    },
    defaultVariants: { press: "none" },
  }),
  chipGroup: extendChipGroupRecipe({ slots: { label: "uppercase", row: "gap-1" } }),
};

/** The project's corners on every chip, its own `filter`, and its row, in a
 *  group and in a set. */
export const ShapesAndColours: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="flex flex-col gap-6">
        <ChipGroup label="Days" selectionMode="multiple" defaultSelectedKeys={["mon"]}>
          <Chip id="mon" variant="filter">
            Mon
          </Chip>
          <Chip id="tue" variant="filter" icon={Star}>
            Tue
          </Chip>
        </ChipGroup>
        <ChipSet role="group" aria-label="Guests">
          <Chip key="open" icon={Star}>
            Open
          </Chip>
          <Chip key="ada" variant="input" onPress={() => undefined} onRemove={() => undefined}>
            Ada
          </Chip>
        </ChipSet>
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const selected = canvas.getByRole("button", { name: "Mon" });
    const plain = canvas.getByRole("button", { name: "Tue" });
    await expectCut(plain);
    await expectCut(partOf(plain, "state-layer"));
    // None of Material's selected look is left on the project's `filter`,
    // and the room its check takes is kept.
    await expect(selected).toHaveAttribute("aria-pressed", "true");
    await expect(style(selected).backgroundColor).toBe(colorOf(selected, "surface-container-high"));
    await expect(style(selected).borderTopWidth).toBe("1px");
    await expect(style(selected).paddingLeft).toBe("0px");
    // The two buttons of a removable chip follow its corners.
    await expectCut(canvas.getByRole("button", { name: "Ada" }));
    await expectCut(canvas.getByRole("button", { name: "Remove Ada" }));
    for (const slot of ["chip-group-row", "chip-set"]) {
      await expect(style(partOf(canvasElement, slot)).columnGap).toBe("4px");
    }
    await expect(style(canvas.getByText("Days")).textTransform).toBe("uppercase");
  },
};

/** No dip under a press, for a chip and for a button inside one, and the
 *  keyboard's ring on the project's corners. */
export const NoDipAndTheRing: Story = {
  render: () => (
    <div className="flex gap-4">
      <Chip>Material&apos;s</Chip>
      <RecipesProvider recipes={recipes}>
        <Chip>Still</Chip>
        <Chip variant="input" onPress={() => undefined} onRemove={() => undefined}>
          Ada
        </Chip>
      </RecipesProvider>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const named = (name: string) => within(canvasElement).getByRole("button", { name });
    const kit = named("Material's");
    await pressing(kit, () => waitFor(() => expect(style(kit).scale).toBe("0.97")));
    for (const name of ["Still", "Ada"]) {
      const chip = named(name);
      await pressing(chip, async () => {
        await expect(style(chip).scale).toBe("none");
        await expect(style(chip, "::before").scale).toBe("none");
      });
    }
    await tabTo(named("Still"));
    await expect(style(named("Still")).outlineStyle).toBe("solid");
    await expectCut(named("Still"));
    named("Still").blur();
  },
};
