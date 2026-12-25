import type { Meta, StoryObj } from "@storybook/react-vite";
import { Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { I18nProvider } from "react-aria-components";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import Button from "@french-tech-homies/design-system/components/Button";
import {
  GrowSurface,
  GrowTrigger,
  type GrowSurfaceProps,
} from "@french-tech-homies/design-system/components/GrowSurface";
import { ModalDialog } from "@french-tech-homies/design-system/components/ModalDialog";
import {
  Select,
  SelectItem,
} from "@french-tech-homies/design-system/components/Select";
import { TextField } from "@french-tech-homies/design-system/components/TextField";

import { partOf } from "../identity";
import { arrived, departed, hold, motionMisses, token } from "./motion-reading";
import { realPointer } from "./real-pointer";

/**
 * A surface that grows in place (`GrowSurface.tsx`, and `motion.ts` for how it
 * moves): it comes from its trigger's box and goes back to it, each way to
 * fold it back returns the focus, and the page behind stays in use.
 *
 * Its look is in the catalog (`MD3/Containment/GrowSurface`), and a project's
 * in its `Project identity` story, which also reads the outline and the cut
 * half way.
 */
const meta = {
  title: "MD3/Interactions/GrowSurface",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/* ---- what the tests share ----------------------------------------------- */

type Box = { left: number; top: number; right: number; bottom: number };
const boxOf = (el: Element): Box => {
  const { left, top, right, bottom } = el.getBoundingClientRect();
  return { left, top, right, bottom };
};
/** A trigger's box when it is not pressed: it stays dipped, about its centre,
    while its surface is open. */
const restingBoxOf = (el: HTMLElement): Box => {
  const { left, top, right, bottom } = boxOf(el);
  const [x, y] = [(left + right) / 2, (top + bottom) / 2];
  const [w, h] = [el.offsetWidth / 2, el.offsetHeight / 2];
  return { left: x - w, top: y - h, right: x + w, bottom: y + h };
};
async function expectSameBox(actual: Box, wanted: Box, what: string) {
  const off = (Object.keys(wanted) as (keyof Box)[]).filter(
    (side) => Math.abs(actual[side] - wanted[side]) > 1,
  );
  await expect({ what, off, actual, wanted }).toEqual({ what, off: [], actual, wanted });
}

const buttonIn = (root: HTMLElement, name: string) =>
  within(root).getByRole("button", { name });
const PANEL = '[data-slot="grow-surface"]';
const panelNow = () => document.querySelector<HTMLElement>(PANEL);
const panelOf = async () => {
  await waitFor(() => expect(panelNow()).not.toBeNull());
  return panelNow()!;
};
const layerOf = (panel: Element) => partOf(panel, "grow-surface-surface");
const bodyOf = (panel: Element) => partOf(panel, "grow-surface-body");

/** Once the first half second is over, before which it takes no pointer. */
const answering = (panel: HTMLElement) =>
  waitFor(() =>
    expect(getComputedStyle(within(panel).getByRole("dialog")).pointerEvents).toBe("auto"),
  );
/** Opens it, and waits until it is whole and answers. */
async function opened(trigger: HTMLElement) {
  await userEvent.click(trigger);
  const panel = await arrived(panelOf());
  await answering(panel);
  return panel;
}
async function expectFolded(trigger: HTMLElement) {
  await waitFor(() => expect(panelNow()).toBeNull());
  await waitFor(() => expect(trigger).toHaveFocus());
  await expect(getComputedStyle(trigger).opacity).toBe("1");
}
/** Everything in the panel that starts to move has started. */
const moving = (panel: HTMLElement) =>
  waitFor(() => {
    if (!layerOf(panel).getAnimations().length) throw new Error("the surface does not move");
  });
const frames = async (count = 3) => {
  for (let i = 0; i < count; i++)
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
};

const question = (
  <>
    <p>Its plugin stays installed.</p>
    <div className="flex justify-end">
      <Button variant="text" slot="close">
        Cancel
      </Button>
    </div>
  </>
);

/** A button and its surface. */
function Grows({
  button = <Button variant="outlined">Remove</Button>,
  title = "Remove repolore?",
  children = question,
  ...props
}: Partial<GrowSurfaceProps> & { button?: ReactNode }) {
  return (
    <GrowTrigger>
      {button}
      <GrowSurface title={title} className="w-80" {...props}>
        {children}
      </GrowSurface>
    </GrowTrigger>
  );
}

/* ---- how it moves -------------------------------------------------------- */

const VARIANTS = ["filled", "tonal", "elevated", "outlined", "text"] as const;

/** Where the words of `el` begin. */
const wordsAt = (el: Element) => {
  const range = document.createRange();
  range.selectNodeContents(el);
  return range.getBoundingClientRect().left;
};

/** Its first frame is its trigger's box and its last its own, and the way back
    is the same: from every button, a FAB and an extended FAB. The head's title
    starts where the trigger's label is, and a cross is drawn at once only where
    there was an icon. */
export const GrowsFromItsTrigger: Story = {
  render: () => (
    <div className="flex h-100 flex-wrap items-start gap-4">
      {VARIANTS.map((variant) => (
        <Grows key={variant} button={<Button variant={variant}>{variant}</Button>} />
      ))}
      <Grows button={<Button variant="fab" icon={Plus} aria-label="FAB" />} />
      <Grows
        button={
          <Button variant="fab" icon={Plus}>
            Extended
          </Button>
        }
      />
      <Grows button={<Button variant="fab">No icon</Button>} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const triggers = within(canvasElement).getAllByRole("button");
    await expect(triggers).toHaveLength(8);
    for (const trigger of triggers) {
      const name = trigger.textContent || "FAB";
      const from = restingBoxOf(trigger);
      const label = trigger.querySelector('[data-slot="button-label"]');
      const words = label && wordsAt(label);
      const hasIcon = trigger.querySelector("svg") !== null;
      const corner = getComputedStyle(trigger).borderTopLeftRadius;
      const expectTheFabsCorner = async (layer: Element, when: string) => {
        if (name === "FAB")
          await expect([corner, getComputedStyle(layer).borderTopLeftRadius], `the FAB's corner, ${when}`).toEqual(["16px", "16px"]);
      };
      const expectTheRow = async (panel: HTMLElement, when: string) => {
        const title = partOf(panel, "grow-surface-title");
        const cross = partOf(panel, "icon-button-icon");
        if (words === null) await expect(Number(getComputedStyle(title).opacity), `${name}, ${when}`).toBeCloseTo(0, 2);
        else
          await expect(Math.abs(wordsAt(title) - words), `${name}'s words, ${when}`).toBeLessThanOrEqual(1);
        await expect(Number(getComputedStyle(cross).opacity), `${name}'s cross, ${when}`).toBeCloseTo(hasIcon ? 1 : 0, 2);
      };
      let held = hold();
      try {
        await userEvent.click(trigger);
        const panel = await panelOf();
        await moving(panel);
        const layer = layerOf(panel);
        const own = getComputedStyle(trigger);
        held.at(0);
        await expectSameBox(boxOf(layer), from, `${name}, opening`);
        await expect(getComputedStyle(layer).backgroundColor).toBe(own.backgroundColor);
        await expectTheFabsCorner(layer, "opening");
        await expectTheRow(panel, "opening");
        // The trigger is what the surface is drawn as now, and is not seen twice.
        await expect(own.opacity).toBe("0");
        held.at("end");
        await expectSameBox(boxOf(layer), boxOf(panel), `${name}, open`);
        held.release();
        await arrived(Promise.resolve(panel));

        held = hold();
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(panel).toHaveAttribute("data-exiting"));
        await moving(panel);
        await expect(own.opacity).toBe("1");
        held.at(0);
        await expectSameBox(boxOf(layer), boxOf(panel), `${name}, folding`);
        held.at("end");
        await expectSameBox(boxOf(layer), from, `${name}, folded`);
        await expectTheFabsCorner(layer, "folded");
        await expectTheRow(panel, "folded");
      } finally {
        held.release();
      }
      await expectFolded(trigger);
    }
  },
};

/** The content waits until the shape all but holds it, and the shape never
    passes its own edge. */
export const ContentWaitsForTheShape: Story = {
  render: () => (
    <div className="h-100">
      <Grows
        button={
          <Button variant="fab" icon={Plus}>
            Add
          </Button>
        }
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const trigger = buttonIn(canvasElement, "Add");
    const held = hold();
    try {
      await userEvent.click(trigger);
      const panel = await panelOf();
      await moving(panel);
      const time = token("medium-2");
      const width = () => layerOf(panel).getBoundingClientRect().width;
      const opacity = () => Number(getComputedStyle(bodyOf(panel)).opacity);

      held.at(time / 2);
      await expect(opacity()).toBe(0);
      await expect(width() / panel.offsetWidth).toBeGreaterThanOrEqual(0.9);
      held.at(time * 0.75);
      await expect(opacity()).toBeCloseTo(0.5, 1);
      for (let at = 0; at < time; at += time / 20) {
        held.at(at);
        await expect(width(), `at ${at} ms`).toBeLessThanOrEqual(panel.offsetWidth + 0.5);
      }
    } finally {
      held.release();
    }
    await arrived(panelOf());
    // What an open surface is made of, read by the reader of every story.
    await expect(motionMisses(await panelOf())).toEqual([]);
    await userEvent.keyboard("{Escape}");
    await departed();
  },
};

/** A trigger scrolled out of view is not gone back to: the surface fades. */
export const FadesWithoutItsTrigger: Story = {
  render: () => (
    <div className="h-40 w-100 overflow-auto" tabIndex={0} role="group" aria-label="Catalogs">
      <Grows />
      <div className="h-200" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const trigger = buttonIn(canvasElement, "Remove");
    const panel = await opened(trigger);
    within(canvasElement).getByRole("group").scrollTop = 200;
    await frames();
    const held = hold();
    try {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(panel).toHaveAttribute("data-exiting"));
      await frames();
      await expect(panel).not.toHaveAttribute("data-morph");
      held.at("end");
      await expect(Number(getComputedStyle(panel).opacity)).toBeLessThan(0.01);
      await expectSameBox(boxOf(layerOf(panel)), boxOf(panel), "its size, faded");
    } finally {
      held.release();
    }
    await departed();
  },
};

