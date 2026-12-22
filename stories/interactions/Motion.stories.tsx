import type { Meta, StoryObj } from "@storybook/react-vite";
import { CalendarDate, Time } from "@internationalized/date";
import { Plus } from "lucide-react";
import React, { useState, type ReactNode } from "react";
import {
  expect,
  fireEvent,
  fn,
  screen,
  userEvent,
  waitFor,
  within,
} from "storybook/test";

import BottomSheet from "@french-tech-homies/design-system/components/BottomSheet";
import Button from "@french-tech-homies/design-system/components/Button";
import ColorPicker from "@french-tech-homies/design-system/components/color/ColorPicker";
import {
  ComboBox,
  ComboBoxItem,
} from "@french-tech-homies/design-system/components/ComboBox";
import { ContextMenu } from "@french-tech-homies/design-system/components/ContextMenu";
import { DatePicker } from "@french-tech-homies/design-system/components/DatePicker";
import {
  Disclosure,
  DisclosureHeader,
  DisclosurePanel,
} from "@french-tech-homies/design-system/components/Disclosure";
import FabMenu from "@french-tech-homies/design-system/components/FabMenu";
import { Menu } from "@french-tech-homies/design-system/components/Menu";
import {
  ModalDialog,
  type ModalDialogProps,
} from "@french-tech-homies/design-system/components/ModalDialog";
import { NavigationDrawer } from "@french-tech-homies/design-system/components/NavigationDrawer";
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
  Select,
  SelectItem,
} from "@french-tech-homies/design-system/components/Select";
import SideSheet from "@french-tech-homies/design-system/components/SideSheet";
import {
  snackbar,
  SnackbarRegion,
} from "@french-tech-homies/design-system/components/Snackbar";
import { Switch } from "@french-tech-homies/design-system/components/Switch";
import { TimePicker } from "@french-tech-homies/design-system/components/TimePicker";
import {
  Tooltip,
  TooltipTrigger,
} from "@french-tech-homies/design-system/components/Tooltip";

import { arrived, motionMisses } from "./motion-reading";

/**
 * How the kit's overlays come and go (`motion.ts`): a dialog and a modal side
 * sheet grow out of the control that opened them and shrink back into it, a
 * pop-up unrolls from the edge that touches its trigger, and the others take
 * the time their classes name.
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

/** A named duration, as the theme drawn now writes it. */
const token = (name: string) => {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(`--md3-duration-${name}`)
    .trim();
  return parseFloat(value) * (value.endsWith("ms") ? 1 : 1000);
};

/** Pauses each transition as it starts, until `release` lets them end. */
function hold() {
  const pause = () => {
    for (const animation of document.getAnimations())
      if (animation.playState !== "paused") animation.pause();
  };
  document.addEventListener("transitionrun", pause, true);
  return {
    /** Puts what is held at `time` ms, or at its last moment. */
    at(time: number | "end") {
      for (const animation of document.getAnimations())
        animation.currentTime =
          time === "end"
            ? Number(animation.effect!.getComputedTiming().endTime) - 0.01
            : time;
    },
    release() {
      document.removeEventListener("transitionrun", pause, true);
      for (const animation of document.getAnimations())
        if (animation instanceof CSSTransition) animation.finish();
    },
  };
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
  const from = boxOf(trigger);
  let held = hold();
  try {
    await open();
    const panel = await panelOf();
    await expect(await timeOf(panel)).toBe(token("medium-2"));
    held.at(0);
    await expectSameBox(boxOf(panel), from);
    held.release();
    await waitFor(() => expect(boxOf(panel).height).toBe(panel.offsetHeight));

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
  tags: ["no-screenshot"],
  parameters: {
    screenshot: { reason: "the play scrolls the window and removes a button" },
  },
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
    leaves at once. */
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

/* ---- the reader -------------------------------------------------------- */

/** What `.storybook/motion.setup.ts` asks of every story does refuse: too
    long, delayed too long, endless, overshooting, and moving under reduced
    motion, a named exception included; and it does not pass a page it cannot
    see. */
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
