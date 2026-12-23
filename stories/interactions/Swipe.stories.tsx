import type { Meta, StoryObj } from "@storybook/react-vite";
import { Plus } from "lucide-react";
import { useState } from "react";
import {
  expect,
  fn,
  screen,
  userEvent,
  waitFor,
  within,
} from "storybook/test";

import BottomSheet, {
  type BottomSheetProps,
} from "@french-tech-homies/design-system/components/BottomSheet";
import Button from "@french-tech-homies/design-system/components/Button";
import {
  NavigationDrawer,
  type NavigationDrawerProps,
} from "@french-tech-homies/design-system/components/NavigationDrawer";
import { Slider } from "@french-tech-homies/design-system/components/Slider";
import { TextField } from "@french-tech-homies/design-system/components/TextField";

import { arrived, hold, token } from "./motion-reading";

/**
 * A bottom sheet and a modal navigation drawer closed by a swipe
 * (`useSwipe`, `motion.ts`).
 *
 * The finger is synthetic: each event carries a written `timeStamp`, so a
 * speed is exact on any machine. A browser captures no pointer that is not
 * there, so the events after the first are sent to the panel, where a
 * capture would send them. What such events cannot show is the browser
 * itself giving up a scroll to the swipe: `touch-action`, which decides it,
 * is read instead.
 */