/** Under reduced motion it is there whole at the first read, and gone at
    once. */
export const StillUnderReducedMotion: Story = {
  render: () => (
    <div className="h-100">
      <Grows />
    </div>
  ),
  play: async ({ canvasElement }) => {
    if (!("__vitest_browser__" in globalThis)) return;
    const { commands } = (await import("vitest/browser")) as unknown as {
      commands: { reducedMotion: (on: boolean) => Promise<void> };
    };
    const trigger = buttonIn(canvasElement, "Remove");
    await commands.reducedMotion(true);
    const ran: string[] = [];
    const note = (event: TransitionEvent) => {
      if ((event.target as Element).closest(PANEL)) ran.push(event.propertyName);
    };
    document.addEventListener("transitionrun", note, true);
    try {
      await userEvent.click(trigger);
      const panel = await panelOf();
      await waitFor(() => expect(panel).not.toHaveAttribute("data-entering"));
      await expectSameBox(boxOf(layerOf(panel)), boxOf(panel), "whole");
      await expect(getComputedStyle(bodyOf(panel)).opacity).toBe("1");
      await expect(motionMisses(panel, { reduced: true })).toEqual([]);
      await userEvent.keyboard("{Escape}");
      await expect(panelNow()).toBeNull();
      await expect(ran).toEqual([]);
    } finally {
      document.removeEventListener("transitionrun", note, true);
      await commands.reducedMotion(false);
    }
  },
};

