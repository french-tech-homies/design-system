import type { Meta, StoryObj } from "@storybook/react-vite";
import { CalendarDate, Time } from "@internationalized/date";
import { Bell, Mail, MessageSquare, Plus } from "lucide-react";
import React, { useState, type ReactNode } from "react";
import { I18nProvider } from "react-aria-components";
import {
  expect,
  fireEvent,
  fn,
  screen,
  userEvent,
  waitFor,
  within,
} from "storybook/test";

import { BottomNavigation } from "@french-tech-homies/design-system/components/BottomNavigation";
import BottomSheet from "@french-tech-homies/design-system/components/BottomSheet";
import Button from "@french-tech-homies/design-system/components/Button";
import { ButtonGroup } from "@french-tech-homies/design-system/components/ButtonGroup";
import Chip from "@french-tech-homies/design-system/components/Chip";
import ColorPicker from "@french-tech-homies/design-system/components/color/ColorPicker";
import {
  ComboBox,
  ComboBoxItem,
} from "@french-tech-homies/design-system/components/ComboBox";
import { ContextMenu } from "@french-tech-homies/design-system/components/ContextMenu";
import { DatePicker } from "@french-tech-homies/design-system/components/DatePicker";
import { extendDialogContentRecipe } from "@french-tech-homies/design-system/components/DialogContent";
import {
  Disclosure,
  DisclosureHeader,
  DisclosurePanel,
} from "@french-tech-homies/design-system/components/Disclosure";
import FabMenu from "@french-tech-homies/design-system/components/FabMenu";
import IconButton from "@french-tech-homies/design-system/components/IconButton";
import { Menu } from "@french-tech-homies/design-system/components/Menu";
import {
  ModalDialog,
  type ModalDialogProps,
} from "@french-tech-homies/design-system/components/ModalDialog";
import { NavigationDrawer } from "@french-tech-homies/design-system/components/NavigationDrawer";
import { NavigationRail } from "@french-tech-homies/design-system/components/NavigationRail";
import { PhoneField } from "@french-tech-homies/design-system/components/PhoneField";
import {
  Popover,
  PopoverTrigger,
} from "@french-tech-homies/design-system/components/Popover";
import {
  PreviewCard,
  PreviewTrigger,
} from "@french-tech-homies/design-system/components/PreviewTrigger";
import {
  SearchView,
  SearchViewItem,
} from "@french-tech-homies/design-system/components/Search";
import {
  Segment,
  SegmentedButton,
} from "@french-tech-homies/design-system/components/SegmentedButton";
import {
  Select,
  SelectItem,
} from "@french-tech-homies/design-system/components/Select";
import SideSheet from "@french-tech-homies/design-system/components/SideSheet";
import {
  snackbar,
  snackbarQueue,
  SnackbarRegion,
} from "@french-tech-homies/design-system/components/Snackbar";
import { SplitButton } from "@french-tech-homies/design-system/components/SplitButton";
import { Switch } from "@french-tech-homies/design-system/components/Switch";
import {
  Tab,
  TabList,
  TabPanel,
  Tabs,
} from "@french-tech-homies/design-system/components/Tabs";
import { TimePicker } from "@french-tech-homies/design-system/components/TimePicker";
import {
  Tooltip,
  TooltipTrigger,
} from "@french-tech-homies/design-system/components/Tooltip";

import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";

import { CUT } from "../identity";
import { arrived, hold, motionMisses, token } from "./motion-reading";

/**
 * How the kit's parts move (`motion.ts`, and `Tabs.tsx` and `DatePicker.tsx` for their own): a dialog and a modal side
 * sheet grow out of the control that opened them and shrink back into it, a
 * pop-up unrolls from the edge that touches its trigger, and the others take
 * the time their classes name; one indicator glides to the selected tab, whose
 * content slides the way the person went; a calendar's months slide the same
 * way, and its other views fade in; a compact control dips while it is
 * pressed, and the corners, widths and handle of a button and a switch pass
 * their end and come back; a closed snackbar and a cleared badge leave rather
 * than vanish; and a FAB menu and the navigation bar's indicator grow, and
 * bounce.
 *
 * A moment is held rather than caught: every transition is paused as it
 * starts and put at the time asked for, so a test reads the first frame and
 * the last, and never waits for a clock.
 *
 * That nothing lasts past 350 ms, and that nothing moves under reduced
 * motion, is asked of every story by `.storybook/motion.setup.ts`, not here.
 */
const meta = {
  title: "MD3/Interactions/Motion",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/* ---- holding a moment -------------------------------------------------- */

type Box = { x: number; y: number; width: number; height: number };
const boxOf = (el: Element): Box => {
  const { x, y, width, height } = el.getBoundingClientRect();
  return { x, y, width, height };
};
/** The box `el` has when it is not pressed: a control dips about its centre,
    and a menu's button stays pressed for as long as its menu is open. */
const restingBoxOf = (el: HTMLElement): Box => {
  const { x, y } = centreOf(boxOf(el));
  const [width, height] = [el.offsetWidth, el.offsetHeight];
  return { x: x - width / 2, y: y - height / 2, width, height };
};
const centreOf = ({ x, y, width, height }: Box) => ({
  x: x + width / 2,
  y: y + height / 2,
});

/** The two boxes are one, within a pixel. */
async function expectSameBox(actual: Box, wanted: Box) {
  const off = (Object.keys(wanted) as (keyof Box)[]).filter(
    (side) => Math.abs(actual[side] - wanted[side]) > 1,
  );
  await expect({ off, actual, wanted }).toEqual({ off: [], actual, wanted });
}

/** How long `el` itself moves, once it has started to. */
async function timeOf(el: Element) {
  await waitFor(() => {
    if (!el.getAnimations().length)
      throw new Error(`${el.outerHTML.slice(0, 200)} does not move`);
  });
  return Math.max(
    ...el
      .getAnimations()
      .map((a) => Number(a.effect!.getComputedTiming().endTime)),
  );
}

const PANEL = '[data-slot="modal"]';
const find = async (selector: string) => {
  await waitFor(() =>
    expect(document.querySelector(selector)).not.toBeNull(),
  );
  return document.querySelector<HTMLElement>(selector)!;
};
/** The box a side sheet is moved in: its own panel is not named. */
const sheetPanel = async () =>
  (await find('[data-slot="side-sheet"][role="dialog"]')).parentElement!;
const dialogPanel = () => find(PANEL);
/** The dialog has the focus, and so the next key: React Aria gives it at once
    after a key or the pointer, and a frame later after a click that has
    neither, which is what the browser makes of Space on a switch and of Enter
    in a field. */
const focusIsIn = (panel: HTMLElement) =>
  waitFor(() => expect(panel).toContainElement(document.activeElement as HTMLElement));
const gone = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

/** Opens and closes one panel, and reads that it comes from `trigger`'s box
    and goes back to it, and gives the focus back. */
async function expectGrowsFrom(
  trigger: HTMLElement,
  open: () => Promise<unknown>,
  panelOf: () => Promise<HTMLElement> = dialogPanel,
  focused = trigger,
) {
  // A label is wider or narrower once its font has loaded.
  await document.fonts.ready;
  const from = restingBoxOf(trigger);
  let held = hold();
  try {
    await open();
    const panel = await panelOf();
    await expect(await timeOf(panel)).toBe(token("medium-2"));
    held.at(0);
    await expectSameBox(boxOf(panel), from);
    held.release();
    await waitFor(() => expect(boxOf(panel).height).toBe(panel.offsetHeight));
    await focusIsIn(panel);

    held = hold();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(panel).toHaveAttribute("data-exiting"));
    await expect(await timeOf(panel)).toBe(token("short-4"));
    held.at("end");
    await expectSameBox(boxOf(panel), from);
  } finally {
    held.release();
  }
  await gone();
  await waitFor(() => expect(focused).toHaveFocus());
}

/** Opens one panel and reads that it plays the plain entrance: no control is
    taken for its trigger. */
async function expectPlain(open: () => Promise<unknown>) {
  const held = hold();
  try {
    await open();
    const panel = await dialogPanel();
    await timeOf(panel);
    held.at(0);
    await expect(panel).not.toHaveAttribute("data-morph");
    await expect(getComputedStyle(panel).opacity).toBe("0");
    await expect(boxOf(panel).width / panel.offsetWidth).toBeCloseTo(0.95, 2);
  } finally {
    held.release();
  }
  await focusIsIn(await dialogPanel());
  await userEvent.keyboard("{Escape}");
  await gone();
}

const press = (el: HTMLElement) => () => userEvent.click(el);
const enterOn = (el: HTMLElement) => async () => {
  el.focus();
  await userEvent.keyboard("{Enter}");
};

/* ---- what is opened ---------------------------------------------------- */

/** A page with one dialog; `children` draws what opens it. */
function WithDialog({
  children,
  variant,
}: {
  children: (open: () => void) => ReactNode;
  variant?: ModalDialogProps["variant"];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  return (
    <>
      {children(() => setIsOpen(true))}
      <ModalDialog
        isOpen={isOpen}
        onClose={close}
        variant={variant}
        title="Delete this table?"
        supportingText="The QR code printed for it stops working."
        actions={{
          cancel: { label: "Cancel", onPress: close },
          confirm: { label: "Delete", onPress: close },
        }}
      />
    </>
  );
}

function WithSheet({ align }: { align: "left" | "right" }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button onPress={() => setIsOpen(true)}>Filters, {align}</Button>
      <SideSheet
        variant="modal"
        align={align}
        isOpen={isOpen}
        title="Filters"
        onClose={() => setIsOpen(false)}
      >
        Only the tables in use.
      </SideSheet>
    </>
  );
}

/* ---- the morph --------------------------------------------------------- */

/** A dialog's first frame is its button's box, by the mouse and by the
    keyboard, and so is its last; then the focus is on the button. */
export const DialogGrowsFromItsButton: Story = {
  render: () => (
    <WithDialog>
      {(open) => <Button onPress={open}>Delete table</Button>}
    </WithDialog>
  ),
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("button");
    await expectGrowsFrom(trigger, press(trigger));
    await expectGrowsFrom(trigger, enterOn(trigger));
  },
};

/** The same for a modal side sheet, from both edges. */
export const SideSheetGrowsFromItsButton: Story = {
  render: () => (
    <div className="flex gap-4">
      <WithSheet align="left" />
      <WithSheet align="right" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const trigger of within(canvasElement).getAllByRole("button")) {
      await expectGrowsFrom(trigger, press(trigger), sheetPanel);
      await expectGrowsFrom(trigger, enterOn(trigger), sheetPanel);
    }
  },
};

const cutDialog = { dialogContent: extendDialogContentRecipe({ slots: { base: CUT } }) };

/** A project's cut corner stays a cut while a dialog and a side sheet grow out
    of a cut button, and while they shrink back into it: `corner-shape` is
    carried with the radius. */
export const MorphKeepsACutCorner: Story = {
  render: function CutOverlays() {
    const [isSheetOpen, setIsSheetOpen] = useState(false);
    return (
      <RecipesProvider recipes={cutDialog}>
        <div className="flex gap-4">
          <WithDialog>
            {(open) => (
              <Button className={CUT} onPress={open}>
                Dialog
              </Button>
            )}
          </WithDialog>
          <Button className={CUT} onPress={() => setIsSheetOpen(true)}>
            Sheet
          </Button>
          <SideSheet
            variant="modal"
            align="right"
            className={CUT}
            isOpen={isSheetOpen}
            title="Filters"
            onClose={() => setIsSheetOpen(false)}
          >
            Only the tables in use.
          </SideSheet>
        </div>
      </RecipesProvider>
    );
  },
  play: async ({ canvasElement }) => {
    for (const [name, panelOf] of [
      ["Dialog", dialogPanel],
      ["Sheet", sheetPanel],
    ] as const) {
      const trigger = within(canvasElement).getByRole("button", { name });
      let held = hold();
      try {
        await userEvent.click(trigger);
        const panel = await panelOf();
        const layer = panel.querySelector('[data-slot="morph-layer"]')!;
        const expectCutAt = async (when: number | "end", what: string) => {
          held.at(when);
          const style = getComputedStyle(layer);
          for (const [part, shape] of [
            [what, style.getPropertyValue("corner-top-right-shape")],
            [
              `${what}, the control's colour`,
              getComputedStyle(layer, "::before").getPropertyValue("corner-top-right-shape"),
            ],
          ] as const)
            await expect(shape, `${name}, ${part}`).toMatch(/^(bevel|superellipse\(0\))$/);
          await expect(parseFloat(style.borderTopRightRadius)).toBeGreaterThan(0);
        };
        const time = await timeOf(panel);
        for (const when of [0, time / 2, "end"] as const) await expectCutAt(when, `in at ${when}`);
        held.release();
        await focusIsIn(panel);

        held = hold();
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(panel).toHaveAttribute("data-exiting"));
        const out = await timeOf(panel);
        for (const when of [0, out / 2, "end"] as const) await expectCutAt(when, `out at ${when}`);
      } finally {
        held.release();
      }
      await gone();
    }
  },
};

/** A full-screen dialog, and the pickers' dialogs, which open themselves. */
export const FullscreenAndPickerDialogsGrow: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4">
      <WithDialog variant="fullscreen">
        {(open) => <Button onPress={open}>New event</Button>}
      </WithDialog>
      <DatePicker
        label="Date"
        layout="modal"
        className="w-80"
        defaultValue={new CalendarDate(2026, 6, 15)}
      />
      <TimePicker
        label="Alarm"
        className="w-80"
        hourCycle={12}
        defaultValue={new Time(7, 0)}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const trigger of [
      canvas.getByRole("button", { name: "New event" }),
      canvas.getByRole("button", { name: /open calendar/i }),
      canvasElement.querySelector<HTMLElement>(
        '[data-slot="time-picker-trigger"]',
      )!,
    ])
      await expectGrowsFrom(trigger, press(trigger));
  },
};

/** The content waits for the first fifth, and the button's colour is gone by
    the first quarter. */
export const MorphShowsTheContentAfterAFifth: Story = {
  render: DialogGrowsFromItsButton.render,
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("button");
    const held = hold();
    try {
      await userEvent.click(trigger);
      const panel = await dialogPanel();
      await timeOf(panel);
      const layer = await find('[data-slot="morph-layer"]');
      const content = () =>
        Number(getComputedStyle(screen.getByRole("dialog")).opacity);
      const colour = () => Number(getComputedStyle(layer, "::before").opacity);
      const whole = token("medium-2");

      held.at(0);
      await expect(colour()).toBe(1);
      await expect(getComputedStyle(layer, "::before").backgroundColor).toBe(
        getComputedStyle(trigger).backgroundColor,
      );
      held.at(whole / 5);
      await expect(content()).toBe(0);
      await expect(colour()).toBeGreaterThan(0);
      held.at(whole / 4);
      await expect(content()).toBeGreaterThan(0);
      await expect(colour()).toBe(0);
    } finally {
      held.release();
    }
    await userEvent.keyboard("{Escape}");
    await gone();
  },
};