const meta = {
  title: "MD3/Interactions/Swipe",
  // Written again on each story: the index reads tags as written there.
  parameters: {
    layout: "fullscreen",
    screenshot: {
      reason:
        "the play ends on a closed or a resting overlay, which the components' own stories picture",
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/* ---- the finger -------------------------------------------------------- */

type Edge = "bottom" | "left";

/** A finger put down on `on`, then moved `by` px towards the panel's edge. */
function finger(
  on: Element,
  panel: Element,
  edge: Edge,
  pointerType: "touch" | "mouse" = "touch",
) {
  const box = on.getBoundingClientRect();
  const start = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  let now = 1000;
  let last = { by: 0, across: 0 };
  const send = (type: string, target: Element) => {
    const { by, across } = last;
    const event = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      pointerId: 77,
      isPrimary: true,
      pointerType,
      button: type === "pointermove" ? -1 : 0,
      buttons: type === "pointerup" ? 0 : 1,
      clientX: start.x + (edge === "left" ? -by : across),
      clientY: start.y + (edge === "left" ? across : by),
      width: 20,
      height: 20,
      pressure: 0.5,
    });
    Object.defineProperty(event, "timeStamp", { value: now });
    target.dispatchEvent(event);
  };
  send("pointerdown", on);
  return {
    /** To `by` px from where it was put down, `ms` after the last event. */
    move(by: number, ms: number, across = 0) {
      now += ms;
      last = { by, across };
      send("pointermove", panel);
    },
    lift(ms = 0) {
      now += ms;
      send("pointerup", panel);
    },
    cancel() {
      send("pointercancel", panel);
    },
  };
}
type Finger = ReturnType<typeof finger>;

/** `by` px at `speed` px/ms, and let go on the move. */
function flick(on: Finger, by: number, speed = 1) {
  for (const part of [1, 2, 3]) on.move((by * part) / 3, Math.abs(by) / 3 / speed);
  on.lift();
}
/** `by` px, and a rest before it is let go: no speed is left. */
function drag(on: Finger, by: number) {
  for (const part of [1, 2, 3, 4]) on.move((by * part) / 4, 100);
  on.lift(200);
}

/* ---- the panels -------------------------------------------------------- */

/** How far the panel is drawn from `rest`, towards its edge. */
const placeOf = (el: Element, edge: Edge) => {
  const { left, top } = el.getBoundingClientRect();
  return edge === "left" ? -left : top;
};
const heightOf = (el: Element) => el.getBoundingClientRect().height;

/** The transition that moves `panel`, once it has started. */
async function release(panel: Element) {
  await waitFor(() => expect(panel.getAnimations().length).toBeGreaterThan(0));
  const moves = panel
    .getAnimations()
    .filter(
      (a) => a instanceof CSSTransition && a.transitionProperty === "translate",
    );
  await expect(moves).toHaveLength(1);
  return moves[0]!;
}

/** Nothing passes its end, nor the time it is given. */
async function expectNoBounce(animation: Animation, longest: string) {
  const { duration, easing } = animation.effect!.getTiming();
  await expect(Number(duration)).toBeLessThanOrEqual(token(longest));
  const [, y1, , y2] = /^cubic-bezier\((.*)\)$/
    .exec(easing!)![1]!
    .split(",")
    .map(Number);
  for (const y of [y1!, y2!]) {
    await expect(y).toBeGreaterThanOrEqual(0);
    await expect(y).toBeLessThanOrEqual(1);
  }
}

/**
 * Flicks `panel` 30 px at 1 px/ms and reads how it leaves: from the finger's
 * place, at the finger's speed, at its own height, without a bounce.
 */
async function expectFlickedAway(
  on: Element,
  panel: Element,
  edge: Edge,
  pointerType?: "touch" | "mouse",
) {
  const rest = placeOf(panel, edge);
  const height = heightOf(panel);
  const held = hold();
  try {
    flick(finger(on, panel, edge, pointerType), 30);
    const leaving = await release(panel);
    held.at(0);
    await expect(Math.abs(placeOf(panel, edge) - rest - 30)).toBeLessThan(1);
    await expect(heightOf(panel)).toBe(height);
    // At once: a panel on its way out then gains speed, sooner under a preset
    // whose exit is shorter.
    held.at(2);
    const speed = (placeOf(panel, edge) - rest - 30) / 2;
    await expect(Math.abs(speed - 1)).toBeLessThan(0.1);
    await expectNoBounce(leaving, "short-4");
  } finally {
    held.release();
  }
}

/** Back in its place, with nothing of the swipe left on it. */
async function expectBack(panel: HTMLElement, edge: Edge, rest: number) {
  await waitFor(() =>
    expect({
      place: Math.round(placeOf(panel, edge)),
      moving: panel.getAnimations().length,
      written: [panel, ...panel.querySelectorAll<HTMLElement>("[role=dialog]")]
        .map((el) => [
          el.style.getPropertyValue("--swipe"),
          el.style.getPropertyValue("--swipe-ms"),
          el.style.height,
          el.style.transition,
        ])
        .flat()
        .filter(Boolean),
    }).toEqual({ place: Math.round(rest), moving: 0, written: [] }),
  );
}

const gone = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

const closed = fn();
const chosen = fn();
const heightChanged = fn();
const beforeEach = () => {
  for (const spy of [closed, chosen, heightChanged]) spy.mockClear();
};

/** `ignoresClose`: a caller that is asked to close and stays open. */
function Sheet({
  ignoresClose = false,
  ...props
}: Partial<BottomSheetProps> & { ignoresClose?: boolean }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="relative h-[600px]">
      <Button onPress={() => setOpen(true)}>Open</Button>
      <BottomSheet
        variant="modal"
        title="Share"
        {...props}
        isOpen={open}
        onHeightChange={heightChanged}
        onClose={() => {
          closed();
          if (!ignoresClose) setOpen(false);
        }}
      >
        <div className="h-40">By link or by code.</div>
      </BottomSheet>
    </div>
  );
}
async function sheetParts() {
  const dialog = await arrived(screen.findByRole("dialog"));
  const panel = dialog.parentElement!;
  return {
    dialog,
    panel,
    handle: within(dialog).getByRole("button", { name: "Drag handle" }),
    rest: placeOf(panel, "bottom"),
  };
}