/* ---- folding it back ----------------------------------------------------- */

/** Escape, the cross, a button that says `slot="close"` and the `close` its
    children are given: each folds it back, and gives the focus back. */
export const FoldsBack: Story = {
  render: () => (
    <div className="h-100">
      <Grows>
        {({ close }) => (
          <div className="flex justify-end gap-2">
            <Button variant="text" slot="close">
              Cancel
            </Button>
            <Button onPress={close}>Remove it</Button>
          </div>
        )}
      </Grows>
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const trigger = buttonIn(canvasElement, "Remove");
    await step("Escape", async () => {
      await opened(trigger);
      await userEvent.keyboard("{Escape}");
      await expectFolded(trigger);
    });
    for (const name of ["Close", "Cancel", "Remove it"])
      await step(name, async () => {
        const panel = await opened(trigger);
        await userEvent.click(buttonIn(panel, name));
        await expectFolded(trigger);
      });
    await step("opened again half way back", async () => {
      const panel = await opened(trigger);
      const held = hold();
      try {
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(panel).toHaveAttribute("data-exiting"));
        await userEvent.click(trigger);
        await waitFor(() => expect(panel).not.toHaveAttribute("data-exiting"));
        await expect(getComputedStyle(trigger).opacity).toBe("0");
      } finally {
        held.release();
      }
      await arrived(Promise.resolve(panel));
      await expect(panelNow()).toBe(panel);
      await expectSameBox(boxOf(layerOf(panel)), boxOf(panel), "whole again");
      await userEvent.keyboard("{Escape}");
      await expectFolded(trigger);
    });
  },
};

