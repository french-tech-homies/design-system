import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Folder, Image, Music, Pencil, Plus } from "lucide-react";
import FabMenu, {
  extendFabMenuRecipe,
  type FabMenuItem,
  fabMenuRecipe,
} from "@french-tech-homies/design-system/components/FabMenu";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { arrived, departed, hold, token } from "../interactions/motion-reading";

/**
 * A project's identity on the kit's FabMenu: the trigger's shape and colour
 * change as the menu opens, each item is redrawn and joined to the trigger by
 * a line, and the kit's motion is replaced, turned off or given another
 * curve, with no component copied and no kit file edited. What a wrong part,
 * axis or rule does is Button's story (`ButtonShape.stories.tsx`): the code
 * is one.
 */
const meta = {
  title: "MD3/Actions/FabMenu/Project identity",
  component: FabMenu,
  parameters: { layout: "padded" },
  args: { "aria-label": "Create", icon: Plus, items: [] },
} satisfies Meta<typeof FabMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

// The project says its names to TypeScript, once.
declare module "@french-tech-homies/design-system/components/FabMenu" {
  interface FabMenuColors {
    ink: true;
  }
}

const items: FabMenuItem[] = [
  { id: "playlist", label: "Playlist", icon: Music },
  { id: "collection", label: "Collection", icon: Folder },
  { id: "photo", label: "Photo", icon: Image },
  { id: "note", label: "Note", icon: Pencil },
];

// Each item waits for its turn, the nearest first, then fades in `short-3`.
// Its line is drawn from the start of that turn, and as the menu closes stays
// whole until the item has gone: it waits for the item's turn and its fade.
const itemMotion =
  "transition-opacity duration-short-3 ease-standard delay-[calc(var(--md3-duration-short-2)*var(--fab-menu-rank))] motion-reduce:transition-none motion-safe:data-exiting:opacity-0";
const lineMotion =
  "transition-[opacity,scale] duration-short-3 ease-standard delay-[calc(var(--md3-duration-short-2)*var(--fab-menu-rank))] motion-reduce:transition-none motion-safe:data-exiting:opacity-0 motion-safe:data-exiting:duration-short-1 motion-safe:data-exiting:delay-[calc(var(--md3-duration-short-2)*var(--fab-menu-rank)+var(--md3-duration-short-3))]";

const drawn = extendFabMenuRecipe({
  slots: {
    // Room beside the items for the lines, which come down on the trigger.
    list: "pe-10",
    // From the middle of its item's trailing edge, across to the middle of
    // the trigger, and down to its top: half an item, the items below with
    // their gaps, and the gap over the trigger.
    connector: `absolute start-full top-1/2 w-3 h-[calc(1.75rem+var(--fab-menu-index)*3.75rem+0.5rem)] origin-bottom border-t border-e border-outline ${lineMotion}`,
  },
  variants: {
    shape: {
      round: {
        fab: "rounded-none rounded-tr-[16px] rounded-bl-[16px] [corner-shape:bevel]",
        item: "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel]",
      },
    },
    color: {
      primary: {
        fab: "bg-inverse-surface text-inverse-on-surface",
        fabStateLayer: "bg-inverse-on-surface",
        item: "bg-surface-container-high text-on-surface",
        itemStateLayer: "bg-on-surface",
      },
    },
    motion: {
      grow: {
        fab: "transition-[border-radius,background-color,color] duration-short-4 ease-standard motion-reduce:transition-none",
        item: itemMotion,
      },
    },
  },
  compoundVariants: [
    // Open, the cut closes and the colour changes.
    {
      state: "open",
      class: {
        fab: "rounded-tr-[0px] rounded-bl-[0px] bg-tertiary text-on-tertiary",
        fabStateLayer: "bg-on-tertiary",
      },
    },
    { enters: true, class: { item: "motion-safe:starting:opacity-0", connector: "motion-safe:starting:scale-y-0" } },
  ],
});
// Once, outside every component.
const recipes = { fabMenu: drawn };