function Drawer(props: Partial<NavigationDrawerProps>) {
  const [open, setOpen] = useState(true);
  return (
    <NavigationDrawer
      variant="modal"
      headline="Pizzeria Bellini"
      aria-label="Venue"
      defaultSelectedKey="live"
      {...props}
      items={["Live", "Menus", "Tables"].map((label) => ({
        id: label.toLowerCase(),
        label,
        icon: Plus,
      }))}
      isOpen={open}
      onSelectionChange={chosen}
      onClose={() => {
        closed();
        setOpen(false);
      }}
    />
  );
}
async function drawerParts() {
  const dialog = await arrived(screen.findByRole("dialog"));
  const panel = dialog.parentElement!;
  return {
    dialog,
    panel,
    destination: within(dialog).getByRole("button", { name: "Menus" }),
    rest: placeOf(panel, "left"),
  };
}

/* ---- the bottom sheet -------------------------------------------------- */

/** 30 px is short of the 48 a slow drag needs: the speed closes it. */
export const SheetFlickCloses: Story = {
  tags: ["no-screenshot"],
  beforeEach,
  render: () => <Sheet />,
  play: async () => {
    const { panel, handle } = await sheetParts();
    await expectFlickedAway(handle, panel, "bottom");
    await gone();
    await expect(closed).toHaveBeenCalledTimes(1);
  },
};

/** Past 48 px, with a rest before it is let go. */
export const SheetSlowDragCloses: Story = {
  tags: ["no-screenshot"],
  beforeEach,
  render: () => <Sheet />,
  play: async () => {
    const { panel, handle } = await sheetParts();
    drag(finger(handle, panel, "bottom"), 60);
    await gone();
    await expect(closed).toHaveBeenCalledTimes(1);
  },
};

/** One height at a time, slow or flicked however far. The taller sheet
    slides down whole, and takes its lower height once that shows nothing. */
export const SheetGoesToItsNextHeight: Story = {
  tags: ["no-screenshot"],
  beforeEach,
  render: () => <Sheet />,
  play: async () => {
    const { dialog, panel, handle, rest } = await sheetParts();
    const partial = heightOf(dialog);
    for (const [name, down] of [
      ["flicked", (on: Finger) => flick(on, 90)],
      ["slow", (on: Finger) => drag(on, 90)],
    ] as const) {
      flick(finger(handle, panel, "bottom"), -30);
      await waitFor(() =>
        expect(dialog, name).toHaveAttribute("data-height", "expanded"),
      );
      await waitFor(() => expect(placeOf(panel, "bottom")).toBeLessThan(rest));
      await arrived(Promise.resolve(panel));
      const top = placeOf(panel, "bottom");
      const expanded = heightOf(dialog);

      const held = hold();
      try {
        down(finger(handle, panel, "bottom"));
        const settling = await release(panel);
        held.at(0);
        await expect(
          Math.abs(placeOf(panel, "bottom") - top - 90),
        ).toBeLessThan(1);
        await expect(heightOf(dialog)).toBe(expanded);
        held.at("end");
        await expect(
          Math.abs(placeOf(panel, "bottom") - rest),
        ).toBeLessThan(1);
        await expectNoBounce(settling, "medium-2");
      } finally {
        held.release();
      }
      await expectBack(panel, "bottom", rest);
      await expect(dialog).toHaveAttribute("data-height", "partial");
      await expect(heightOf(dialog)).toBe(partial);
    }
    await expect(heightChanged.mock.calls.flat()).toEqual([
      "expanded",
      "partial",
      "expanded",
      "partial",
    ]);
    await expect(closed).not.toHaveBeenCalled();
  },
};

/** 30 px and slow, cancelled after 100, or thrown back the way it came. */
export const SheetReturns: Story = {
  tags: ["no-screenshot"],
  beforeEach,
  render: () => <Sheet />,
  play: async () => {
    const { panel, handle, rest } = await sheetParts();
    drag(finger(handle, panel, "bottom"), 30);
    await expectBack(panel, "bottom", rest);

    const cancelled = finger(handle, panel, "bottom");
    cancelled.move(50, 20);
    cancelled.move(100, 20);
    await expect(Math.round(placeOf(panel, "bottom") - rest)).toBe(100);
    cancelled.cancel();
    await expectBack(panel, "bottom", rest);

    const thrownBack = finger(handle, panel, "bottom");
    thrownBack.move(100, 200);
    thrownBack.move(60, 40);
    thrownBack.lift();
    await expectBack(panel, "bottom", rest);

    await expect(closed).not.toHaveBeenCalled();
    await expect(heightChanged).not.toHaveBeenCalled();
  },
};