/** Another trigger pressed folds the one that is open: each keeps the focus
    inside, so of two only the last could be typed in. One opened from inside a
    surface leaves it open. */
export const OneIsOpenAtATime: Story = {
  render: () => (
    <div className="flex h-100 justify-between">
      <Grows title="First" button={<Button>One</Button>}>
        <TextField label="Source" />
        <Grows title="Third" button={<Button variant="text">Inside</Button>} />
      </Grows>
      <Grows title="Second" button={<Button>Two</Button>}>
        <TextField label="Name" />
      </Grows>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const names = () => screen.queryAllByRole("dialog").map((el) => el.textContent?.slice(0, 5));
    const dialog = (name: string) => arrived(screen.findByRole("dialog", { name }));
    const two = buttonIn(canvasElement, "Two");
    await opened(buttonIn(canvasElement, "One"));
    await userEvent.click(two);
    const second = await dialog("Second");
    await waitFor(() => expect(names()).toEqual(["Secon"]));
    await expect(second).toContainElement(document.activeElement as HTMLElement);
    await userEvent.keyboard("{Escape}");
    await expectFolded(two);

    const first = await opened(buttonIn(canvasElement, "One"));
    await userEvent.click(buttonIn(first, "Inside"));
    await dialog("Third");
    await expect(names()).toEqual(["First", "Third"]);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(names()).toEqual(["First"]));
    await userEvent.keyboard("{Escape}");
    await expectFolded(buttonIn(canvasElement, "One"));
  },
};

/** A trigger the page draws faint is given back as faint. */
export const GivesItsTriggerBackAsItWas: Story = {
  render: () => <Grows button={<Button style={{ opacity: 0.6 }}>Remove</Button>} />,
  play: async ({ canvasElement }) => {
    const trigger = buttonIn(canvasElement, "Remove");
    await opened(trigger);
    await expect(getComputedStyle(trigger).opacity).toBe("0");
    await userEvent.keyboard("{Escape}");
    await departed();
    await expect(getComputedStyle(trigger).opacity).toBe("0.6");
  },
  // The point is a trigger drawn faint, whose words then lack contrast.
  parameters: { a11y: { config: { rules: [{ id: "color-contrast", enabled: false }] } } },
};

const removed = fn();

/** The second press of a double click lands where the trigger was: on nothing,
    though the button that removes stands there. */
export const DoubleClickDoesNotConfirm: Story = {
  render: () => (
    <div className="flex h-100 items-end justify-end">
      <Grows head="title" placement="top end">
        <div className="flex justify-end">
          <Button color="error" onPress={removed}>
            Yes, remove
          </Button>
        </div>
      </Grows>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const pointer = await realPointer();
    if (!pointer) return;
    removed.mockClear();
    const trigger = buttonIn(canvasElement, "Remove");
    const box = restingBoxOf(trigger);
    await pointer.dblClick(trigger);
    const panel = await arrived(panelOf());
    await answering(panel);
    await expect(removed).not.toHaveBeenCalled();
    await waitFor(() => expect(panel).toContainElement(document.activeElement as HTMLElement));
    // It would have been pressed: it is what stands there.
    const confirm = buttonIn(panel, "Yes, remove");
    await expect(confirm).toContainElement(
      document.elementFromPoint(
        (box.left + box.right) / 2,
        (box.top + box.bottom) / 2,
      ) as HTMLElement,
    );
    await userEvent.click(confirm);
    await expect(removed).toHaveBeenCalledTimes(1);
    await userEvent.keyboard("{Escape}");
    await departed();
  },
};