const style = (el: Element, pseudo?: string) => getComputedStyle(el, pseudo);
const partsOf = (root: ParentNode, part: string) => [
  ...root.querySelectorAll<HTMLElement>(`[data-slot="fab-menu-${part}"]`),
];
const fabOf = (canvasElement: HTMLElement, name: string) =>
  within(canvasElement).getByRole("button", { name });
const opacityOf = (el: Element) => Number(style(el).opacity);
const words = (classes: string) => classes.split(/\s+/).filter(Boolean);

/** What Material's recipe gives `part` for its corners and its colour in
 *  `state`, read from the recipe: what differs when both are left out. */
function materialLook(part: "fab" | "item", state: "open" | "closed") {
  const all = words(fabMenuRecipe({ state })[part]());
  return all.filter((name) => /^(rounded-(?!\[inherit\])|bg-|text-on-|\[--fab-menu-corner)/.test(name));
}

/** The trigger's cut closes and its colour changes as the menu opens; each
 *  item is a plate joined to the trigger by a line, which as the menu closes
 *  stays until its item has left. */
export const OpensAsItsOwn: Story = {
  render: () => (
    <div className="flex h-88 items-end">
      <RecipesProvider recipes={recipes}>
        <FabMenu aria-label="Create" icon={Plus} items={items} />
      </RecipesProvider>
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const fab = fabOf(canvasElement, "Create");
    const list = partsOf(canvasElement, "list")[0]!;
    /** None of Material's corners or colours on `el`, in either state. */
    const expectNoneOfMaterials = async (el: HTMLElement, part: "fab" | "item") => {
      const look = new Set([...materialLook(part, "closed"), ...materialLook(part, "open")]);
      // The corner's measure is a size's rule, and draws nothing unread.
      const own = [...look].filter((name) => !name.startsWith("[--"));
      await expect(own.length).toBeGreaterThanOrEqual(3);
      for (const name of own) await expect(el).not.toHaveClass(name);
    };

    await step("closed", async () => {
      await expect(fab).toHaveClass("rounded-tr-[16px]", "bg-inverse-surface");
      await expect(style(fab).borderTopRightRadius).toBe("16px");
      await expectNoneOfMaterials(fab, "fab");
    });
    const closedColour = style(fab).backgroundColor;

    await step("open", async () => {
      await userEvent.click(fab);
      await arrived(Promise.resolve(fab));
      for (const part of [...partsOf(list, "item"), ...partsOf(list, "connector")])
        await arrived(Promise.resolve(part));
      await expect(fab).toHaveClass("rounded-tr-[0px]", "bg-tertiary");
      await expect(fab).not.toHaveClass("rounded-tr-[16px]");
      await expect(fab).not.toHaveClass("bg-inverse-surface");
      await expect(style(fab).borderTopRightRadius).toBe("0px");
      await expect(style(fab).backgroundColor).not.toBe(closedColour);
      await expectNoneOfMaterials(fab, "fab");
      for (const item of partsOf(list, "item")) {
        await expect(item).toHaveClass("rounded-tr-[12px]", "bg-surface-container-high");
        await expectNoneOfMaterials(item, "item");
      }
    });

    await step("a line from each item to the trigger", async () => {
      const rows = partsOf(list, "row");
      await expect(rows).toHaveLength(items.length);
      await expect(partsOf(list, "connector")).toHaveLength(items.length);
      const waits = new Set<string>();
      for (const row of rows) {
        const [line] = partsOf(row, "connector");
        const [item] = partsOf(row, "item");
        await expect(line).toHaveAttribute("aria-hidden", "true");
        await expect(style(line!).pointerEvents).toBe("none");
        const from = line!.getBoundingClientRect();
        const plate = item!.getBoundingClientRect();
        await expect(Math.abs(from.left - plate.right)).toBeLessThanOrEqual(1);
        await expect(Math.abs(from.bottom - fab.getBoundingClientRect().top)).toBeLessThanOrEqual(1);
        waits.add(style(item!).transitionDelay);
      }
      await expect(waits.size).toBe(items.length);
    });

    await step("closing, no item is left without its line", async () => {
      const rows = partsOf(list, "row");
      const held = hold();
      try {
        await userEvent.keyboard("{Escape}");
        for (const row of rows)
          for (const part of ["item", "connector"])
            await waitFor(() =>
              expect(partsOf(row, part)[0]!.getAnimations()).not.toHaveLength(0),
            );
        const seen = new Set<string>();
        const end = token("short-2") + token("short-3") + token("short-1");
        for (let time = 0; time < end; time += 10) {
          held.at(time);
          for (const [i, row] of rows.entries()) {
            const [line] = partsOf(row, "connector");
            const [item] = partsOf(row, "item");
            if (opacityOf(item!) > 0.001) {
              await expect(line, `item ${i} at ${time} ms`).toHaveAttribute("data-exiting");
              await expect(opacityOf(line!), `the line of item ${i} at ${time} ms`).toBe(1);
              seen.add(`${i} drawn`);
            } else seen.add(`${i} gone`);
          }
        }
        // Each was read both before and after its item had gone.
        await expect(seen.size).toBe(rows.length * 2);
      } finally {
        held.release();
      }
      await departed();
      await expect(partsOf(canvasElement, "connector")).toEqual([]);
      await expect(partsOf(canvasElement, "item")).toEqual([]);
    });

    // Open again, for the pictures.
    await userEvent.click(fab);
    for (const part of [...partsOf(list, "item"), ...partsOf(list, "connector")])
      await arrived(Promise.resolve(part));
    await arrived(Promise.resolve(fab));
  },
};

const still = { fabMenu: extendFabMenuRecipe({ defaultVariants: { motion: "none" } }) };
const CURVE = "cubic-bezier(0.4, 0, 0.2, 1)";
const ownCurve = {
  fabMenu: extendFabMenuRecipe({
    slots: {
      base: "[--md-sys-motion-easing-expressive-fast-spatial:cubic-bezier(0.4,0,0.2,1)]",
    },
  }),
};

/** The kit's open and close motion is a value (`motion`): a project turns it
 *  off, or keeps it on a curve of its own. */
export const MotionOffOrItsOwnCurve: Story = {
  render: () => (
    <div className="flex h-88 items-end gap-8">
      <FabMenu aria-label="Material's" icon={Plus} items={items} />
      <RecipesProvider recipes={still}>
        <FabMenu aria-label="Still" icon={Plus} items={items} />
      </RecipesProvider>
      <RecipesProvider recipes={ownCurve}>
        <FabMenu aria-label="Own curve" icon={Plus} items={items} />
      </RecipesProvider>
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const menuOf = (name: string) =>
      fabOf(canvasElement, name).closest<HTMLElement>('[data-slot="fab-menu"]')!;

    await step("off: there at once, and gone at once", async () => {
      const fab = fabOf(canvasElement, "Still");
      const menu = menuOf("Still");
      // What left, and when: read in the frame the state changed, before any
      // transition could have ended.
      const expectGoneAtOnce = async (close: () => Promise<unknown>) => {
        const moved: string[] = [];
        const note = (event: TransitionEvent) => {
          if (["opacity", "translate"].includes(event.propertyName))
            if ((event.target as Element).matches('[data-slot="fab-menu-item"]'))
              moved.push(event.propertyName);
        };
        let lingered = false;
        const watch = new MutationObserver(() => {
          if (menu.querySelector("[data-exiting]")) lingered = true;
        });
        watch.observe(menu, { subtree: true, childList: true, attributes: true });
        menu.addEventListener("transitionrun", note);
        try {
          await userEvent.click(fab);
          await expect(partsOf(menu, "item")).toHaveLength(items.length);
          for (const item of partsOf(menu, "item")) {
            await expect(style(item).translate).toBe("none");
            await expect(opacityOf(item)).toBe(1);
          }
          await close();
          await expect(partsOf(menu, "item")).toEqual([]);
          await expect(moved).toEqual([]);
          await expect(lingered).toBe(false);
        } finally {
          watch.disconnect();
          menu.removeEventListener("transitionrun", note);
        }
      };
      await expectGoneAtOnce(() => userEvent.keyboard("{Escape}"));
      // Pressed for a while, so that the item's state layer and its dip have
      // something to fade from as the press that closes the menu ends.
      await expectGoneAtOnce(async () => {
        const item = partsOf(menu, "item")[1]!;
        const user = userEvent.setup();
        await user.pointer({ keys: "[MouseLeft>]", target: item });
        await waitFor(() => expect(style(item).scale).toBe("0.97"));
        await user.pointer({ keys: "[/MouseLeft]", target: item });
      });
    });

    await step("its own curve, on Material's times", async () => {
      for (const name of ["Own curve", "Material's"]) {
        await userEvent.click(fabOf(canvasElement, name));
        for (const item of partsOf(menuOf(name), "item")) await arrived(Promise.resolve(item));
        // A press outside closes it: read before the next opens.
        const item = style(partsOf(menuOf(name), "item")[0]!);
        const [curve] = item.transitionTimingFunction.split(/,(?![^(]*\))/);
        if (name === "Own curve") await expect(curve).toBe(CURVE);
        else await expect(curve).not.toBe(CURVE);
        await expect(item.transitionProperty.split(", ")[0]).toBe("translate");
        await expect(parseFloat(item.transitionDuration) * 1000).toBe(token("medium-1"));
        await expect(parseFloat(item.transitionDelay) * 1000).toBe(token("short-2"));
      }
    });

    await step("Material's draws no connector", async () => {
      await expect(partsOf(menuOf("Material's"), "row")).toHaveLength(items.length);
      await expect(partsOf(menuOf("Material's"), "connector")).toEqual([]);
    });
  },
};

const ownNames = {
  fabMenu: extendFabMenuRecipe({
    variants: {
      size: { small: { fab: "w-12 h-12" } },
      color: {
        ink: {
          fab: "bg-inverse-surface text-inverse-on-surface",
          fabStateLayer: "bg-inverse-on-surface",
          item: "bg-surface-container-highest text-on-surface",
          itemStateLayer: "bg-on-surface",
        },
      },
    },
    defaultVariants: { size: "small", color: "ink" },
  }),
};

/** A size of the project's keeps the size's corner, and opens into the 56dp
 *  close button; a colour it named, its default, draws every part. */
export const ASizeAndAColourOfItsOwn: Story = {
  render: () => (
    <div className="flex h-88 items-end">
      <RecipesProvider recipes={ownNames}>
        <FabMenu aria-label="Create" icon={Plus} items={items} />
      </RecipesProvider>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const fab = fabOf(canvasElement, "Create");
    const corner = getComputedStyle(document.documentElement)
      .getPropertyValue("--md-sys-shape-corner-medium")
      .trim();
    await expect(style(fab).width).toBe("48px");
    await expect(parseFloat(style(fab).borderTopRightRadius)).toBe(parseFloat(corner));

    await userEvent.click(fab);
    await arrived(Promise.resolve(fab));
    await expect(style(fab).width).toBe("56px");
    await expect(style(fab).height).toBe("56px");
    await expect(fab.closest('[data-slot="fab-menu"]')).toHaveAttribute("data-color", "ink");
    const layerOf = (el: Element) => el.querySelector('[data-slot="state-layer"]');
    await expect(fab).toHaveClass("bg-inverse-surface");
    await expect(layerOf(fab)).toHaveClass("bg-inverse-on-surface");
    for (const item of partsOf(canvasElement, "item")) {
      await arrived(Promise.resolve(item));
      await expect(item).toHaveClass("bg-surface-container-highest");
      await expect(layerOf(item)).toHaveClass("bg-on-surface");
    }
  },
};