/* ---- which control opened it ------------------------------------------- */

const menuItems = (open: () => void) => [
  { id: "delete", label: "Delete table", onAction: open },
  { id: "rename", label: "Rename" },
];

/** A menu closes as its item is chosen: the button that opened it stands for
    the item. A context menu has no such button. In an open section, a button
    is itself, not the section's header. A switch is its whole label, whose
    hidden input is what the keyboard presses. */
export const MenuItemsStandForTheirButton: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4">
      <WithDialog>
        {(open) => (
          <Menu
            triggerButton={<Button variant="outlined">Actions</Button>}
            items={menuItems(open)}
          />
        )}
      </WithDialog>
      <WithDialog>
        {(open) => (
          <ContextMenu aria-label="Table actions" items={menuItems(open)}>
            <Button variant="text">Table 4</Button>
          </ContextMenu>
        )}
      </WithDialog>
      <WithDialog>
        {(open) => <Switch onChange={open}>Close the table</Switch>}
      </WithDialog>
      <Disclosure defaultExpanded className="w-80">
        <DisclosureHeader>Danger zone</DisclosureHeader>
        <DisclosurePanel>
          <WithDialog>
            {(open) => <Button onPress={open}>Delete venue</Button>}
          </WithDialog>
        </DisclosurePanel>
      </Disclosure>
      <div className="fixed end-4 bottom-4">
        <WithDialog>
          {(open) => (
            <FabMenu
              aria-label="Create"
              icon={Plus}
              items={[
                { id: "table", label: "New table", onAction: open },
                { id: "menu", label: "New menu" },
              ]}
            />
          )}
        </WithDialog>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const actions = canvas.getByRole("button", { name: "Actions" });

    await userEvent.click(actions);
    const chosen = await arrived(
      screen.findByRole("menuitem", { name: "Delete table" }),
    );
    await expectGrowsFrom(actions, async () => {
      await userEvent.click(chosen);
      await dialogPanel();
      // The dialog sets off while the menu is still on its way out.
      await expect(chosen.closest("[data-exiting]")).toBeInTheDocument();
    });
    await enterOn(actions)();
    const item = await screen.findByRole("menuitem", { name: "Delete table" });
    await waitFor(() => expect(item).toHaveFocus());
    await expectGrowsFrom(actions, () => userEvent.keyboard("{Enter}"));

    const file = canvas.getByRole("button", { name: "Table 4" });
    const { left, top } = file.getBoundingClientRect();
    await fireEvent.contextMenu(file, { clientX: left + 9, clientY: top + 9 });
    await expectPlain(
      press(await screen.findByRole("menuitem", { name: "Delete table" })),
    );

    const input = canvas.getByRole("switch");
    const label = input.closest("label")!;
    const spaceOnSwitch = async () => {
      input.focus();
      await userEvent.keyboard(" ");
    };
    await expectGrowsFrom(label, press(label), dialogPanel, input);
    await expectGrowsFrom(label, spaceOnSwitch, dialogPanel, input);

    const venue = canvas.getByRole("button", { name: "Delete venue" });
    await expectGrowsFrom(venue, press(venue));

    const fab = canvasElement.querySelector<HTMLElement>(
      '[data-slot="fab-menu-fab"]',
    )!;
    await userEvent.click(fab);
    await expectGrowsFrom(
      fab,
      press(await screen.findByRole("button", { name: "New table" })),
    );
  },
};

/** Opened long after a press, by a shortcut, or by Enter in a field, a
    dialog has no trigger: it fades and zooms in where it stands. */
export const NothingPressedMeansNoMorph: Story = {
  render: () => (
    <WithDialog>
      {(open) => (
        <div
          className="flex flex-col items-start gap-4"
          onKeyDown={(e) => {
            if (e.key === "k") open();
          }}
        >
          <Button onPress={() => setTimeout(open, 600)}>Check the table</Button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              open();
            }}
          >
            <input aria-label="Table" className="border-outline border p-2" />
            <button type="submit">Go</button>
          </form>
        </div>
      )}
    </WithDialog>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "Check the table" });
    await expectPlain(press(button));

    button.focus();
    await expectPlain(() => userEvent.keyboard("k"));

    canvas.getByRole("textbox").focus();
    await expectPlain(() => userEvent.keyboard("{Enter}"));
  },
};

/** Closed while its trigger is removed, hidden or scrolled out of view, a
    dialog goes where it stands, and a side sheet off its edge. */
export const ClosesInPlaceWithoutItsTrigger: Story = {
  render: function Render() {
    const [isThere, setIsThere] = useState(true);
    return (
      <div className="flex h-[1600px] flex-col items-start gap-4">
        <WithDialog>
          {(open) => (
            <>
              {isThere && <Button onPress={open}>Removed</Button>}
              <Button onPress={open}>Hidden</Button>
              <Button onPress={open}>Scrolled away</Button>
              <div
                data-testid="scroller"
                // A box that scrolls is a tab stop where nothing in it is.
                tabIndex={0}
                className="h-24 w-60 overflow-auto"
              >
                <div className="h-96">
                  <Button onPress={open}>In a list</Button>
                </div>
              </div>
            </>
          )}
        </WithDialog>
        <WithSheet align="right" />
        <button data-testid="remove" onClick={() => setIsThere(false)}>
          Remove the first
        </button>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const named = (name: string) => canvas.getByRole("button", { name });
    const root = document.documentElement;
    const scrollWindow = () => {
      // The open dialog locks the page's scroll; a page can still be moved.
      root.style.overflow = "visible";
      window.scrollTo({ top: 700, behavior: "instant" });
    };

    /** The panel at the end of its way out, after `lose` took its trigger. */
    const lastBox = async (
      trigger: HTMLElement,
      lose: () => void,
      panelOf = dialogPanel,
    ) => {
      await userEvent.click(trigger);
      const panel = await panelOf();
      await expect(panel).toHaveAttribute("data-morph");
      await Promise.all(panel.getAnimations().map((a) => a.finished));
      const rest = boxOf(panel);
      lose();
      const held = hold();
      try {
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(panel).toHaveAttribute("data-exiting"));
        await timeOf(panel);
        held.at("end");
        await expect(panel).not.toHaveAttribute("data-morph");
        return { rest, last: boxOf(panel) };
      } finally {
        held.release();
        await gone();
        root.style.overflow = "";
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    };

    const hidden = named("Hidden");
    const scroller = canvas.getByTestId("scroller");
    const cases: [HTMLElement, () => void][] = [
      [named("Removed"), () => canvas.getByTestId("remove").click()],
      [hidden, () => (hidden.style.display = "none")],
      [named("Scrolled away"), scrollWindow],
      [named("In a list"), () => (scroller.scrollTop = 200)],
    ];
    for (const [trigger, lose] of cases) {
      const { rest, last } = await lastBox(trigger, lose);
      const [a, b] = [centreOf(rest), centreOf(last)];
      await expect(Math.abs(a.x - b.x)).toBeLessThan(1);
      await expect(Math.abs(a.y - b.y)).toBeLessThan(1);
    }

    const { rest, last } = await lastBox(
      named("Filters, right"),
      scrollWindow,
      sheetPanel,
    );
    await expect(last.width).toBe(rest.width);
    await expect(last.x).toBeGreaterThan(window.innerWidth - 1);
  },
};

/* ---- the pop-ups ------------------------------------------------------- */

type Side = "top" | "bottom" | "left" | "right";

/** Any pop-up: React Aria writes the side it placed it on. */
const POP_UP = '[data-placement]:not([data-slot="tooltip"])';
const popUpGone = () =>
  waitFor(() => expect(document.querySelector(POP_UP)).toBeNull());

/** What the clip leaves of `el`'s own box, on the page. A clip moves no box,
    so it is read from the computed value: `inset()` of one to four lengths,
    each in px, in %, or a sum of both. */
function shownOf(el: HTMLElement): Box {
  const clip = getComputedStyle(el).clipPath;
  const [, args] = /^inset\((.*)\)$/.exec(clip) ?? [];
  if (!args) throw new Error(`the pop-up is not clipped: "${clip}"`);
  const lengths = args.match(/calc\([^)]*\)|\S+/g)!;
  const box = boxOf(el);
  const px = (length: string, whole: number) =>
    [...length.matchAll(/([-+]?\s*[\d.]+(?:e-?\d+)?)(%|px)/g)].reduce(
      (sum, [, n, unit]) =>
        sum + Number(n!.replace(/\s/g, "")) * (unit === "%" ? whole / 100 : 1),
      0,
    );
  const [top, right = top, bottom = top, left = right] = lengths as [string];
  const within = (at: number, whole: number) =>
    Math.min(Math.max(at, 0), whole);
  const x1 = within(px(left, box.width), box.width);
  const x2 = within(box.width - px(right, box.width), box.width);
  const y1 = within(px(top, box.height), box.height);
  const y2 = within(box.height - px(bottom, box.height), box.height);
  return { x: box.x + x1, y: box.y + y1, width: x2 - x1, height: y2 - y1 };
}

/** `el` shows nothing, but for a line along its edge that faces its trigger,
    which it was placed on the `side` of. */
async function expectRolledUp(el: HTMLElement, side: Side) {
  const { x, y, width, height } = boxOf(el);
  await expect(el).toHaveAttribute("data-placement", side);
  await expect(Number(getComputedStyle(el).opacity)).toBeCloseTo(0, 2);
  await expectSameBox(
    shownOf(el),
    {
      bottom: { x, y, width, height: 0 },
      top: { x, y: y + height, width, height: 0 },
      right: { x, y, width: 0, height },
      left: { x: x + width, y, width: 0, height },
    }[side],
  );
}

/** Opens and closes one pop-up: it starts and ends rolled up on the edge that
    faces `trigger`, takes the two times, and is whole in between. */
async function expectUnrolls(
  open: () => Promise<unknown>,
  trigger: Element,
  side: Side,
) {
  let held = hold();
  try {
    await open();
    const popUp = await find(POP_UP);
    await expect(await timeOf(popUp)).toBe(token("short-4"));
    held.at(0);
    await expectRolledUp(popUp, side);
    const [a, b] = [boxOf(popUp), boxOf(trigger)];
    const gap = {
      bottom: a.y - (b.y + b.height),
      top: b.y - (a.y + a.height),
      right: a.x - (b.x + b.width),
      left: b.x - (a.x + a.width),
    }[side];
    await expect(gap).toBeGreaterThan(-1);
    await expect(gap).toBeLessThan(9);
    held.release();
    await expectSameBox(shownOf(popUp), boxOf(popUp));

    held = hold();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(popUp).toHaveAttribute("data-exiting"));
    await expect(await timeOf(popUp)).toBe(token("short-3"));
    held.at("end");
    await expectRolledUp(popUp, side);
  } finally {
    held.release();
  }
  await popUpGone();
}

const noop = () => undefined;

/** Every pop-up of the kit that opens beside a control, but ContextMenu. */
function PopUps() {
  return (
    <>
      <Menu
        triggerButton={<Button variant="outlined">Actions</Button>}
        items={menuItems(noop)}
      />
      <PopoverTrigger>
        <Button variant="outlined">Filters</Button>
        <Popover aria-label="Filters">Only the tables in use.</Popover>
      </PopoverTrigger>
      <PreviewTrigger delay={0} closeDelay={0}>
        <Button variant="text">Table 4</Button>
        <PreviewCard aria-label="Table 4">Four seats, by the bar.</PreviewCard>
      </PreviewTrigger>
      <ColorPicker label="Colour" defaultValue="#336699" />
      <Select label="Room" className="w-40">
        <SelectItem id="bar" label="Bar" />
        <SelectItem id="terrace" label="Terrace" />
      </Select>
      <ComboBox label="Server" className="w-40">
        <ComboBoxItem id="ada" label="Ada" />
        <ComboBoxItem id="grace" label="Grace" />
      </ComboBox>
      <PhoneField label="Phone" defaultCountry="FR" className="w-40" />
      <DatePicker
        label="Date"
        className="w-40"
        defaultValue={new CalendarDate(2026, 6, 15)}
      />
    </>
  );
}

/** How each of `PopUps` is opened, and the control it opens beside. */
function popUpsIn(root: HTMLElement) {
  const named = (name: string | RegExp) =>
    within(root).getByRole("button", { name });
  const slot = (name: string) =>
    root.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;
  const pressed = (trigger: HTMLElement, beside = trigger) => ({
    open: press(trigger),
    beside,
  });
  const preview = named("Table 4");
  const server = within(root).getByRole("combobox", { name: "Server" });
  return {
    Menu: pressed(named("Actions")),
    Popover: pressed(named("Filters")),
    PreviewTrigger: {
      // Shown at once for the keyboard's focus.
      open: async () => {
        named("Filters").focus();
        await userEvent.tab();
      },
      beside: preview,
    },
    ColorPicker: pressed(named(/Colour/)),
    Select: pressed(named(/Room/)),
    ComboBox: {
      open: async () => {
        server.focus();
        await userEvent.keyboard("{ArrowDown}");
      },
      beside: slot("combo-box-container"),
    },
    PhoneField: pressed(slot("phone-field-country-trigger")),
    DatePicker: pressed(
      named(/open calendar/i),
      named(/open calendar/i).closest<HTMLElement>('[data-slot="date-picker"]')!,
    ),
  };
}

/** Each pop-up unrolls downwards from the edge that touches its control, in
    200 ms, and rolls back up into it in 150. */
export const PopUpsUnrollFromTheirTrigger: Story = {
  render: () => (
    <div className="flex min-h-[600px] flex-wrap items-start gap-4 p-4">
      <PopUps />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    await document.fonts.ready;
    for (const [name, { open, beside }] of Object.entries(
      popUpsIn(canvasElement),
    ))
      await step(name, () => expectUnrolls(open, beside, "bottom"));
  },
};

/** With no room below, React Aria places each above its control: it unrolls
    upwards then. A menu asked for at a side does so sideways. */
export const FlippedPopUpsUnrollTheOtherWay: Story = {
  render: () => (
    <div className="min-h-[600px]">
      <div className="flex justify-center gap-4 pt-40">
        {(["left", "right"] as const).map((side) => (
          <Menu
            key={side}
            placement={side}
            triggerButton={<Button variant="outlined">To the {side}</Button>}
            items={menuItems(noop)}
          />
        ))}
      </div>
      <div className="fixed inset-x-4 bottom-2 flex flex-wrap items-end gap-4">
        <PopUps />
      </div>
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    await document.fonts.ready;
    for (const [name, { open, beside }] of Object.entries(
      popUpsIn(canvasElement),
    ))
      await step(name, () => expectUnrolls(open, beside, "top"));
    for (const side of ["left", "right"] as const) {
      const trigger = within(canvasElement).getByRole("button", {
        name: `To the ${side}`,
      });
      await step(`Menu, ${side}`, () =>
        expectUnrolls(press(trigger), trigger, side),
      );
    }
  },
};