/* ---- the page behind ----------------------------------------------------- */

const readAgain = fn();

/** The page is neither covered, hidden from assistive technology nor stopped,
    and a press on it is the page's: the surface stays. */
export const ThePageStaysInUse: Story = {
  render: () => (
    <div className="flex h-100 items-start justify-between">
      <Grows />
      <Button onPress={readAgain}>Read again</Button>
    </div>
  ),
  play: async ({ canvasElement }) => {
    readAgain.mockClear();
    const root = document.documentElement;
    const before = [root, document.body].map((el) => getComputedStyle(el).overflow);
    const panel = await opened(buttonIn(canvasElement, "Remove"));
    // By its role: found only where the page is not hidden.
    const other = buttonIn(canvasElement, "Read again");
    await expect(other.closest("[inert],[aria-hidden=true]")).toBeNull();
    await expect([root, document.body].map((el) => getComputedStyle(el).overflow)).toEqual(before);
    const { left, top } = boxOf(other);
    await expect(other).toContainElement(document.elementFromPoint(left + 20, top + 20) as HTMLElement);

    await userEvent.click(other);
    await expect(readAgain).toHaveBeenCalledTimes(1);
    await frames();
    await expect(panelNow()).toBe(panel);
    await expect(panel).not.toHaveAttribute("data-exiting");
    await userEvent.keyboard("{Escape}");
    await departed();
  },
};

/** The page, and a box in it that holds the trigger, scroll under an open
    surface: it goes with its trigger, and stays with one that is fixed. */
export const ScrollKeepsItOpen: Story = {
  render: () => (
    <div className="h-[200vh] pt-20">
      <div
        className="h-60 w-100 overflow-auto"
        tabIndex={0}
        role="group"
        aria-label="Catalogs"
      >
        <div className="h-100 pt-10">
          <Grows />
        </div>
      </div>
      <Grows
        placement="top end"
        button={
          <Button variant="fab" icon={Plus} className="fixed end-6 bottom-6">
            Add
          </Button>
        }
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const inFlow = buttonIn(canvasElement, "Remove");
    const box = within(canvasElement).getByRole("group");
    const away = (panel: HTMLElement) => {
      const [a, b] = [boxOf(panel), restingBoxOf(inFlow)];
      return [Math.round(a.left - b.left), Math.round(a.top - b.top)];
    };
    try {
      const panel = await opened(inFlow);
      const from = away(panel);
      const top = boxOf(inFlow).top;
      box.scrollTop = 20;
      await frames();
      window.scrollTo(0, 40);
      await frames();
      await expect(Math.round(boxOf(inFlow).top)).toBe(Math.round(top - 60));
      await expect(panelNow()).toBe(panel);
      await expect(away(panel)).toEqual(from);
      await userEvent.keyboard("{Escape}");
      await expectFolded(inFlow);

      const fab = buttonIn(canvasElement, "Add");
      const fixed = await opened(fab);
      const place = boxOf(fixed);
      window.scrollTo(0, 200);
      await frames();
      await expect(panelNow()).toBe(fixed);
      await expectSameBox(boxOf(fixed), place, "in the window");
      await userEvent.keyboard("{Escape}");
      await expectFolded(fab);
    } finally {
      window.scrollTo(0, 0);
    }
  },
};

/* ---- the keyboard, and what it is ---------------------------------------- */

/** Enter opens it on its first field, Tab goes round inside, and Escape in an
    open select closes the select alone. */