/** Caught on its way back, or still on its way in, it goes on from where it
    is drawn. */
export const SheetCaughtAgain: Story = {
  tags: ["no-screenshot"],
  beforeEach,
  render: () => <Sheet />,
  play: async ({ canvasElement }) => {
    const { panel, handle, rest } = await sheetParts();
    const expectCaught = async (moving: HTMLElement, on: Element) => {
      const caught = placeOf(moving, "bottom");
      await expect(caught - rest).toBeGreaterThan(1);
      const again = finger(on, moving, "bottom");
      again.move(20, 100);
      await expect(
        Math.abs(placeOf(moving, "bottom") - caught - 20),
      ).toBeLessThan(1);
      again.cancel();
    };
    let held = hold();
    try {
      drag(finger(handle, panel, "bottom"), 40);
      await release(panel);
      held.at(50);
      await expectCaught(panel, handle);
    } finally {
      held.release();
    }
    await expectBack(panel, "bottom", rest);

    await userEvent.keyboard("{Escape}");
    await gone();
    held = hold();
    let entering: HTMLElement;
    try {
      await userEvent.click(
        within(canvasElement).getByRole("button", { name: "Open" }),
      );
      const dialog = await screen.findByRole("dialog");
      entering = dialog.parentElement!;
      await release(entering);
      held.at(30);
      await expectCaught(
        entering,
        within(dialog).getByRole("button", { name: "Drag handle" }),
      );
    } finally {
      held.release();
    }
    await expectBack(entering, "bottom", rest);
  },
};

/** `isDismissable: false`: it follows the finger, and no swipe closes it. */
export const SheetNotDismissableReturns: Story = {
  tags: ["no-screenshot"],
  beforeEach,
  render: () => <Sheet modalProps={{ isDismissable: false }} />,
  play: async () => {
    const { panel, handle, rest } = await sheetParts();
    const held = hold();
    try {
      // Let go as it moves away from the place it is to settle in.
      flick(finger(handle, panel, "bottom"), 60);
      const settling = await release(panel);
      held.at(0);
      await expect(Math.round(placeOf(panel, "bottom") - rest)).toBe(60);
      await expectNoBounce(settling, "medium-2");
    } finally {
      held.release();
    }
    await expectBack(panel, "bottom", rest);
    await expect(closed).not.toHaveBeenCalled();
  },
};

/** A caller that keeps it open gets it back in its place. */
export const SheetKeptOpenReturns: Story = {
  tags: ["no-screenshot"],
  beforeEach,
  render: () => <Sheet ignoresClose />,
  play: async () => {
    const { panel, handle, rest } = await sheetParts();
    flick(finger(handle, panel, "bottom"), 60);
    await waitFor(() => expect(closed).toHaveBeenCalledTimes(1));
    await expectBack(panel, "bottom", rest);
  },
};

/** Closed by Escape on its way back from a drag: the exit takes over from the
    return, and the sheet leaves the page. React Aria never removes a panel
    whose exit was cancelled. */
export const SheetClosedOnItsWayBackLeaves: Story = {
  tags: ["no-screenshot"],
  beforeEach,
  render: () => <Sheet />,
  play: async () => {
    const { panel, handle } = await sheetParts();
    const held = hold();
    try {
      drag(finger(handle, panel, "bottom"), 40);
      await release(panel);
      held.at(50);
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(panel).toHaveAttribute("data-exiting"));
    } finally {
      held.release();
    }
    await gone();
    await expect(closed).toHaveBeenCalledTimes(1);
  },
};

/** The faster the finger, the shorter the way out, never the steeper. */
export const SheetNeverPassesItsEnd: Story = {
  tags: ["no-screenshot"],
  beforeEach,
  render: () => <Sheet />,
  play: async () => {
    const { panel, handle } = await sheetParts();
    const held = hold();
    try {
      flick(finger(handle, panel, "bottom"), 60, 6);
      const leaving = await release(panel);
      await expectNoBounce(leaving, "short-4");
      await expect(Number(leaving.effect!.getTiming().duration)).toBeLessThan(
        token("short-4") / 2,
      );
    } finally {
      held.release();
    }
    await gone();
  },
};