/** A context menu unrolls from the pointer, up or down, and from under the
    focused element when a key asked for it. It keeps its entries as it goes:
    emptied, it would shrink to a sliver first. */
export const ContextMenuUnrollsFromThePointer: Story = {
  render: () => (
    <div className="min-h-[600px] p-4">
      <ContextMenu aria-label="Table actions" items={menuItems(noop)}>
        <Button variant="outlined">Table 4</Button>
      </ContextMenu>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const table = within(canvasElement).getByRole("button");
    const { left, bottom } = table.getBoundingClientRect();
    const low = window.innerHeight - 40;
    const cases: [{ x: number; y: number }, { x: number; y: number }, Side][] =
      [
        [{ x: left + 9, y: bottom - 9 }, { x: left + 9, y: bottom - 9 }, "bottom"],
        [{ x: left + 9, y: low }, { x: left + 9, y: low }, "top"],
        // The Menu key and Shift+F10 give the event no place.
        [{ x: 0, y: 0 }, { x: left, y: bottom }, "bottom"],
      ];
    for (const [asked, from, side] of cases) {
      let held = hold();
      try {
        await fireEvent.contextMenu(table, {
          clientX: asked.x,
          clientY: asked.y,
        });
        const popUp = await find(POP_UP);
        await expect(await timeOf(popUp)).toBe(token("short-4"));
        held.at(0);
        await expectRolledUp(popUp, side);
        const strip = shownOf(popUp);
        await expect(Math.abs(strip.x - from.x)).toBeLessThan(1);
        await expect(Math.abs(strip.y - from.y)).toBeLessThan(1);
        const rest = boxOf(popUp);
        held.release();

        held = hold();
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(popUp).toHaveAttribute("data-exiting"));
        await expect(await timeOf(popUp)).toBe(token("short-3"));
        held.at("end");
        await expectSameBox(boxOf(popUp), rest);
        await expectRolledUp(popUp, side);
      } finally {
        held.release();
      }
      await popUpGone();
    }
  },
};

const ran = fn();

/** A pop-up on its way out is still drawn, and answers to nothing: Enter
    pressed twice on an item runs it once, and no pop-up takes the pointer. A
    menu asked for again before it has gone takes the keyboard again. */
export const LeavingPopUpsAnswerNothing: Story = {
  render: () => (
    <div className="flex min-h-[300px] items-start gap-4">
      <Menu
        triggerButton={<Button variant="outlined">Actions</Button>}
        items={menuItems(ran)}
      />
      <ContextMenu aria-label="Table actions" items={menuItems(ran)}>
        <Button variant="outlined">Table 4</Button>
      </ContextMenu>
      <PopoverTrigger>
        <Button variant="outlined">Filters</Button>
        <Popover aria-label="Filters">Only the tables in use.</Popover>
      </PopoverTrigger>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const named = (name: string) =>
      within(canvasElement).getByRole("button", { name });
    const table = named("Table 4");
    const cases: [
      HTMLElement,
      () => Promise<unknown>,
      () => Promise<unknown>,
    ][] = [
      [
        named("Actions"),
        enterOn(named("Actions")),
        press(named("Actions")),
      ],
      [
        table,
        async () => {
          table.focus();
          await fireEvent.contextMenu(table, { clientX: 0, clientY: 0 });
        },
        async () => {
          await fireEvent.contextMenu(table, { clientX: 300, clientY: 150 });
          // Asked for elsewhere: it goes there, though it never went away.
          await waitFor(() =>
            expect(boxOf(document.querySelector(POP_UP)!)).toMatchObject({
              x: 300,
              y: 150,
            }),
          );
        },
      ],
    ];
    for (const [trigger, open, reopen] of cases) {
      ran.mockClear();
      await open();
      const item = await arrived(
        screen.findByRole("menuitem", { name: "Delete table" }),
      );
      await waitFor(() => expect(item).toHaveFocus());
      const held = hold();
      try {
        await userEvent.keyboard("{Enter}");
        await waitFor(() =>
          expect(item.closest("[data-exiting]")).toBeInTheDocument(),
        );
        await userEvent.keyboard("{Enter}");
        await expect(ran).toHaveBeenCalledTimes(1);
      } finally {
        held.release();
      }
      await popUpGone();
      await waitFor(() => expect(trigger).toHaveFocus());

      await open();
      const popUp = await arrived(find(POP_UP));
      await waitFor(() =>
        expect(popUp.contains(document.activeElement)).toBe(true),
      );
      const leaving = hold();
      try {
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(popUp).toHaveAttribute("data-exiting"));
        await reopen();
      } finally {
        leaving.release();
      }
      // By a key the first item has it, by the mouse the list itself.
      await waitFor(() =>
        expect(document.activeElement?.closest('[role="menu"]')).not.toBeNull(),
      );
      const first = document.activeElement;
      await userEvent.keyboard("{ArrowDown}");
      await waitFor(() => expect(document.activeElement).not.toBe(first));
      await expect(document.activeElement).toHaveAttribute("role", "menuitem");
      await userEvent.keyboard("{Escape}");
      await popUpGone();
      await waitFor(() => expect(trigger).toHaveFocus());
    }

    await userEvent.click(named("Filters"));
    const popUp = await arrived(find(POP_UP));
    await expect(getComputedStyle(popUp).pointerEvents).not.toBe("none");
    const held = hold();
    try {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(popUp).toHaveAttribute("data-exiting"));
      await expect(getComputedStyle(popUp).pointerEvents).toBe("none");
    } finally {
      held.release();
    }
    await popUpGone();
  },
};

/* ---- the tabs ---------------------------------------------------------- */

const DIRECTIONS = [
  { dir: "ltr", locale: "en-US" },
  { dir: "rtl", locale: "ar" },
] as const;
type Dir = (typeof DIRECTIONS)[number]["dir"];
const VARIANTS = ["primary", "secondary"] as const;

/** Three tabs with labels of three widths over panels of three heights, which
    are written in another order than the tabs. */
function ThreeTabs({ variant }: { variant: (typeof VARIANTS)[number] }) {
  return (
    <Tabs variant={variant}>
      <TabList aria-label={`Orders, ${variant}`} isScrollable={variant === "secondary"}>
        <Tab id="day">Day</Tab>
        <Tab id="week">The whole week</Tab>
        <Tab id="month">This month</Tab>
      </TabList>
      <TabPanel id="month">
        <p className="h-10">310 orders</p>
      </TabPanel>
      <TabPanel id="day">
        <p className="h-24">42 orders</p>
      </TabPanel>
      <TabPanel id="week">
        <p className="h-16">96 orders</p>
      </TabPanel>
    </Tabs>
  );
}

function TabsBothWays() {
  return (
    <div className="flex flex-col gap-6">
      {DIRECTIONS.map(({ dir, locale }) => (
        <I18nProvider key={dir} locale={locale}>
          <div dir={dir} data-testid={dir}>
            {VARIANTS.map((variant) => (
              <div key={variant} data-testid={`${dir} ${variant}`}>
                <ThreeTabs variant={variant} />
                <p className="text-on-surface">Below the tabs</p>
              </div>
            ))}
          </div>
        </I18nProvider>
      ))}
    </div>
  );
}

/** One of the sets above, and what is read of it. */
function tabsIn(root: HTMLElement, dir: Dir, variant: string) {
  const set = within(root).getByTestId(`${dir} ${variant}`);
  const one = (selector: string) => set.querySelector<HTMLElement>(selector)!;
  return {
    set,
    tab: (name: string) => within(set).getByRole("tab", { name }),
    selected: () => one('[role="tab"][aria-selected="true"]'),
    /** The selected tab's: the others hold none. */
    indicator: () =>
      one('[aria-selected="true"] [data-slot="tab-indicator"]'),
    leaving: () => one('[data-slot="tab-panel"][data-exiting]'),
    shown: () => one('[data-slot="tab-panel"]:not([data-exiting])'),
    below: () => within(set).getByText("Below the tabs"),
  };
}

/** The transition of one property of `el`, once it runs. */
async function runningOf(el: Element, property: string) {
  const running = () =>
    el
      .getAnimations()
      .find((a) => (a as CSSTransition).transitionProperty === property);
  await waitFor(() => {
    if (!running())
      throw new Error(`${property} does not move: ${el.outerHTML.slice(0, 200)}`);
  });
  return running()!.effect!.getComputedTiming();
}

/** The transition of one property of `el`, by its delay and its time. */
async function timingOf(el: Element, property: string) {
  const { delay, duration } = await runningOf(el, property);
  return { delay, duration: Number(duration) };
}

/** The indicator sets off from under the old tab and ends under the new one,
    by a click and by an arrow key, in both variants and both directions. */
export const TabIndicatorGlides: Story = {
  render: () => <TabsBothWays />,
  play: async ({ canvasElement, step }) => {
    await document.fonts.ready;
    for (const { dir } of DIRECTIONS)
      for (const variant of VARIANTS) {
        const { set, tab, selected, indicator } = tabsIn(canvasElement, dir, variant);
        const glides = async (to: string, go: () => Promise<unknown>) => {
          const from = boxOf(indicator());
          const held = hold();
          try {
            await go();
            await waitFor(() => expect(selected()).toBe(tab(to)));
            await timeOf(indicator());
            held.at(0);
            await expectSameBox(boxOf(indicator()), from);
            await expect(await timeOf(indicator())).toBe(token("medium-1"));
            held.at("end");
            // As wide as the label, or as the whole tab.
            const under = boxOf(
              variant === "primary" ? indicator().parentElement! : tab(to),
            );
            const { x, width } = boxOf(indicator());
            await expectSameBox({ ...under, x, width }, under);
          } finally {
            held.release();
          }
          await expect(
            set.querySelectorAll('[data-slot="tab-indicator"]'),
          ).toHaveLength(1);
        };
        await step(`${dir}, ${variant}`, async () => {
          await glides("This month", press(tab("This month")));
          const back = dir === "ltr" ? "{ArrowLeft}" : "{ArrowRight}";
          await glides("The whole week", () => userEvent.keyboard(back));
          await glides("Day", () => userEvent.keyboard(back));
        });
      }
  },
};

/** The old content leaves against the way the person went, and the new one
    comes from that way once it has gone. What is there from the start does
    not play. */
export const TabContentSlidesTheWayTheyWent: Story = {
  render: function Render() {
    const [isShown, setIsShown] = useState(false);
    return (
      <div className="flex flex-col items-start gap-4">
        <Button onPress={() => setIsShown(true)}>Show the orders</Button>
        {isShown ? <TabsBothWays /> : null}
      </div>
    );
  },
  play: async ({ canvasElement, step }) => {
    await step("nothing plays on first render", async () => {
      const moved: string[] = [];
      const note = (event: TransitionEvent) => {
        const el = event.target as Element;
        if (el.closest('[data-slot="tabs"]'))
          moved.push(`${el.getAttribute("data-slot")} ${event.propertyName}`);
      };
      document.addEventListener("transitionrun", note, true);
      const held = hold();
      try {
        await userEvent.click(within(canvasElement).getByRole("button"));
        await find('[data-slot="tab-panel"]');
        for (let frame = 0; frame < 3; frame++)
          await new Promise((next) => requestAnimationFrame(next));
        await expect(moved).toEqual([]);
      } finally {
        held.release();
        document.removeEventListener("transitionrun", note, true);
      }
    });

    for (const { dir } of DIRECTIONS)
      await step(dir, async () => {
        const { tab, leaving, shown } = tabsIn(canvasElement, dir, "primary");
        for (const [to, way] of [
          ["This month", "forward"],
          ["The whole week", "back"],
        ] as const) {
          const { x } = boxOf(shown());
          // Where the content of the tabs further on comes from.
          const ahead = (way === "forward" ? 12 : -12) * (dir === "ltr" ? 1 : -1);
          const held = hold();
          try {
            await userEvent.click(tab(to));
            await waitFor(() => expect(leaving()).not.toBeNull());
            await expect(await timingOf(leaving(), "translate")).toEqual({
              delay: 0,
              duration: token("short-2"),
            });
            await expect(await timingOf(shown(), "translate")).toEqual({
              delay: token("short-2"),
              duration: token("short-4"),
            });
            const read = () =>
              [leaving(), shown()].map((panel) => ({
                // Never a negative zero.
                x: Math.round(boxOf(panel).x - x) + 0,
                opacity: Math.round(Number(getComputedStyle(panel).opacity)),
              }));
            held.at(0);
            await expect(read()).toEqual([
              { x: 0, opacity: 1 },
              { x: ahead, opacity: 0 },
            ]);
            held.at("end");
            await expect(read()).toEqual([
              { x: -ahead, opacity: 0 },
              { x: 0, opacity: 1 },
            ]);
          } finally {
            held.release();
          }
          await waitFor(() => expect(leaving()).toBeNull());
        }
      });
  },
};

/** Both contents are on the page for a moment: the old one keeps its place,
    whatever the order they are written in, and what is below the tabs stands
    from the first frame where it will stay. */
export const NothingBelowTheTabsJumps: Story = {
  render: () => <TabsBothWays />,
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const { tab, leaving, shown, below } = tabsIn(canvasElement, "ltr", "primary");
    for (const to of ["This month", "The whole week", "Day"]) {
      const old = boxOf(shown());
      const held = hold();
      let first: Box;
      try {
        await userEvent.click(tab(to));
        await waitFor(() => expect(leaving()).not.toBeNull());
        await timeOf(leaving());
        held.at(0);
        first = boxOf(below());
        await expectSameBox(boxOf(leaving()), old);
        held.at("end");
        await expectSameBox(boxOf(below()), first);
        await expectSameBox({ ...boxOf(leaving()), x: old.x }, old);
      } finally {
        held.release();
      }
      await waitFor(() => expect(leaving()).toBeNull());
      await expectSameBox(boxOf(below()), first);
      await expect(first.y).toBeCloseTo(boxOf(shown()).y + shown().offsetHeight, 0);
    }
    // Gone back to at once, a content is in the flow again.
    const { y } = boxOf(below());
    const held = hold();
    try {
      await userEvent.click(tab("This month"));
      await waitFor(() => expect(leaving()).not.toBeNull());
      await userEvent.click(tab("Day"));
    } finally {
      held.release();
    }
    await waitFor(() => expect(leaving()).toBeNull());
    await expect(getComputedStyle(shown()).position).not.toBe("absolute");
    await expect(boxOf(below()).y).toBeCloseTo(y, 0);
  },
};

/** The panels leave the page around them alone, and take nothing from their
    caller: flush with a box that scrolls, a slide gives it nothing to scroll;
    a panel as wide as its text does not wrap as it leaves; and one gone back
    to at once has the inline style it was given. */