export const KeyboardOnly: Story = {
  render: () => (
    <div className="flex h-120 items-start gap-4">
      <Grows
        title="Add a catalog"
        button={
          <Button variant="fab" icon={Plus}>
            Add a catalog
          </Button>
        }
      >
        <div className="flex flex-col gap-4 pt-2">
          <TextField label="Source" autoFocus />
          <Select label="Trust">
            <SelectItem id="official" label="Official" />
            <SelectItem id="trusted" label="Trusted" />
          </Select>
        </div>
      </Grows>
      <Grows />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const add = buttonIn(canvasElement, "Add a catalog");
    await step("the focus goes to the field, and round", async () => {
      add.focus();
      await userEvent.keyboard("{Enter}");
      const dialog = await screen.findByRole("dialog", { name: "Add a catalog" });
      const field = within(dialog).getByRole("textbox", { name: "Source" });
      await waitFor(() => expect(field).toHaveFocus());
      const seen: Element[] = [];
      for (let i = 0; i < 3; i++) {
        await userEvent.tab();
        await expect(dialog).toContainElement(document.activeElement as HTMLElement);
        seen.push(document.activeElement!);
      }
      await expect(new Set(seen).size).toBe(3);
      await expect(field).toHaveFocus();
    });
    await step("Escape in an open select is the select's", async () => {
      await arrived(panelOf());
      await userEvent.tab();
      await userEvent.keyboard("{Enter}");
      await arrived(screen.findByRole("listbox"));
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
      await frames();
      await expect(panelNow()).not.toBeNull();
      await expect(panelNow()).not.toHaveAttribute("data-exiting");
      await userEvent.keyboard("{Escape}");
      await expectFolded(add);
    });
    await step("with no field, the focus is the dialog's", async () => {
      const remove = buttonIn(canvasElement, "Remove");
      remove.focus();
      await userEvent.keyboard("{Enter}");
      const dialog = await screen.findByRole("dialog", { name: "Remove repolore?" });
      await waitFor(() => expect(dialog).toHaveFocus());
      await userEvent.keyboard("{Escape}");
      await expectFolded(remove);
    });
  },
};

/** In a modal dialog it is over the dialog, readable, and Escape closes it
    alone. */
export const InsideAModal: Story = {
  render: function InADialog() {
    const [isOpen, setIsOpen] = useState(false);
    const close = () => setIsOpen(false);
    return (
      <>
        <Button onPress={() => setIsOpen(true)}>Catalogs</Button>
        <ModalDialog
          isOpen={isOpen}
          onClose={close}
          title="Catalogs"
          actions={{
            cancel: { label: "Back", onPress: close },
            confirm: { label: "Done", onPress: close },
          }}
        >
          <Grows />
        </ModalDialog>
      </>
    );
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(buttonIn(canvasElement, "Catalogs"));
    const modal = await arrived(screen.findByRole("dialog", { name: "Catalogs" }));
    const trigger = buttonIn(modal, "Remove");
    const panel = await opened(trigger);
    await expect(panel.closest("[inert],[aria-hidden=true]")).toBeNull();
    await expect(panel).toContainElement(document.activeElement as HTMLElement);
    await userEvent.keyboard("{Escape}");
    await expectFolded(trigger);
    await expect(modal).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await departed();
  },
};

/* ---- where it stands ----------------------------------------------------- */

const PLACEMENTS = ["bottom start", "bottom end", "top start", "top end"] as const;

function Placed({ dir }: { dir: "ltr" | "rtl" }) {
  return (
    <I18nProvider locale={dir === "rtl" ? "ar" : "en"}>
      <div dir={dir} className="grid h-150 place-content-center gap-2">
        {PLACEMENTS.map((placement) => (
          <Grows
            key={placement}
            placement={placement}
            button={<Button>{`${dir} ${placement}`}</Button>}
          />
        ))}
      </div>
    </I18nProvider>
  );
}

/** `placement` is the edges it keeps, mirrored right-to-left. */
export const KeepsTheEdgesItIsGiven: Story = {
  render: () => (
    <div className="grid grid-cols-2">
      <Placed dir="ltr" />
      <Placed dir="rtl" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const dir of ["ltr", "rtl"] as const)
      for (const placement of PLACEMENTS) {
        const trigger = buttonIn(canvasElement, `${dir} ${placement}`);
        const panel = await opened(trigger);
        const [way, edge] = placement.split(" ");
        const y = way === "top" ? "bottom" : "top";
        const x = (edge === "start") === (dir === "ltr") ? "left" : "right";
        const [own, from] = [boxOf(panel), restingBoxOf(trigger)];
        await expect(Math.abs(own[y] - from[y]), `${dir} ${placement}, ${y}`).toBeLessThanOrEqual(1);
        await expect(Math.abs(own[x] - from[x]), `${dir} ${placement}, ${x}`).toBeLessThanOrEqual(1);
        await userEvent.keyboard("{Escape}");
        await expectFolded(trigger);
      }

    // Right-to-left the head's words start at the label's right.
    const trigger = buttonIn(canvasElement, "rtl top end");
    const right = (el: Element) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect().right;
    };
    const label = right(partOf(trigger, "button-label"));
    const held = hold();
    try {
      await userEvent.click(trigger);
      const panel = await panelOf();
      await moving(panel);
      held.at(0);
      const title = right(partOf(panel, "grow-surface-title"));
      await expect(Math.abs(title - label)).toBeLessThanOrEqual(1);
    } finally {
      held.release();
    }
    await arrived(panelOf());
    await userEvent.keyboard("{Escape}");
    await departed();
  },
};