/** The standard sheet, by a mouse: it slides out as the modal one does. */
export const StandardSheetFlickCloses: Story = {
  tags: ["no-screenshot"],
  beforeEach,
  render: () => <Sheet variant="standard" aria-label="Now playing" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const sheet = await canvas.findByRole("region", { name: "Now playing" });
    const handle = canvas.getByRole("button", { name: "Drag handle" });
    await expectFlickedAway(handle, sheet, "bottom", "mouse");
    await waitFor(() => expect(sheet).not.toBeVisible());
    await expect(sheet).toHaveAttribute("inert");
    await expect(closed).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(sheet.style.getPropertyValue("--swipe-ms")).toBe(""),
    );
  },
};

/* ---- the navigation drawer --------------------------------------------- */

/** From a destination, which is then not chosen. */
export const DrawerFlickCloses: Story = {
  tags: ["no-screenshot"],
  beforeEach,
  render: () => <Drawer />,
  play: async () => {
    const { panel, destination } = await drawerParts();
    await expectFlickedAway(destination, panel, "left");
    await gone();
    await expect(closed).toHaveBeenCalledTimes(1);
    await expect(chosen).not.toHaveBeenCalled();
  },
};

/** Past half its width, with a rest before it is let go. */
export const DrawerSlowDragCloses: Story = {
  tags: ["no-screenshot"],
  beforeEach,
  render: () => <Drawer />,
  play: async () => {
    const { panel, destination } = await drawerParts();
    drag(
      finger(destination, panel, "left"),
      panel.getBoundingClientRect().width / 2 + 10,
    );
    await gone();
    await expect(closed).toHaveBeenCalledTimes(1);
    await expect(chosen).not.toHaveBeenCalled();
  },
};

/** Short of half its width and slow, or cancelled past it. */
export const DrawerReturns: Story = {
  tags: ["no-screenshot"],
  beforeEach,
  render: () => <Drawer />,
  play: async () => {
    const { panel, destination, rest } = await drawerParts();
    const half = panel.getBoundingClientRect().width / 2;
    drag(finger(destination, panel, "left"), half - 10);
    await expectBack(panel, "left", rest);

    const cancelled = finger(destination, panel, "left");
    cancelled.move(half + 20, 100);
    await expect(Math.round(placeOf(panel, "left") - rest)).toBe(
      Math.round(half + 20),
    );
    cancelled.cancel();
    await expectBack(panel, "left", rest);

    await expect(closed).not.toHaveBeenCalled();
    await expect(chosen).not.toHaveBeenCalled();
  },
};

/** Closed by Escape while the finger still holds it: it leaves the page, and
    what the finger does next closes nothing more. */
export const DrawerClosedUnderTheFingerLeaves: Story = {
  tags: ["no-screenshot"],
  beforeEach,
  render: () => <Drawer />,
  play: async () => {
    const { panel, destination } = await drawerParts();
    const on = finger(destination, panel, "left");
    on.move(60, 200);
    await userEvent.keyboard("{Escape}");
    on.move(90, 20);
    on.lift();
    await gone();
    await expect(closed).toHaveBeenCalledTimes(1);
    await expect(chosen).not.toHaveBeenCalled();
  },
};