export const SlidingPanelsKeepTheirBox: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-6 text-on-surface">
      {DIRECTIONS.map(({ dir, locale }) => (
        <I18nProvider key={dir} locale={locale}>
          <div dir={dir} data-testid={`${dir} box`} className="w-80 overflow-auto">
            <ThreeTabs variant="primary" />
          </div>
        </I18nProvider>
      ))}
      <div data-testid="fit" className="w-fit">
        <Tabs>
          <TabList aria-label="Notes">
            <Tab id="long">Long</Tab>
            <Tab id="short">Short</Tab>
          </TabList>
          {/* Widths apart by less than a pixel: some round down. */}
          <TabPanel id="long" style={{ height: 100, marginTop: 8 }}>
            {[0, 0.2, 0.4, 0.6, 0.8].map((extra) => (
              <p key={extra} style={{ letterSpacing: `${extra / 40}px` }} className="w-fit">
                Forty-two orders since this morning, none of them late
              </p>
            ))}
          </TabPanel>
          <TabPanel id="short">None</TabPanel>
        </Tabs>
      </div>
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    await document.fonts.ready;
    const canvas = within(canvasElement);
    for (const { dir } of DIRECTIONS)
      await step(`nothing to scroll, ${dir}`, async () => {
        const box = canvas.getByTestId(`${dir} box`);
        // Forward to the shorter content, then back to the taller.
        for (const to of ["This month", "Day"]) {
          const held = hold();
          try {
            await userEvent.click(within(box).getByRole("tab", { name: to }));
            const leaving = await waitFor(() => {
              const el = box.querySelector("[data-slot=tab-panel][data-exiting]");
              if (!el) throw new Error("no panel leaves");
              return el;
            });
            await timeOf(leaving);
            const { duration: goes } = await timingOf(leaving, "translate");
            for (const time of [0, goes / 2, goes, goes * 1.5, goes * 2.5, "end"] as const) {
              held.at(time);
              await expect({ time, wide: box.scrollWidth }).toEqual({ time, wide: box.clientWidth });
            }
          } finally {
            held.release();
          }
          await waitFor(() =>
            expect(box.querySelector("[data-exiting]")).toBeNull(),
          );
          // At rest nothing is cut: a ring or a shadow may reach out.
          await waitFor(() =>
            expect(
              getComputedStyle(box.querySelector("[data-slot=tabs]")!).overflowX,
            ).toBe("visible"),
          );
        }
      });

    const fit = canvas.getByTestId("fit");
    const long = fit.querySelector<HTMLElement>("[data-slot=tab-panel]")!;
    const lines = [...long.querySelectorAll("p")];
    const given = long.style.cssText;
    // Each length of text in turn sets the width.
    for (const line of lines)
      await step(`no wrap at ${boxOf(line).width} px`, async () => {
        for (const other of lines) other.hidden = other !== line;
        const { height } = boxOf(line);
        const width = parseFloat(getComputedStyle(long).width);
        const held = hold();
        try {
          await userEvent.click(within(fit).getByRole("tab", { name: "Short" }));
          await waitFor(() => expect(long).toHaveAttribute("data-exiting"));
          await expect(getComputedStyle(long).position).toBe("absolute");
          await expect(boxOf(line).height).toBe(height);
          await expect(parseFloat(getComputedStyle(long).width)).toBeCloseTo(width, 1);
          await userEvent.click(within(fit).getByRole("tab", { name: "Long" }));
          await waitFor(() => expect(long).not.toHaveAttribute("data-exiting"));
        } finally {
          held.release();
        }
        await expect(long.isConnected).toBe(true);
        await expect(long.style.cssText).toBe(given);
      });
    for (const line of lines) line.hidden = false;
  },
};

/* ---- the calendar ------------------------------------------------------ */

const DATE_BUTTONS = { next: "Next month", previous: "Previous month" } as const;

/** One date picker a direction. A docked one is asked for right to left: its
    popover takes `dir` from the locale, and a modal does not. */
function PickersBothWays({ value }: { value: CalendarDate }) {
  return (
    <div className="flex flex-col items-start gap-6">
      {DIRECTIONS.map(({ dir, locale }) => (
        <I18nProvider key={dir} locale={locale}>
          <div dir={dir} data-testid={dir}>
            <DatePicker label="Date" className="w-80" defaultValue={value} />
          </div>
        </I18nProvider>
      ))}
    </div>
  );
}

/** Opens the date picker in `root`, and gives its dialog at rest. */
async function openPicker(root: HTMLElement) {
  await userEvent.click(
    within(root).getByRole("button", { name: /open calendar/i }),
  );
  return arrived(screen.findByRole("dialog"));
}

/** What is read of an open calendar. */
function calendarIn(dialog: HTMLElement) {
  const one = (selector: string) => dialog.querySelector<HTMLElement>(selector)!;
  const DAYS = '[data-slot="date-picker-days"]';
  const VIEW = '[data-slot="date-picker-stage"] > [data-slot="date-picker-view"]';
  const LEAVING = '[data-slot="date-picker-leaving"]';
  return {
    button: (name: string | RegExp) => within(dialog).getByRole("button", { name }),
    /** The one grid a screen reader meets: it is named by its month. */
    grid: () => within(dialog).getByRole("grid"),
    view: () => one(VIEW),
    days: () => one(`${VIEW} ${DAYS}`),
    weekdays: () => one(`${VIEW} thead`),
    /** The box of what leaves, and the copies in it. */
    leaving: () => one(LEAVING),
    copies: () => [...one(LEAVING).children] as HTMLElement[],
    leavingDays: () => one(`${LEAVING} ${DAYS}`),
  };
}

/** A full date as a day's name holds it. */
const dayName = (locale: string, date: CalendarDate) =>
  new Intl.DateTimeFormat(locale, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(date.toDate("UTC"));

const focusIsOn = (locale: string, date: CalendarDate) =>
  waitFor(() =>
    expect(document.activeElement?.getAttribute("aria-label")).toContain(
      dayName(locale, date),
    ),
  );

/** The page with every transition stopped, as reduced motion draws it. */
async function drawnAtOnce(run: () => Promise<void>) {
  const still = document.createElement("style");
  still.textContent = "*, *::before { transition: none !important }";
  document.head.append(still);
  try {
    await run();
  } finally {
    still.remove();
  }
}

/** The old days leave against the way the person went, and the new ones come
    from that way once they have gone. What leaves is a picture: no reader and
    no key finds it, and it goes. */
export const MonthsSlideTheWayTheyWent: Story = {
  render: () => <PickersBothWays value={new CalendarDate(2026, 6, 15)} />,
  play: async ({ canvasElement, step }) => {
    await document.fonts.ready;
    for (const { dir, locale } of DIRECTIONS) {
      const moved: string[] = [];
      const note = ({ target, propertyName }: TransitionEvent) => {
        const slot = (target as Element).getAttribute("data-slot");
        if (slot === "date-picker-days" || slot === "date-picker-view")
          moved.push(`${slot} ${propertyName}`);
      };
      document.addEventListener("transitionrun", note, true);
      const dialog = await openPicker(within(canvasElement).getByTestId(dir));
      document.removeEventListener("transitionrun", note, true);
      const { button, grid, days, weekdays, leaving, copies, leavingDays } =
        calendarIn(dialog);

      await step(`${dir}: nothing plays as it opens`, () =>
        expect(moved).toEqual([]),
      );

      for (const [way, month] of [
        ["next", 7],
        ["previous", 6],
      ] as const)
        await step(`${dir}: ${way}`, async () => {
          const { x } = boxOf(days());
          const row = boxOf(weekdays());
          // Where the days of the months further on come from.
          const ahead = (way === "next" ? 12 : -12) * (dir === "ltr" ? 1 : -1);
          const held = hold();
          try {
            await userEvent.click(button(DATE_BUTTONS[way]));
            await waitFor(() => expect(leavingDays()).not.toBeNull());
            await expect(await timingOf(leavingDays(), "translate")).toEqual({
              delay: 0,
              duration: token("short-2"),
            });
            await expect(await timingOf(days(), "translate")).toEqual({
              delay: token("short-2"),
              duration: token("short-4"),
            });
            const read = () =>
              [leavingDays(), days()].map((body) => ({
                // Never a negative zero.
                x: Math.round(boxOf(body).x - x) + 0,
                opacity: Math.round(Number(getComputedStyle(body).opacity)),
              }));
            held.at(0);
            await expect(read()).toEqual([
              { x: 0, opacity: 1 },
              { x: ahead, opacity: 0 },
            ]);
            // Its rows lie where they were, under the weekdays.
            await expect(boxOf(leavingDays()).y).toBeCloseTo(boxOf(days()).y, 0);
            await expectSameBox(boxOf(weekdays()), row);
            held.at("end");
            await expect(read()).toEqual([
              { x: -ahead, opacity: 0 },
              { x: 0, opacity: 1 },
            ]);
            await expectSameBox(boxOf(weekdays()), row);

            // `getByRole` refuses a second grid.
            await expect(grid()).toHaveAccessibleName(
              new RegExp(
                new Intl.DateTimeFormat(locale, { month: "long" }).format(
                  new Date(Date.UTC(2026, month - 1, 15)),
                ),
              ),
            );
            await expect(leaving().inert).toBe(true);
            await expect(leaving()).toHaveAttribute("aria-hidden", "true");
            await expect(leaving().querySelector("[id], [tabindex]")).toBeNull();
          } finally {
            held.release();
          }
          await waitFor(() => expect(copies()).toEqual([]));
        });

      await step(`${dir}: drawn at once, a quick run leaves nothing`, () =>
        drawnAtOnce(async () => {
          for (const way of ["next", "next", "next", "previous", "previous", "previous"] as const) {
            await userEvent.click(button(DATE_BUTTONS[way]));
            await expect(copies()).toEqual([]);
            await expect(getComputedStyle(days()).opacity).toBe("1");
          }
        }),
      );

      // The last one stays open, for the checks that follow a `play`.
      if (dir === "ltr") {
        await userEvent.keyboard("{Escape}");
        await gone();
      }
    }
  },
};

/** Another view of the calendar fades in once the old one has faded out, and
    slides nowhere: the modal's year grid, and the docked menus. */
export const YearGridSwapsIn: Story = {
  render: () => (
    <I18nProvider locale="en-US">
      <div className="flex flex-col items-start gap-6">
        {(["docked", "modal"] as const).map((layout) => (
          <div key={layout} data-testid={layout}>
            <DatePicker
              label={`Date, ${layout}`}
              layout={layout}
              className="w-80"
              defaultValue={new CalendarDate(2026, 6, 15)}
            />
          </div>
        ))}
      </div>
    </I18nProvider>
  ),
  play: async ({ canvasElement, step }) => {
    /** Goes to another view, and reads that both only fade. `during` reads
        what leaves. */
    const fades = async (
      { view, copies }: ReturnType<typeof calendarIn>,
      go: () => Promise<unknown>,
      during: (copy: HTMLElement) => Promise<void> = async () => undefined,
    ) => {
      const held = hold();
      try {
        await go();
        await waitFor(() => expect(copies()).toHaveLength(1));
        const copy = copies()[0]!;
        await expect(await timingOf(copy, "opacity")).toEqual({
          delay: 0,
          duration: token("short-2"),
        });
        await expect(await timingOf(view(), "opacity")).toEqual({
          delay: token("short-2"),
          duration: token("short-4"),
        });
        const read = () =>
          [copy, view()].map((el) =>
            Math.round(Number(getComputedStyle(el).opacity)),
          );
        held.at(0);
        await expect(read()).toEqual([1, 0]);
        held.at("end");
        await expect(read()).toEqual([0, 1]);
        // Neither the view nor the days in it slide.
        for (const el of [copy, view()])
          await expect(
            el
              .getAnimations({ subtree: true })
              .map((a) => (a as CSSTransition).transitionProperty)
              .filter((property) => property === "translate"),
          ).toEqual([]);
        await during(copy);
      } finally {
        held.release();
      }
      await waitFor(() => expect(copies()).toEqual([]));
    };

    for (const [menu, option] of [
      [/^choose month/i, "September"],
      [/^choose year/i, "2028"],
    ] as const)
      await step(`docked, ${option}`, async () => {
        const dialog = await openPicker(within(canvasElement).getByTestId("docked"));
        const calendar = calendarIn(dialog);
        await fades(calendar, press(calendar.button(menu)));
        await fades(calendar, () =>
          userEvent.click(within(dialog).getByRole("option", { name: option })),
        );
        await expect(calendar.grid()).toHaveAccessibleName(new RegExp(option));
        await userEvent.keyboard("{Escape}");
        await gone();
      });

    await step("modal", async () => {
      const dialog = await openPicker(within(canvasElement).getByTestId("modal"));
      const calendar = calendarIn(dialog);
      await fades(calendar, press(calendar.button(/^choose year/i)));
      const year = (name: string) => within(dialog).getByRole("option", { name });
      await waitFor(() => expect(year("2026")).toHaveFocus());

      const list = within(dialog).getByRole("listbox");
      year("2060").scrollIntoView({ block: "center" });
      const { scrollTop } = list;
      await expect(scrollTop).toBeGreaterThan(0);
      await fades(calendar, press(year("2060")), async (copy) => {
        await expect(copy.querySelector('[role="listbox"]')!.scrollTop).toBe(
          scrollTop,
        );
      });
      await focusIsOn("en-US", new CalendarDate(2060, 6, 15));
      await expect(calendar.grid()).toHaveAccessibleName(/June 2060/);
    });
  },
};

/** A press that comes before the new month is seen copies nothing: the first
    month goes on leaving, and the last one asked for comes. */
export const QuickPressesEndOnTheRightMonth: Story = {
  render: () => (
    <I18nProvider locale="en-US">
      <DatePicker
        label="Date"
        className="w-80"
        defaultValue={new CalendarDate(2026, 6, 15)}
      />
    </I18nProvider>
  ),
  play: async ({ canvasElement, step }) => {
    const { button, grid, days, copies } = calendarIn(
      await openPicker(canvasElement),
    );
    const go = (way: keyof typeof DATE_BUTTONS) =>
      userEvent.click(button(DATE_BUTTONS[way]));
    const leaves = async (month: string) => {
      await expect(copies()).toHaveLength(1);
      await expect(
        copies()[0]!.querySelector(`[aria-label*="${month} 15, 2026"]`),
      ).not.toBeNull();
    };
    const settled = async (month: RegExp) => {
      await waitFor(() => expect(copies()).toEqual([]));
      await waitFor(() => expect(getComputedStyle(days()).opacity).toBe("1"));
      await expect(grid()).toHaveAccessibleName(month);
    };
    const { x } = boxOf(days());

    await step("three presses, one month leaves", async () => {
      const held = hold();
      try {
        await go("next");
        await timingOf(days(), "translate");
        const [first] = copies();
        await go("next");
        await go("next");
        await leaves("June");
        await expect(copies()[0]).toBe(first);
        await expect(grid()).toHaveAccessibleName(/September 2026/);
      } finally {
        held.release();
      }
      await settled(/September 2026/);
    });

    await step("there and back, it comes from the other side", async () => {
      const held = hold();
      try {
        await go("next");
        await timingOf(days(), "translate");
        held.at(0);
        await expect(Math.round(boxOf(days()).x - x)).toBe(12);
        await go("previous");
        await timingOf(days(), "translate");
        held.at(0);
        await expect(Math.round(boxOf(days()).x - x)).toBe(-12);
        await leaves("September");
      } finally {
        held.release();
      }
      await settled(/September 2026/);
    });

    await step("five in a row, nothing held", async () => {
      for (let i = 0; i < 5; i++) await go("previous");
      await settled(/April 2026/);
    });
  },
};

/** The arrow keys and Page Down take the focus into another month: it is on
    that day while the days slide, and stays there. */
export const FocusCrossesMonths: Story = {
  render: () => <PickersBothWays value={new CalendarDate(2026, 6, 30)} />,
  play: async ({ canvasElement, step }) => {
    for (const { dir, locale } of DIRECTIONS)
      await step(dir, async () => {
        const dialog = await openPicker(within(canvasElement).getByTestId(dir));
        const { grid, copies } = calendarIn(dialog);
        const kept = grid();
        const [onward, back] =
          dir === "ltr"
            ? ["{ArrowRight}", "{ArrowLeft}"]
            : ["{ArrowLeft}", "{ArrowRight}"];
        await focusIsOn(locale, new CalendarDate(2026, 6, 30));
        for (const [key, day] of [
          [onward, new CalendarDate(2026, 7, 1)],
          [back, new CalendarDate(2026, 6, 30)],
          ["{PageDown}", new CalendarDate(2026, 7, 30)],
        ] as const) {
          const held = hold();
          try {
            await userEvent.keyboard(key);
            await waitFor(() => expect(copies()).toHaveLength(1));
            await focusIsOn(locale, day);
            // A new grid would drop the focus, then take it again.
            await expect(grid()).toBe(kept);
          } finally {
            held.release();
          }
          await waitFor(() => expect(copies()).toEqual([]));
          await focusIsOn(locale, day);
        }
        if (dir === "ltr") {
          await userEvent.keyboard("{Escape}");
          await gone();
        }
      });
  },
};

/* ---- the press --------------------------------------------------------- */

const fired = fn();
const DIP = "0.97";

/** Every kind of control that dips, by a name for the test. */
function DippingControls() {
  const on = (name: string) => () => void fired(name);
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-8">
        <Button size="xsmall" onPress={on("Button, xsmall")}>Button, xsmall</Button>
        <Button variant="outlined" onPress={on("Button, outlined")}>Button, outlined</Button>
        <Button size="medium" onPress={on("Button, medium")}>Button, medium</Button>
        <Button size="large" variant="outlined" onPress={on("Button, large")}>Button, large</Button>
        <Button variant="fab" icon={Plus} aria-label="FAB" onPress={on("FAB")} />
        <Button variant="fab" size="small" icon={Plus} onPress={on("Extended FAB")}>Extended FAB</Button>
        <IconButton icon={Plus} aria-label="IconButton" onPress={on("IconButton")} />
        <IconButton icon={Plus} size="large" variant="outlined" aria-label="IconButton, large" onPress={on("IconButton, large")} />
        <Chip onPress={on("Chip, assist")}>Chip, assist</Chip>
        <Chip variant="filter" onPress={on("Chip, filter")}>Chip, filter</Chip>
        <Chip variant="filter" isSelected onPress={on("Chip, selected")}>Chip, selected</Chip>
        <Chip variant="input" onPress={on("Chip, input")}>Chip, input</Chip>
        <Chip variant="input" onPress={on("Chip, two buttons")} onRemove={on("Remove Chip, two buttons")}>Chip, two buttons</Chip>
        <SplitButton
          menuLabel="More"
          items={[{ id: "rename", label: "Rename" }]}
          onPress={on("SplitButton")}
          onOpenChange={on("More")}
        >
          SplitButton
        </SplitButton>
      </div>
      <Button size="medium" className="w-full" onPress={on("Button, wide")}>Button, wide</Button>
      <ButtonGroup variant="connected" selectionMode="single" aria-label="Side">
        <IconButton isToggle id="a" variant="outlined" icon={Plus} aria-label="Connected, first" onPress={on("Connected, first")} />
        <IconButton isToggle id="b" variant="outlined" icon={Plus} aria-label="Connected, last" onPress={on("Connected, last")} />
      </ButtonGroup>
      <SegmentedButton aria-label="Sort by">
        <Segment id="a" onPress={on("Segment, first")}>Segment, first</Segment>
        <Segment id="b" onPress={on("Segment, last")}>Segment, last</Segment>
      </SegmentedButton>
      <FabMenu
        isOpen
        aria-label="FabMenu"
        icon={Plus}
        onOpenChange={on("FabMenu")}
        items={[{ id: "item", label: "FabMenu item", onAction: on("FabMenu item") }]}
      />
    </div>
  );
}