/** At 360 px it is 16 px inside both edges, and what does not fit scrolls. */
export const StaysInTheWindow: Story = {
  render: () => (
    <Grows className="w-115" button={<Button>Terms</Button>}>
      <div className="h-[200vh]">Long terms.</div>
      <Button slot="close">Agree</Button>
    </Grows>
  ),
  play: async ({ canvasElement }) => {
    if (!("__vitest_browser__" in globalThis)) return;
    const { page } = await import("vitest/browser");
    await page.viewport(360, 640);
    try {
      const trigger = buttonIn(canvasElement, "Terms");
      const panel = await opened(trigger);
      await waitFor(() =>
        expectSameBox(
          boxOf(panel),
          { left: 16, top: 16, right: 344, bottom: 624 },
          "16 px inside the window",
        ),
      );
      const body = bodyOf(panel);
      await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
      buttonIn(panel, "Agree").scrollIntoView();
      await expect(boxOf(buttonIn(panel, "Agree")).bottom).toBeLessThanOrEqual(624);
      // The window grows again under it.
      await page.viewport(700, 640);
      await waitFor(() => expect(Math.round(panel.offsetWidth)).toBe(460));
      await userEvent.keyboard("{Escape}");
      await expectFolded(trigger);
    } finally {
      await page.viewport(1200, 900);
    }
  },
};

/** How much wider than its window the page is, and whether the panel is on it,
    read on each frame until it is stopped. */
function samplePageWidth() {
  const seen: { over: number; withPanel: boolean }[] = [];
  const page = document.documentElement;
  let next = requestAnimationFrame(function read() {
    seen.push({ over: page.scrollWidth - page.clientWidth, withPanel: panelNow() !== null });
    next = requestAnimationFrame(read);
  });
  return { seen, stop: () => cancelAnimationFrame(next) };
}

/** From a button at the page's end, its row travels at its full width, and the
    page is never wider than its window: read while it plays, since the width of
    a page is not read again under `hold`. */
export const NeverWidensThePage: Story = {
  render: () => (
    <div className="flex h-100 items-start justify-end">
      <Grows
        className="w-115"
        title="Add a catalog"
        button={<Button icon={Plus}>Add a catalog</Button>}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    if (!("__vitest_browser__" in globalThis)) return;
    const { page } = await import("vitest/browser");
    const trigger = buttonIn(canvasElement, "Add a catalog");
    let sampler: ReturnType<typeof samplePageWidth> | undefined;
    const expectNeverWider = async (move: () => Promise<unknown>, what: string) => {
      sampler = samplePageWidth();
      await move();
      sampler.stop();
      const { seen } = sampler;
      await expect(
        seen.filter(({ withPanel }) => withPanel).length,
        `frames read, ${what}`,
      ).toBeGreaterThanOrEqual(3);
      await expect(Math.max(...seen.map(({ over }) => over)), `px too wide, ${what}`).toBe(0);
    };
    try {
      for (const width of [1707, 390]) {
        await page.viewport(width, 900);
        await expectNeverWider(async () => {
          await userEvent.click(trigger);
          await arrived(panelOf());
        }, `opening at ${width} px`);
        await expectNeverWider(async () => {
          await userEvent.keyboard("{Escape}");
          await departed();
        }, `closing at ${width} px`);
        await expectFolded(trigger);
      }
    } finally {
      sampler?.stop();
      await page.viewport(1200, 900);
    }
  },
};