/** A scroll, a mouse, a field, a slider and selected text keep their drag. */
export const DrawerLeavesOtherDragsAlone: Story = {
  tags: ["no-screenshot"],
  beforeEach,
  render: () => (
    <Drawer
      header={<TextField label="Find" />}
      footer={<Slider label="Volume" defaultValue={50} />}
    />
  ),
  play: async () => {
    const { dialog, panel, destination, rest } = await drawerParts();
    const inDialog = within(dialog);
    const headline = inDialog.getByRole("heading", {
      name: "Pizzeria Bellini",
    });
    const track = inDialog.getByRole("slider").closest(
      '[style*="touch-action"]',
    )!.parentElement!;
    const expectStill = async (what: string, on: Finger, across = 0) => {
      on.move(40, 20, across);
      on.move(80, 20, across * 2);
      await expect(placeOf(panel, "left"), what).toBe(rest);
      on.lift();
    };

    await expectStill("scroll", finger(headline, panel, "left"), 60);
    await expectStill("mouse", finger(destination, panel, "left", "mouse"));
    await expectStill(
      "field",
      finger(inDialog.getByRole("textbox"), panel, "left"),
    );
    await expectStill("slider", finger(track, panel, "left"));
    const selection = document.getSelection()!;
    selection.selectAllChildren(headline);
    await expectStill("selection", finger(headline, panel, "left"));
    selection.removeAllRanges();

    // The browser scrolls the list, and leaves it the sideways swipe.
    const nav = inDialog.getByRole("navigation");
    for (const el of [nav, destination.closest("ul")!.parentElement!])
      await expect(getComputedStyle(el).touchAction).toBe("pan-y pinch-zoom");
    await expect(closed).not.toHaveBeenCalled();

    // The same finger, on the same heading, once nothing is selected.
    const on = finger(headline, panel, "left");
    on.move(40, 100);
    await expect(Math.round(placeOf(panel, "left") - rest)).toBe(40);
    on.cancel();
    await expectBack(panel, "left", rest);
  },
};

/* ---- reduced motion ---------------------------------------------------- */

/** Makes the page's own rules answer as if reduced motion were asked for: a
    story can ask that of its style sheets, and not of its browser. */
function reduceMotion() {
  const undo: (() => void)[] = [];
  const read = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (
        rule instanceof CSSMediaRule &&
        rule.media.mediaText.includes("prefers-reduced-motion")
      ) {
        const was = rule.media.mediaText;
        rule.media.mediaText = was.includes("no-preference") ? "not all" : "all";
        undo.push(() => {
          rule.media.mediaText = was;
        });
      }
      if ("cssRules" in rule) read(rule.cssRules as CSSRuleList);
    }
  };
  for (const sheet of document.styleSheets) read(sheet.cssRules);
  if (!undo.length) throw new Error("no rule of the page reads reduced motion");
  return () => undo.forEach((restore) => restore());
}

/** The panel follows the finger, which is not an animation, and its release
    is drawn at once. */
export const ReleaseIsDrawnAtOnceUnderReducedMotion: Story = {
  tags: ["no-screenshot"],
  beforeEach,
  render: () => (
    <>
      <Sheet />
      <Drawer />
    </>
  ),
  play: async () => {
    // Two modals: the drawer, opened last, is on top and closed first.
    const drawer = (
      await arrived(screen.findByRole("dialog", { name: "Venue" }))
    ).parentElement!;
    const restore = reduceMotion();
    const started: string[] = [];
    const note = (e: TransitionEvent) => {
      if (e.propertyName === "translate") started.push(e.propertyName);
    };
    document.addEventListener("transitionrun", note, true);
    try {
      const expectAtOnce = async (
        on: Element,
        panel: HTMLElement,
        edge: Edge,
      ) => {
        const rest = placeOf(panel, edge);
        const early = finger(on, panel, edge);
        early.move(30, 200);
        await expect(Math.round(placeOf(panel, edge) - rest)).toBe(30);
        early.lift(200);
        await expectBack(panel, edge, rest);
        flick(finger(on, panel, edge), 30);
        await waitFor(() => expect(panel.isConnected).toBe(false));
      };
      await expectAtOnce(
        within(drawer).getByRole("button", { name: "Menus" }),
        drawer,
        "left",
      );
      const { panel, handle } = await sheetParts();
      await expectAtOnce(handle, panel, "bottom");
      await expect(started).toEqual([]);
      await expect(closed).toHaveBeenCalledTimes(2);
    } finally {
      document.removeEventListener("transitionrun", note, true);
      restore();
    }
  },
};