type Point = { x: number; y: number };
const at = ({ x, y }: Point) => document.elementFromPoint(x, y);

/** The outermost whole pixels, where a mouse is, of what answers for `control`
    at rest: its own box, or the target its `::before` draws around it. */
function edgesOf(control: HTMLElement): Record<string, Point> {
  const box = boxOf(control);
  const centre = centreOf(box);
  const before = getComputedStyle(control, "::before");
  const half = (side: "width" | "height") =>
    Math.max(box[side], parseFloat(before[side]) || 0) / 2;
  const [x, y] = [Math.round(centre.x), Math.round(centre.y)];
  /** The first pixel that answers, inwards from the edge at `edge`. */
  const first = (edge: number, step: 1 | -1, point: (at: number) => Point) => {
    const start = step > 0 ? Math.ceil(edge) : Math.ceil(edge) - 1;
    // A neighbour's own target may cover this one's edge.
    for (let d = start; Math.abs(d - start) < 9; d += step)
      if (control.contains(at(point(d)))) return point(d);
    throw new Error(`nothing answers near the edge of ${control.outerHTML.slice(0, 200)}`);
  };
  return {
    left: first(centre.x - half("width"), 1, (x) => ({ x, y })),
    right: first(centre.x + half("width"), -1, (x) => ({ x, y })),
    top: first(centre.y - half("height"), 1, (y) => ({ x, y })),
    bottom: first(centre.y + half("height"), -1, (y) => ({ x, y })),
  };
}

/** A mouse whose button is held between two calls. */
function mouse() {
  const user = userEvent.setup();
  const act = (keys: string) => (target: Element, { x, y }: Point) =>
    user.pointer({ keys, target, coords: { clientX: x, clientY: y } });
  return { down: act("[MouseLeft>]"), up: act("[/MouseLeft]") };
}

/** A control that shrinks slips from under a pointer at its edge. Pressed
    there, each kind of control still has the pointer on it at every moment of
    the dip, and answers once when it is let go. */
export const PressAtTheEdgeFires: Story = {
  render: () => <DippingControls />,
  play: async ({ canvasElement, step }) => {
    await document.fonts.ready;
    const { down, up } = mouse();
    const controls = [
      ...canvasElement.querySelectorAll<HTMLElement>("button"),
    ];
    await expect(controls.length).toBeGreaterThan(20);
    for (const control of controls) {
      const name =
        control.getAttribute("aria-label") === "Remove"
          ? "Remove Chip, two buttons"
          : (control.getAttribute("aria-label") ?? control.textContent);
      await step(name, async () => {
        control.scrollIntoView({ block: "center" });
        for (const [edge, point] of Object.entries(edgesOf(control))) {
          fired.mockClear();
          const where = `${name}, ${edge}`;
          const held = hold();
          try {
            await down(at(point)!, point);
            const { duration } = await timingOf(control, "scale");
            await expect(duration).toBe(token("short-2"));
            held.at("end");
            await expect(Number(getComputedStyle(control).scale)).toBeCloseTo(Number(DIP), 3);
            // The trailing half of a split button opens its menu as it goes
            // down: the press is taken, and the menu's layer is over it.
            if (name === "More") {
              await expect(fired.mock.calls).toEqual([[name]]);
              held.release();
              await up(control, point);
              await userEvent.keyboard("{Escape}");
              await popUpGone();
              continue;
            }
            for (const time of [0, duration / 2, "end"] as const) {
              held.at(time);
              await expect({ where, time, holds: control.contains(at(point)) }).toEqual({
                where,
                time,
                holds: true,
              });
            }
            await up(at(point)!, point);
            await expect(fired.mock.calls.filter(([by]) => by === name)).toEqual([[name]]);
          } finally {
            held.release();
          }
          await waitFor(() => expect(getComputedStyle(control).scale).toBe("none"));
        }
      });
    }
  },
};

/** The area that keeps the press is no larger than the control was at rest: a
    button flush with a box that scrolls gives it nothing to scroll. */
export const PressAddsNoScrollbar: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {(["small", "medium"] as const).map((size) => (
        <div key={size} data-testid={size} className="h-16 w-80 overflow-auto">
          <div className="flex h-16 items-end">
            <Button size={size} variant="outlined" className="w-full" onPress={noop}>
              Whole width, {size}
            </Button>
          </div>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const { down, up } = mouse();
    for (const size of ["small", "medium"]) {
      const box = within(canvasElement).getByTestId(size);
      const button = within(box).getByRole("button");
      const extent = () => [box.scrollWidth, box.scrollHeight];
      const rest = extent();
      const held = hold();
      try {
        await down(button, centreOf(boxOf(button)));
        const { duration } = await timingOf(button, "scale");
        for (const time of [0, duration / 2, "end"] as const) {
          held.at(time);
          await expect({ time, extent: extent() }).toEqual({ time, extent: rest });
        }
        await up(button, centreOf(boxOf(button)));
      } finally {
        held.release();
      }
    }
  },
};

/* ---- the bounce -------------------------------------------------------- */

/** Material's corners, curve and time, whatever the preset: Editorial's
    corners are nearly equal and its curve is flat, so nothing would show.
    The curve is a hair off Material's, so that a part which writes the curve
    itself, and not the theme's token, is told apart. */
const MATERIAL = {
  "--md-sys-shape-corner-extra-small": "4px",
  "--md-sys-shape-corner-small": "8px",
  "--md-sys-shape-corner-medium": "12px",
  "--md-sys-shape-corner-large": "16px",
  "--md-sys-shape-corner-large-increased": "20px",
  "--md-sys-shape-corner-extra-large": "28px",
  "--md-sys-shape-corner-full": "9999px",
  "--md-sys-motion-easing-expressive-fast-spatial":
    "cubic-bezier(0.42, 1.66, 0.21, 0.9)",
  "--md3-duration-medium-3": "350ms",
} as React.CSSProperties;

const InMaterial = ({ children }: { children: ReactNode }) => (
  <div style={MATERIAL} className="flex flex-col items-start gap-6">
    {children}
  </div>
);

/** When the bounce is furthest past its end, by about 9 % of the way. */
const PEAK_MS = 135;
const px = (el: Element, property: string) =>
  parseFloat(getComputedStyle(el).getPropertyValue(property));
/** Once `el` moves no more. */
const still = (el: Element) =>
  waitFor(() => expect(el.getAnimations()).toHaveLength(0));

/** `act` moves `property` of `el` to `to` in 350 ms, on the theme's bounce
    curve, and past it on the way.
    `atPeak` looks at the page while it is past. */
async function expectBounce(
  el: Element,
  property: string,
  to: number,
  act: () => Promise<unknown>,
  atPeak?: () => Promise<unknown>,
) {
  await still(el);
  const from = px(el, property);
  const held = hold();
  try {
    await act();
    const { delay, duration, easing } = await runningOf(el, property);
    await expect(delay! + Number(duration)).toBe(350);
    await expect(easing).toBe(
      getComputedStyle(el)
        .getPropertyValue("--md-sys-motion-easing-expressive-fast-spatial")
        .trim(),
    );
    held.at(0);
    await expect(px(el, property)).toBeCloseTo(from, 1);
    held.at(PEAK_MS);
    const peak = px(el, property);
    const past = (peak - to) / (to - from);
    const said = { property, from, to, peak };
    await expect({ ...said, bounces: past > 0.05 && past < 0.12 }).toEqual({
      ...said,
      bounces: true,
    });
    // A radius below 0 is drawn as a square.
    if (property.includes("radius")) await expect(peak).toBeGreaterThan(0);
    await atPeak?.();
    held.at("end");
    await expect(px(el, property)).toBeCloseTo(to, 1);
  } finally {
    held.release();
  }
}

const CORNER = "border-top-left-radius";
const INNER_END = "border-top-right-radius";

/** Presses `control`, asks what `property` does, and lets go. */
async function expectPressBounces(
  control: HTMLElement,
  property: string,
  to: number,
  atPeak?: () => Promise<unknown>,
) {
  const { down, up } = mouse();
  const centre = centreOf(boxOf(control));
  await expectBounce(control, property, to, () => down(control, centre), atPeak);
  await up(control, centre);
  await still(control);
}

function CornersThatBounce() {
  const [isSelected, setSelected] = useState(false);
  return (
    <InMaterial>
      <button type="button" onClick={() => setSelected(true)}>Select all</button>
      {(["small", "large"] as const).map((size) => (
        <div key={size} className="flex flex-wrap items-center gap-4">
          <Button size={size}>{`Button, ${size}`}</Button>
          <IconButton size={size} icon={Plus} aria-label={`Icon, ${size}`} />
          <Button isToggle isSelected={isSelected} size={size}>{`Toggle, ${size}`}</Button>
          <IconButton isToggle isSelected={isSelected} size={size} icon={Plus} aria-label={`Icon toggle, ${size}`} />
        </div>
      ))}
    </InMaterial>
  );
}

/** A round button's corners pass the pressed ones and the selected ones, and
    come back. A full corner is written near the button's height: from 9999px
    the whole move would be out of sight, and its bounce below 0. */
export const ButtonCornersBounce: Story = {
  render: () => <CornersThatBounce />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const button = (name: string) => canvas.getByRole("button", { name });
    for (const [size, pressed] of [["small", 8], ["large", 16]] as const)
      for (const kind of ["Button", "Icon"])
        await step(`${kind}, ${size}, pressed`, () =>
          expectPressBounces(button(`${kind}, ${size}`), CORNER, pressed));
    await step("selected", async () => {
      const toggle = button("Toggle, small");
      await expectBounce(toggle, CORNER, 12, () =>
        userEvent.click(button("Select all")), async () => {
        for (const [name, to] of [
          ["Icon toggle, small", 12],
          ["Toggle, large", 28],
          ["Icon toggle, large", 28],
        ] as const) {
          const peak = px(button(name), CORNER);
          await expect(peak).toBeGreaterThan(0);
          await expect(peak).toBeLessThan(to - 1);
        }
      });
    });
  },
};

/** A full corner is still a pill on a button drawn taller than its size, and
    is the theme's where the theme's is smaller. */
export const FullCornersStayFull: Story = {
  render: () => (
    <InMaterial>
      <Button className="h-14">Taller</Button>
      <div
        className="flex gap-4"
        style={{ "--md-sys-shape-corner-full": "2px" } as React.CSSProperties}
      >
        <Button>Nearly square</Button>
        <IconButton icon={Plus} aria-label="Nearly square, icon" />
      </div>
    </InMaterial>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const taller = canvas.getByRole("button", { name: "Taller" });
    await expect(taller.offsetHeight).toBe(56);
    await expect(px(taller, CORNER)).toBeGreaterThanOrEqual(28);
    for (const button of canvas.getAllByRole("button", { name: /^Nearly/ }))
      await expect(px(button, CORNER)).toBe(2);
  },
};

/** A standard group already answers by its width: Material widens the button
    that is pressed, and it does not dip as well. The width bounces, and the
    next button is pushed along with it. */
export const StandardGroupWidensAndDoesNotDip: Story = {
  render: () => (
    <InMaterial>
      <ButtonGroup aria-label="Format">
        <Button>Reply</Button>
        <IconButton icon={Plus} aria-label="Add" />
      </ButtonGroup>
    </InMaterial>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const { down, up } = mouse();
    const buttons = within(canvasElement).getAllByRole("button");
    for (const button of buttons) {
      const { width } = boxOf(button);
      const held = hold();
      try {
        await down(button, centreOf(boxOf(button)));
        await timeOf(button);
        held.at("end");
        await expect(boxOf(button).width).toBeCloseTo(width + 6, 0);
        await expect(getComputedStyle(button).scale).toBe("none");
        await up(button, centreOf(boxOf(button)));
      } finally {
        held.release();
      }
    }
    const [reply, add] = buttons as [HTMLElement, HTMLElement];
    await still(reply);
    const pushed = boxOf(add).x + 6;
    await expectPressBounces(reply, "padding-left", 19, () =>
      expect(boxOf(add).x).toBeGreaterThan(pushed + 0.3));
    await expectPressBounces(add, "width", 46);
  },
};

const SIZES = ["xsmall", "small", "medium", "large", "xlarge"] as const;

/** The corners of a half are drawn as they are written: the two of a side fit
    its height, or the browser would shrink all four, the inner ones to a
    square. */
async function expectCornersFit(el: HTMLElement, inner: string, wanted: number) {
  for (const side of ["left", "right"])
    await expect(
      px(el, `border-top-${side}-radius`) + px(el, `border-bottom-${side}-radius`),
    ).toBeLessThanOrEqual(el.offsetHeight);
  await expect(px(el, inner)).toBe(wanted);
}

/** In a connected group the inner corners bounce, and are seen at rest. */
export const ConnectedCornersBounce: Story = {
  render: () => (
    <InMaterial>
      {SIZES.map((size) => (
        <ButtonGroup key={size} variant="connected" selectionMode="single" size={size} aria-label={size}>
          <Button isToggle id="a">First</Button>
          <IconButton isToggle id="b" icon={Plus} aria-label="Last" />
        </ButtonGroup>
      ))}
    </InMaterial>
  ),
  play: async ({ canvasElement, step }) => {
    const rest = { xsmall: 8, small: 8, medium: 8, large: 16, xlarge: 20 };
    const pressed = { xsmall: 4, small: 4, medium: 4, large: 12, xlarge: 16 };
    for (const size of SIZES)
      await step(size, async () => {
        const group = within(
          within(canvasElement).getByRole("radiogroup", { name: size }),
        );
        const first = group.getByRole("radio", { name: "First" });
        const last = group.getByRole("radio", { name: "Last" });
        await expectCornersFit(first, INNER_END, rest[size]);
        await expectCornersFit(last, CORNER, rest[size]);
        await expectPressBounces(first, INNER_END, pressed[size]);
        await expectPressBounces(last, CORNER, pressed[size]);
      });
  },
};

/** A split button's inner corners bounce under a press, and the trailing
    one's as its menu opens. */
export const SplitCornersBounce: Story = {
  render: () => (
    <InMaterial>
      {SIZES.map((size) => (
        <SplitButton key={size} size={size} menuLabel={`More, ${size}`} items={menuItems(noop)}>
          {`Watch, ${size}`}
        </SplitButton>
      ))}
    </InMaterial>
  ),
  play: async ({ canvasElement, step }) => {
    const rest = { xsmall: 4, small: 4, medium: 4, large: 8, xlarge: 12 };
    const pressed = { xsmall: 8, small: 12, medium: 12, large: 20, xlarge: 20 };
    const button = (name: string) =>
      within(canvasElement).getByRole("button", { name });
    for (const size of SIZES)
      await step(size, async () => {
        const leading = button(`Watch, ${size}`);
        const trailing = button(`More, ${size}`);
        await expectCornersFit(leading, INNER_END, rest[size]);
        await expectCornersFit(trailing, CORNER, rest[size]);
        await expectPressBounces(leading, INNER_END, pressed[size]);
        await expectBounce(trailing, CORNER, trailing.offsetHeight / 2, () =>
          userEvent.click(trailing));
        await userEvent.keyboard("{Escape}");
        await popUpGone();
      });
  },
};

/** The switch's handle bounces as it grows under a press and as it lands, on
    either side, and stays in its track, but by a hair in one case. */
export const SwitchHandleBounces: Story = {
  render: () => (
    <InMaterial>
      <Switch>Plain</Switch>
      <Switch icons>With icons</Switch>
    </InMaterial>
  ),
  play: async ({ canvasElement, step }) => {
    const { down, up } = mouse();
    for (const name of ["Plain", "With icons"])
      await step(name, async () => {
        const root = within(canvasElement)
          .getByRole("switch", { name })
          .closest<HTMLElement>('[data-slot="switch"]')!;
        const part = (slot: string) =>
          root.querySelector<HTMLElement>(`[data-slot="switch-${slot}"]`)!;
        const inTheTrack = async (pastTheEnd = 0) => {
          const [handle, track] = [boxOf(part("handle")), boxOf(part("track"))];
          await expect(handle.x).toBeGreaterThanOrEqual(track.x);
          await expect(handle.x + handle.width).toBeLessThanOrEqual(track.x + track.width + pastTheEnd);
          await expect(handle.y).toBeGreaterThanOrEqual(track.y);
          await expect(handle.y + handle.height).toBeLessThanOrEqual(track.y + track.height);
        };
        const centre = centreOf(boxOf(part("track")));
        for (const lands of [16, -4]) {
          // Pressed while on, the 28px handle rests against the track's end,
          // with no room to bounce: it passes it by 0.17px at the peak, too
          // little to see. A quarter of a pixel is allowed there, on that
          // side, and nowhere else.
          const isOn = lands === -4;
          await expectBounce(part("handle"), "width", 28, () => down(root, centre), () =>
            inTheTrack(isOn ? 0.25 : 0));
          await expectBounce(part("target"), "left", lands, () => up(root, centre), () =>
            inTheTrack());
          await still(part("handle"));
        }
      });
  },
};

/* ---- the press, and what it opens -------------------------------------- */

/** A dialog's first frame is its button's resting box, not the dipped one the
    press leaves. */
export const DialogGrowsFromADippedButton: Story = {
  render: () => (
    <WithDialog>
      {(open) => (
        <Button className="w-60" onPress={open}>
          Delete table
        </Button>
      )}
    </WithDialog>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const trigger = within(canvasElement).getByRole("button");
    const rest = boxOf(trigger);
    const { down, up } = mouse();
    await down(trigger, centreOf(rest));
    await waitFor(() => expect(getComputedStyle(trigger).scale).toBe(DIP));
    const held = hold();
    try {
      await up(trigger, centreOf(rest));
      const panel = await dialogPanel();
      await timeOf(panel);
      held.at(0);
      await expectSameBox(boxOf(panel), rest);
    } finally {
      held.release();
    }
    await userEvent.keyboard("{Escape}");
    await gone();
  },
};

/** A menu's button is pressed for as long as its menu is open, so it stays
    dipped, as its state layer stays drawn. Left open to be looked at. */
export const MenuButtonStaysDippedWhileOpen: Story = {
  render: () => (
    <div className="flex min-h-[220px] items-start gap-4">
      <Menu
        triggerButton={<Button size="medium">Actions</Button>}
        items={menuItems(noop)}
      />
      <Button size="medium">At rest</Button>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("button", { name: "Actions" });
    await userEvent.click(trigger);
    await arrived(screen.findByRole("menuitem", { name: "Rename" }));
    await waitFor(() => expect(getComputedStyle(trigger).scale).toBe(DIP));
  },
};

/* ---- the other overlays ------------------------------------------------ */

function OtherOverlays() {
  const [open, setOpen] = useState<"sheet" | "drawer" | null>(null);
  const close = () => setOpen(null);
  return (
    <div className="flex flex-col items-start gap-4">
      <SnackbarRegion />
      <Button onPress={() => setOpen("sheet")}>Share</Button>
      <BottomSheet
        variant="modal"
        isOpen={open === "sheet"}
        onClose={close}
        title="Share"
      >
        By link or by code.
      </BottomSheet>
      <Button onPress={() => setOpen("drawer")}>Navigation</Button>
      <NavigationDrawer
        variant="modal"
        isOpen={open === "drawer"}
        onClose={close}
        items={[{ id: "live", label: "Live", icon: Plus }]}
        defaultSelectedKey="live"
        aria-label="Venue"
      />
      {(["docked", "full-screen"] as const).map((layout) => (
        <SearchView
          key={layout}
          layout={layout}
          placeholder={`Search, ${layout}`}
          className="w-80"
        >
          <SearchViewItem id="plants" label="Plants" />
        </SearchView>
      ))}
      <TooltipTrigger delay={0} closeDelay={0}>
        <Button variant="text">Help</Button>
        <Tooltip>What this does</Tooltip>
      </TooltipTrigger>
      <Button onPress={() => snackbar("Table deleted")}>Tell me</Button>
    </div>
  );
}

/** Each other overlay takes the time its classes name, in and out: a sheet,
    a drawer and a search view 300 and 200 ms, a tooltip 150. A snackbar
    comes in 300; how it leaves is `SnackbarLeaves`. */
export const EntrancesTakeTheirWrittenTime: Story = {
  render: () => <OtherOverlays />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = (name: string | RegExp) =>
      canvas.getByRole("button", { name });
    const parentOf = async (selector: string) =>
      (await find(selector)).parentElement!;

    /** Opens, reads each part's time in, closes, reads its time out. */
    const expectTimes = async (
      open: () => Promise<unknown>,
      parts: (() => Promise<HTMLElement>)[],
      enter: string,
      exit?: { close: () => Promise<unknown>; time: string },
    ) => {
      let held = hold();
      try {
        await open();
        const drawn = [];
        for (const part of parts) drawn.push(await part());
        for (const el of drawn)
          await expect(await timeOf(el)).toBe(token(enter));
        held.release();
        await expect(motionMisses(drawn[0])).toEqual([]);
        if (!exit) return;
        held = hold();
        await exit.close();
        for (const el of drawn) {
          await waitFor(() => expect(el).toHaveAttribute("data-exiting"));
          await expect(await timeOf(el)).toBe(token(exit.time));
        }
      } finally {
        held.release();
      }
      await gone();
    };
    const escape = {
      close: () => userEvent.keyboard("{Escape}"),
      time: "short-4",
    };

    await expectTimes(
      press(button("Share")),
      [
        () => find('[data-slot="bottom-sheet-overlay"]'),
        () => parentOf('[data-slot="bottom-sheet"]'),
      ],
      "medium-2",
      escape,
    );
    await expectTimes(
      press(button("Navigation")),
      [
        () => find('[data-slot="navigation-drawer-overlay"]'),
        () => parentOf('[role="dialog"]'),
      ],
      "medium-2",
      escape,
    );
    await expectTimes(
      press(button(/docked/)),
      [() => find('[data-slot="search-view-popover"]')],
      "medium-2",
      escape,
    );
    await expectTimes(
      press(button(/full-screen/)),
      // The window's own layer, two above the dialog.
      [async () => (await parentOf('[role="dialog"]')).parentElement!],
      "medium-2",
      escape,
    );
    await expectTimes(
      async () => {
        // Shown at once for the keyboard's focus.
        button(/full-screen/).focus();
        await userEvent.tab();
      },
      [() => find('[data-slot="tooltip"]')],
      "short-3",
      { ...escape, time: "short-3" },
    );
    await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
    await expectTimes(
      press(button("Tell me")),
      [() => find('[data-slot="snackbar"]')],
      "medium-2",
    );
    snackbar("Done").close();
    await waitFor(() =>
      expect(document.querySelector('[data-slot="snackbar"]')).toBeNull(),
    );
  },
};

/* ---- what leaves ------------------------------------------------------- */

const SNACKBAR = '[data-slot="snackbar"]';
const LEAVING = '[data-slot="snackbar-leaving"]';

const nextFrame = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );

/** Runs `play` with every transition of the page stopped, as reduced motion
    stops the kit's. */
async function withoutTransitions(play: () => Promise<void>) {
  const still = document.createElement("style");
  still.textContent = "*, *::before, *::after { transition: none !important }";
  document.head.append(still);
  try {
    await play();
  } finally {
    still.remove();
  }
}

const withRegion: Story["render"] = () => (
  <>
    <Button>Before</Button>
    <SnackbarRegion />
  </>
);

/** However it closes, a snackbar is followed by a picture of it that starts
    on its box and is gone 8 px lower, `short-4` later. It is not read, takes
    no press and no focus; `onClose` has fired once, and the focus is back. */
export const SnackbarLeaves: Story = {
  render: withRegion,
  play: async ({ canvasElement }) => {
    const before = within(canvasElement).getByRole("button", { name: "Before" });
    const undo = fn();
    const ways: Record<
      string,
      {
        timeout?: number;
        /** Closed by a key, from inside: the focus must come back. */
        isFocused?: boolean;
        close: (snack: { close: () => void }) => unknown;
      }
    > = {
      "the close button": {
        isFocused: true,
        close: () => {
          screen.getByRole("button", { name: /close/i }).focus();
          return userEvent.keyboard("{Enter}");
        },
      },
      "the action": {
        isFocused: true,
        close: () => {
          screen.getByRole("button", { name: "Undo" }).focus();
          return userEvent.keyboard("{Enter}");
        },
      },
      Escape: {
        isFocused: true,
        close: () => {
          screen.getByRole("button", { name: "Undo" }).focus();
          return userEvent.keyboard("{Escape}");
        },
      },
      "close()": { close: (snack) => snack.close() },
      // Too long to end by itself before the moment is held, then ended.
      "its timer": {
        timeout: 60_000,
        close: () => {
          const { timer } = snackbarQueue.visibleToasts[0]!;
          timer!.pause();
          timer!.reset(1);
        },
      },
    };
    await document.fonts.ready;

    for (const [way, { timeout, isFocused, close }] of Object.entries(ways)) {
      const onClose = fn();
      before.focus();
      const snack = snackbar("Table deleted", {
        close: true,
        action: { label: "Undo", onPress: undo },
        timeout: timeout ?? null,
        onClose,
      });
      const from = boxOf(await arrived(find(SNACKBAR)));
      const held = hold();
      try {
        await close(snack);
        const copy = await find(LEAVING);
        await expect(await timeOf(copy), way).toBe(token("short-4"));

        held.at(0);
        await expectSameBox(boxOf(copy), from);
        await expect(getComputedStyle(copy).opacity).toBe("1");
        await expect(copy).toHaveTextContent("Table deleted");

        await expect(copy.inert).toBe(true);
        await expect(copy).toHaveAttribute("aria-hidden", "true");
        await expect(
          [copy, ...copy.querySelectorAll("*")].filter((el) =>
            el.matches("[id],[role],[aria-live],[tabindex],[data-snackbar-key]"),
          ),
        ).toEqual([]);
        await waitFor(() =>
          expect(document.querySelector(SNACKBAR)).toBeNull(),
        );
        await expect(screen.queryByRole("alert")).toBeNull();
        await expect(screen.queryByRole("alertdialog")).toBeNull();
        const { x, y } = centreOf(boxOf(copy));
        await expect(copy.contains(document.elementFromPoint(x, y))).toBe(false);
        await expect(onClose).toHaveBeenCalledTimes(1);
        if (isFocused) await waitFor(() => expect(before).toHaveFocus());
        await expect(motionMisses(copy)).toEqual([]);

        held.at("end");
        await expectSameBox(boxOf(copy), { ...from, y: from.y + 8 });
        await expect(Number(getComputedStyle(copy).opacity)).toBeCloseTo(0, 2);
      } finally {
        held.release();
      }
      await waitFor(() => expect(document.querySelector(LEAVING)).toBeNull());
      await expect(onClose).toHaveBeenCalledTimes(1);
    }
    await expect(undo).toHaveBeenCalledTimes(1);

    await withoutTransitions(async () => {
      const snack = snackbar("Table deleted");
      await find(SNACKBAR);
      snack.close();
      await nextFrame();
      await expect(document.querySelector(SNACKBAR)).toBeNull();
      await expect(document.querySelector(LEAVING)).toBeNull();
    });
  },
};

/** The next snackbar does not wait for the one it replaces: it is there, the
    only one read, drawn over the picture of the old one, on whichever layer
    the project put the region. */
export const ReplacedSnackbarLeaves: Story = {
  render: () => (
    <>
      <Button>Before</Button>
      <SnackbarRegion className="z-40" />
    </>
  ),
  play: async () => {
    const texts = (selector: string) =>
      [...document.querySelectorAll(selector)].map((el) => el.textContent);
    /** `next` come in one tick, over a snackbar at rest. */
    const replace = async (...next: string[]) => {
      snackbar("First");
      await waitFor(() => expect(texts(SNACKBAR)).toEqual(["First"]));
      await arrived(find(SNACKBAR));
      const held = hold();
      try {
        for (const text of next) snackbar(text);
        await waitFor(() => expect(texts(SNACKBAR)).toEqual(next.slice(-1)));
        await expect(texts(LEAVING)).toEqual(["First"]);
        await expect(screen.getAllByRole("alert")).toHaveLength(1);
        const [copy, fresh] = [await find(LEAVING), await find(SNACKBAR)];
        await expect(
          copy.compareDocumentPosition(fresh) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
        await expect(getComputedStyle(copy).zIndex).toBe("40");
        await expect(await timeOf(fresh)).toBe(token("medium-2"));
      } finally {
        held.release();
      }
      await waitFor(() => expect(texts(LEAVING)).toEqual([]));
      await expect(texts(SNACKBAR)).toEqual(next.slice(-1));
    };
    await replace("Second");
    await replace("Second", "Third");
    snackbar("Done").close();
    await waitFor(() => expect(texts(`${SNACKBAR},${LEAVING}`)).toEqual([]));
  },
};

/** Closed half-way up, a snackbar leaves from there: it does not jump to its
    resting place, nor to its full colour. */
export const SnackbarClosedAsItRises: Story = {
  render: withRegion,
  play: async () => {
    const held = hold();
    try {
      const snack = snackbar("Table deleted");
      const el = await find(SNACKBAR);
      await timeOf(el);
      // Early: the curve has most of its way behind it by the middle.
      held.at(20);
      const from = boxOf(el);
      const opacity = Number(getComputedStyle(el).opacity);
      await expect(opacity).toBeGreaterThan(0.05);
      await expect(opacity).toBeLessThan(0.95);
      snack.close();
      const copy = await find(LEAVING);
      await timeOf(copy);
      held.at(0);
      await expect(Number(getComputedStyle(copy).opacity)).toBeCloseTo(opacity, 2);
      await expectSameBox(boxOf(copy), from);
    } finally {
      held.release();
    }
    await waitFor(() => expect(document.querySelector(LEAVING)).toBeNull());
  },
};

const BADGES = '[data-slot="badge"],[data-slot="navigation-drawer-badge"]';
const HOSTS = 'button,a[href],[role="tab"]';

/** Every host of a badge, in each place it draws one. A count is cleared to
    0, a dot to nothing. */
function Badged() {
  const [count, setCount] = useState(3);
  const dot = count > 0 || undefined;
  const items = [
    { id: "mail", label: "Mail", icon: Mail, badge: count },
    { id: "chat", label: "Chat", icon: MessageSquare, badge: dot },
  ];
  const icon = { variant: "standard", icon: Bell } as const;
  return (
    <div className="flex w-[640px] flex-col gap-4">
      <div className="flex gap-4">
        <Button onPress={() => setCount(0)}>Clear</Button>
        <Button onPress={() => setCount(5)}>Five more</Button>
        <IconButton {...icon} aria-label="Plain" badge={count} />
        <IconButton {...icon} aria-label="Link" href="#alerts" badge={dot} />
        <IconButton {...icon} aria-label="Toggle" isToggle badge={count} />
      </div>
      <Tabs>
        <TabList aria-label="Folders">
          <Tab id="stacked" icon={Mail} badge={count}>
            Stacked
          </Tab>
          <Tab id="inline" icon={Mail} iconPosition="start" badge={count}>
            Inline
          </Tab>
          <Tab id="marked" badge={count}>
            <em>Marked</em>
          </Tab>
        </TabList>
        <TabPanel id="stacked">Stacked</TabPanel>
        <TabPanel id="inline">Inline</TabPanel>
        <TabPanel id="marked">Marked</TabPanel>
      </Tabs>
      <div className="flex h-[240px] gap-4">
        <NavigationRail items={items} aria-label="Rail" />
        <NavigationRail items={items} isExpanded aria-label="Rail, expanded" />
        <NavigationDrawer items={items} aria-label="Drawer" />
      </div>
      <BottomNavigation items={items} aria-label="Bar" />
    </div>
  );
}

/** Six on the button row and the tabs, two on each of the four bars. */
const BADGE_COUNT = 14;

/** A cleared badge shrinks and fades away where it was, with the text it had,
    in `short-4`; its host's name has lost it already. The drawer's count,
    which is text, only fades. */
export const BadgesLeave: Story = {
  render: () => <Badged />,
  play: async ({ canvasElement }) => {
    const button = (name: string) =>
      within(canvasElement).getByRole("button", { name });
    const badges = () => [...canvasElement.querySelectorAll<HTMLElement>(BADGES)];
    await document.fonts.ready;

    const drawn = badges().map((el) => ({
      el,
      host: el.closest<HTMLElement>(HOSTS)!,
      text: el.textContent,
      box: boxOf(el),
    }));
    await expect(drawn).toHaveLength(BADGE_COUNT);
    for (const { host } of drawn)
      await expect(host).toHaveAccessibleName(/, (3|New notification)$/);

    const held = hold();
    try {
      await userEvent.click(button("Clear"));
      await waitFor(() =>
        expect(badges().filter((el) => el.matches("[data-exiting]"))).toHaveLength(
          BADGE_COUNT,
        ),
      );
      for (const { el, host, text } of drawn) {
        await expect(await timeOf(el)).toBe(token("short-4"));
        await expect(el.textContent).toBe(text);
        await expect(host).toHaveAccessibleName(/^[^,]+$/);
      }
      held.at(0);
      for (const { el, box } of drawn) {
        await expectSameBox(boxOf(el), box);
        await expect(getComputedStyle(el).opacity).toBe("1");
      }
      held.at("end");
      for (const { el } of drawn) {
        const { opacity, scale } = getComputedStyle(el);
        await expect(Number(opacity)).toBeCloseTo(0, 2);
        if (el.dataset.slot === "badge")
          await expect(parseFloat(scale)).toBeCloseTo(0, 2);
        else await expect(scale).toBe("none");
      }
    } finally {
      held.release();
    }
    await waitFor(() => expect(badges()).toEqual([]));

    // Back at once, and gone at once where nothing may move.
    await userEvent.click(button("Five more"));
    await expect(badges()).toHaveLength(BADGE_COUNT);
    await withoutTransitions(async () => {
      await userEvent.click(button("Clear"));
      await nextFrame();
      await expect(badges()).toEqual([]);
    });
  },
};

/** A badge that comes back while it leaves is whole at once, with its new
    value, and the exit it left does not take it away. */
export const BadgeComesBackWhileLeaving: Story = {
  render: () => <Badged />,
  play: async ({ canvasElement }) => {
    const button = (name: string) =>
      within(canvasElement).getByRole("button", { name });
    const badges = () => [...canvasElement.querySelectorAll<HTMLElement>(BADGES)];
    const expectWhole = async () => {
      await expect(badges()).toHaveLength(BADGE_COUNT);
      for (const el of badges()) {
        await expect(el).not.toHaveAttribute("data-exiting");
        await expect(getComputedStyle(el).opacity).toBe("1");
        await expect(getComputedStyle(el).scale).toBe("none");
        await expect(el.textContent).toMatch(/^5?$/);
      }
    };
    const held = hold();
    try {
      await userEvent.click(button("Clear"));
      for (const el of badges()) await timeOf(el);
      held.at(100);
      await userEvent.click(button("Five more"));
      await expectWhole();
    } finally {
      held.release();
    }
    await nextFrame();
    await expectWhole();
  },
};

/* ---- the small parts that bounce --------------------------------------- */

/** Whether the theme drawn now lets a small part pass its end: a look that
    wants no bounce writes a flat curve. */
const themeBounces = () => {
  const [, y1, , y2] = getComputedStyle(document.documentElement)
    .getPropertyValue("--md-sys-motion-easing-expressive-fast-spatial")
    .replace(/[^\d.,-]/g, "")
    .split(",")
    .map(Number);
  return Math.max(y1!, y2!) > 1;
};

/** Plays what `el` itself holds from its first moment to its last, and leaves
    it there: how far `read` went past its end, as a share of its way. */
function pastTheEnd(el: Element, read: () => number) {
  const own = el.getAnimations().map((animation) => ({
    animation,
    last: Number(animation.effect!.getComputedTiming().endTime) - 0.01,
  }));
  const put = (time: number) => {
    for (const { animation, last } of own)
      animation.currentTime = Math.min(time, last);
    return read();
  };
  const from = put(0);
  const way = put(Infinity) - from;
  let furthest = 0;
  for (let time = 0; time < 350; time += 5)
    furthest = Math.max(furthest, (put(time) - from) / way);
  put(Infinity);
  return furthest - 1;
}

/** By about 9 % where the theme's curve bounces, and never where it is flat. */
async function expectPastTheEnd(past: number, what: string) {
  if (themeBounces()) {
    await expect(past, what).toBeGreaterThan(0.05);
    await expect(past, what).toBeLessThan(0.12);
  } else await expect(past, what).toBeLessThan(0.001);
}

/** Draws its children only once asked. */
function ShownLater({ children }: { children: ReactNode }) {
  const [isShown, setIsShown] = useState(false);
  return (
    <div>
      <Button onPress={() => setIsShown(!isShown)}>
        {isShown ? "Hide" : "Show"}
      </Button>
      {isShown && <div data-testid="shown-later">{children}</div>}
    </div>
  );
}
/** Shows them, and reads that nothing in them moves as they first appear.
    `part` is one of them, proof that they are there. */
async function expectNothingPlaysAtFirst(root: HTMLElement, part: string) {
  const moved: string[] = [];
  const note = (e: TransitionEvent) => {
    const el = e.target as Element;
    if (el.closest('[data-testid="shown-later"]'))
      moved.push(`${e.propertyName} of ${el.getAttribute("data-slot")}`);
  };
  document.addEventListener("transitionrun", note, true);
  try {
    await userEvent.click(within(root).getByRole("button", { name: "Show" }));
    await nextFrame();
    await nextFrame();
    await expect(
      within(root).getByTestId("shown-later").querySelector(part),
    ).not.toBeNull();
    await expect(moved).toEqual([]);
  } finally {
    document.removeEventListener("transitionrun", note, true);
  }
  await userEvent.click(within(root).getByRole("button", { name: "Hide" }));
}

const FAB_SIZES = {
  small: { size: 40, corner: "medium" },
  medium: { size: 56, corner: "large" },
  large: { size: 96, corner: "extra-large" },
} as const;
const FAB_ITEMS = ["Playlist", "Collection", "Photo", "Note"].map((label) => ({
  id: label,
  label,
  icon: Mail,
}));

/** A theme's corner, in pixels. */
const cornerOf = (role: string) =>
  parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue(
      `--md-sys-shape-corner-${role}`,
    ),
  );
/** A length `el` is drawn with: its own, whatever the press dip does. */
const lengthOf = (el: Element, name: "width" | "height" | "borderTopLeftRadius") =>
  parseFloat(getComputedStyle(el)[name]);
/** How far below its place `el` is drawn, in pixels. */
const loweredBy = (el: HTMLElement) => {
  const y = getComputedStyle(el).translate.split(" ")[1] ?? "0";
  return parseFloat(y) * (y.endsWith("%") ? el.offsetHeight / 100 : 1);
};
const opacityOf = (el: Element) => Number(getComputedStyle(el).opacity);

function fabMenuIn(root: HTMLElement) {
  const fab = root.querySelector<HTMLElement>('[data-slot="fab-menu-fab"]')!;
  return {
    fab,
    list: root.querySelector<HTMLElement>('[data-slot="fab-menu-list"]')!,
    /** From the top, as they are read. */
    items: () => [
      ...root.querySelectorAll<HTMLElement>('[data-slot="fab-menu-item"]'),
    ],
    /** The FAB's own icon, then the close icon. */
    icons: () => [...fab.querySelectorAll("svg")].map((el) => el.parentElement!),
  };
}

/** The items come one after another from the FAB, and go back to it the same
    way; the FAB turns into the round close button and back, in size, corners
    and icon. Positions, sizes and corners pass their end and come back. A
    menu that is open from the start does not play. */
export const FabMenuGrowsAndBounces: Story = {
  render: () => (
    <div className="flex h-96 items-end gap-8">
      {(["small", "medium", "large"] as const).map((fabSize) => (
        <div key={fabSize} data-testid={fabSize}>
          <FabMenu
            aria-label={`Create, ${fabSize}`}
            icon={Plus}
            fabSize={fabSize}
            items={FAB_ITEMS}
          />
        </div>
      ))}
      <ShownLater>
        <FabMenu aria-label="Open" icon={Plus} items={FAB_ITEMS} defaultOpen />
        <FabMenu aria-label="Held open" icon={Plus} items={FAB_ITEMS} isOpen />
      </ShownLater>
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const full = Math.min(cornerOf("full"), 28);

    for (const [name, { size, corner }] of Object.entries(FAB_SIZES)) {
      const { fab, list, items, icons } = fabMenuIn(canvas.getByTestId(name));
      const expectClosed = async () => {
        await expect(lengthOf(fab, "width")).toBeCloseTo(size, 1);
        await expect(lengthOf(fab, "height")).toBeCloseTo(size, 1);
        await expect(lengthOf(fab, "borderTopLeftRadius")).toBeCloseTo(
          cornerOf(corner),
          1,
        );
        await expect(icons().map(opacityOf)).toEqual([
          expect.closeTo(1, 2),
          expect.closeTo(0, 2),
        ]);
        for (const item of items()) {
          await expect(loweredBy(item)).toBeCloseTo(item.offsetHeight, 1);
          await expect(opacityOf(item)).toBeCloseTo(0, 2);
        }
      };
      const expectOpen = async () => {
        await expect(lengthOf(fab, "width")).toBeCloseTo(56, 1);
        await expect(lengthOf(fab, "height")).toBeCloseTo(56, 1);
        await expect(lengthOf(fab, "borderTopLeftRadius")).toBeCloseTo(full, 1);
        await expect(icons().map(opacityOf)).toEqual([
          expect.closeTo(0, 2),
          expect.closeTo(1, 2),
        ]);
        for (const item of items()) {
          await expect(loweredBy(item)).toBeCloseTo(0, 1);
          await expect(opacityOf(item)).toBeCloseTo(1, 2);
        }
      };
      /** One after another from the FAB, all within the limit. */
      const expectStagger = async () => {
        const times = [];
        for (const item of items().reverse())
          times.push(await timingOf(item, "translate"));
        const step = token("short-2") / (FAB_ITEMS.length - 1);
        await expect(times).toEqual(
          FAB_ITEMS.map((_, i) => ({
            delay: expect.closeTo(step * i, 1) as number,
            duration: token("medium-1"),
          })),
        );
        for (const { delay, duration } of times)
          await expect(delay! + duration).toBeLessThanOrEqual(350);
      };

      await step(name, async () => {
        await expectClosed();
        let held = hold();
        try {
          await userEvent.click(fab);
          await waitFor(() => expect(items()).toHaveLength(FAB_ITEMS.length));
          await expectStagger();
          held.at(0);
          await expectClosed();
          for (const item of items())
            await expectPastTheEnd(
              pastTheEnd(item, () => loweredBy(item)),
              "an item's place",
            );
          for (const what of ["width", "height", "borderTopLeftRadius"] as const) {
            const [from, to] =
              what === "borderTopLeftRadius" ? [cornerOf(corner), full] : [size, 56];
            if (from !== to)
              await expectPastTheEnd(
                pastTheEnd(fab, () => lengthOf(fab, what)),
                `the FAB's ${what}`,
              );
          }
          held.at("end");
          await expectOpen();
        } finally {
          held.release();
        }

        // At rest: the reader starts each exit for a moment, and ends it.
        await expect(motionMisses(fab.parentElement!)).toEqual([]);

        held = hold();
        try {
          await userEvent.keyboard("{Escape}");
          await expectStagger();
          held.at(0);
          await expectOpen();
          held.at("end");
          await expectClosed();
        } finally {
          held.release();
        }
        await waitFor(() => expect(items()).toEqual([]));
        await expect(list).not.toBeVisible();

        await withoutTransitions(async () => {
          await userEvent.click(fab);
          await expectOpen();
          await expect(items()).toHaveLength(FAB_ITEMS.length);
          await userEvent.keyboard("{Escape}");
          await nextFrame();
          await expect(items()).toEqual([]);
        });
      });
    }

    await expectNothingPlaysAtFirst(
      canvasElement,
      '[data-slot="fab-menu-item"]',
    );
  },
};

const made = fn();

/** By keyboard: closed, the items leave but take no press and no focus; a
    menu reopened half-way goes on from there, with the same items, and works.
    Closed before its furthest item has set off, the others still leave. */
export const FabMenuReopensHalfWay: Story = {
  render: () => (
    <div className="flex h-96 items-end justify-end">
      <FabMenu
        aria-label="Create"
        icon={Plus}
        items={FAB_ITEMS.map((item) => ({ ...item, onAction: made }))}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    made.mockClear();
    const { fab, list, items } = fabMenuIn(canvasElement);
    await userEvent.tab();
    await expect(fab).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    for (const item of items()) await arrived(Promise.resolve(item));
    await userEvent.tab();
    const drawn = items();
    await expect(drawn[0]).toHaveFocus();

    let held = hold();
    try {
      await userEvent.keyboard("{Escape}");
      for (const item of drawn) await timingOf(item, "translate");
      held.at(token("short-2"));
      await expect(fab).toHaveFocus();
      await expect(fab).toHaveAttribute("aria-expanded", "false");
      await expect(items()).toEqual(drawn);
      await expect(list.inert).toBe(true);
      for (const item of drawn) {
        await expect(item).toHaveAttribute("data-exiting");
        const { x, y } = centreOf(boxOf(item));
        await expect(item.contains(document.elementFromPoint(x, y))).toBe(false);
      }
      await userEvent.tab();
      await expect(list).not.toContainElement(
        document.activeElement as HTMLElement,
      );

      const nearest = drawn.at(-1)!;
      const from = loweredBy(nearest);
      await expect(from).toBeGreaterThan(5);
      fab.focus();
      await userEvent.keyboard("{Enter}");
      await expect(fab).toHaveAttribute("aria-expanded", "true");
      await timingOf(nearest, "translate");
      held.at(0);
      await expect(loweredBy(nearest)).toBeCloseTo(from, 0);
      await expect(items().every((item, i) => item === drawn[i])).toBe(true);
      await expect(list.inert).toBe(false);
      for (const item of drawn)
        await expect(item).not.toHaveAttribute("data-exiting");
    } finally {
      held.release();
    }
    await nextFrame();
    await expect(items().every((item, i) => item === drawn[i])).toBe(true);
    await expect(items()).toHaveLength(FAB_ITEMS.length);
    for (const item of drawn) await expect(loweredBy(item)).toBe(0);
    await userEvent.tab();
    await expect(drawn[0]).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(made).toHaveBeenCalledTimes(1);
    await expect(fab).toHaveFocus();
    await waitFor(() => expect(items()).toEqual([]));

    held = hold();
    try {
      await userEvent.keyboard("{Enter}");
      const [furthest, nearest] = [items()[0]!, items().at(-1)!];
      await timingOf(nearest, "translate");
      held.at(token("short-2") / 2);
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(nearest).toHaveAttribute("data-exiting"));
      await nextFrame();
      await expect(
        furthest.getAnimations().filter((a) => a.playState !== "finished"),
      ).toEqual([]);
      await expect(nearest).toBeInTheDocument();
      await expect(opacityOf(nearest)).toBeGreaterThan(0);
    } finally {
      held.release();
    }
    await waitFor(() => expect(items()).toEqual([]));
    await expect(made).toHaveBeenCalledTimes(1);
  },
};

const INDICATOR = '[data-slot="bottom-navigation-indicator"]';
const barItems = [
  { id: "mail", label: "Mail", icon: Mail },
  { id: "chat", label: "Chat", icon: MessageSquare, badge: 3 },
  { id: "alerts", label: "Alerts", icon: Bell },
];

/** The active indicator grows out from behind the icon, in width alone, and
    passes it before it settles; the icon and its badge keep their size. The
    old one fades where it is. */
export const NavigationIndicatorGrows: Story = {
  render: () => (
    <div className="flex w-[480px] flex-col gap-4">
      <BottomNavigation items={barItems} defaultSelectedKey="mail" />
      <ShownLater>
        <BottomNavigation
          items={barItems}
          defaultSelectedKey="mail"
          aria-label="Shown later"
        />
      </ShownLater>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const bar = within(canvasElement).getByRole("navigation", { name: "Primary" });
    const chat = within(bar).getByRole("button", { name: /Chat/ });
    const [old, fresh] = [...bar.querySelectorAll<HTMLElement>(INDICATOR)] as [
      HTMLElement,
      HTMLElement,
    ];
    const icon = chat.querySelector("svg")!;
    const badge = chat.querySelector('[data-slot="badge"]')!;
    const [iconBox, badgeBox] = [boxOf(icon), boxOf(badge)];
    const expectStill = async () => {
      await expect(boxOf(icon)).toEqual(iconBox);
      await expect(boxOf(badge)).toEqual(badgeBox);
    };
    await expect(boxOf(old).width).toBe(64);
    await expect(boxOf(fresh).width).toBe(0);

    const held = hold();
    try {
      await userEvent.click(chat);
      await expect(await timeOf(fresh)).toBe(token("medium-3"));
      await expect((await timingOf(old, "opacity")).duration).toBe(
        token("short-4"),
      );
      held.at(0);
      await expect(boxOf(fresh).width).toBeCloseTo(0, 1);
      await expect(boxOf(old).width).toBe(64);
      await expect(opacityOf(old)).toBe(1);
      await expectStill();

      const heights = new Set<number>();
      const moved = new Set<string>();
      const past = pastTheEnd(fresh, () => {
        heights.add(boxOf(fresh).height);
        moved.add(JSON.stringify([boxOf(icon), boxOf(badge)]));
        return boxOf(fresh).width;
      });
      await expectPastTheEnd(past, "the indicator's width");
      await expect([...heights]).toEqual([32]);
      await expect([...moved]).toEqual([JSON.stringify([iconBox, badgeBox])]);

      held.at("end");
      await expect(boxOf(fresh).width).toBeCloseTo(64, 1);
      await expect(centreOf(boxOf(fresh)).x).toBeCloseTo(centreOf(iconBox).x, 1);
      await expect(boxOf(old).width).toBe(64);
      await expect(opacityOf(old)).toBeCloseTo(0, 2);
    } finally {
      held.release();
    }
    await waitFor(() => expect(boxOf(old).width).toBe(0));

    await withoutTransitions(async () => {
      await userEvent.click(within(bar).getByRole("button", { name: "Mail" }));
      await expect(boxOf(old).width).toBe(64);
      await expect(boxOf(fresh).width).toBe(0);
    });

    await expectNothingPlaysAtFirst(canvasElement, INDICATOR);
  },
};

/* ---- the reader -------------------------------------------------------- */

/** What `.storybook/motion.setup.ts` asks of every story does refuse: too
    long, delayed too long, endless, overshooting, and moving under reduced
    motion, a named exception included; it accepts a bounce only on a named
    part's named property; and it does not pass a page it cannot see. */
export const MotionReaderRefuses: Story = {
  render: () => <p className="text-on-surface">Read by the test.</p>,
  play: async ({ canvasElement }) => {
    /** What the reader says of an element drawn with `style`, inline: a
        preset's own durations are shorter. */
    const read = (style: string, slot?: string, reduced = false) => {
      const el = document.createElement("div");
      el.style.cssText = style;
      if (slot) el.dataset.slot = slot;
      canvasElement.append(el);
      try {
        return motionMisses(el, { reduced });
      } finally {
        el.remove();
      }
    };
    const endless = "animation: md3-fixture 1s linear infinite";
    const refused = async (misses: string[], why: RegExp) => {
      await expect(misses).toHaveLength(1);
      await expect(misses[0]).toMatch(why);
    };

    await refused(read("transition: opacity 400ms"), /400 ms/);
    await refused(read("transition: opacity 200ms 200ms"), /400 ms/);
    await refused(read("animation: md3-fixture 400ms"), /400 ms/);
    await refused(read(endless), /repeats/);
    await refused(
      read("transition: scale 200ms cubic-bezier(0.3, 1.6, 0.6, 1)"),
      /overshoots/,
    );
    await expect(read("transition: opacity 300ms")).toEqual([]);
    await expect(read(endless, "skeleton")).toEqual([]);

    // A bounce is accepted by part and by property, within the same 350 ms.
    const bounce = (what: string, time = "350ms") =>
      `transition: ${what} ${time} cubic-bezier(0.42, 1.67, 0.21, 0.9)`;
    await expect(read(bounce("border-radius"), "button")).toEqual([]);
    await refused(read(bounce("border-radius"), "tab-indicator"), /overshoots/);
    await refused(read(bounce("background-color"), "button"), /overshoots/);
    await refused(read(bounce("all"), "button"), /overshoots/);
    // The press dip.
    await refused(read(bounce("scale"), "button"), /overshoots/);
    await refused(read(bounce("border-radius", "400ms"), "button"), /400 ms/);
    await refused(
      read(
        "animation: md3-fixture 300ms cubic-bezier(0.42, 1.67, 0.21, 0.9)",
        "button",
      ),
      /overshoots/,
    );
    // The part's own: not its child's, nor its `::before`'s.
    const part = document.createElement("div");
    part.dataset.slot = "button";
    part.innerHTML = `<style>
        .md3-fixture::before { content: ""; ${bounce("border-radius")} }
      </style><span style="${bounce("border-radius")}"></span>`;
    canvasElement.append(part);
    try {
      await refused(motionMisses(part), /overshoots/);
      part.lastElementChild!.remove();
      part.className = "md3-fixture";
      await refused(motionMisses(part), /::before.*overshoots/);
    } finally {
      part.remove();
    }

    await refused(
      read("transition: opacity 50ms", undefined, true),
      /reduced motion/,
    );
    await refused(read(endless, "skeleton", true), /reduced motion/);
    await expect(read("transition: none", undefined, true)).toEqual([]);

    // Where a sheet stops every transition, it says so and passes nothing.
    const still = document.createElement("style");
    still.textContent = "*, *::before { transition: none !important }";
    document.head.append(still);
    try {
      await expect(() => read("transition: opacity 400ms")).toThrow(/sees no/);
    } finally {
      still.remove();
    }
  },
};
