import type { Meta, StoryObj } from "@storybook/react-vite";
import { Bell, Home, Mail, MessageSquare } from "lucide-react";
import React from "react";
import { expect, fireEvent, waitFor, within } from "storybook/test";

import Button from "@french-tech-homies/design-system/components/Button";
import { NavigationRail } from "@french-tech-homies/design-system/components/NavigationRail";

import { departed, hold, token } from "./motion-reading";

/**
 * A rail's destinations glide with its width as it expands and collapses:
 * each part's place is read at moments the test holds, and compared to what
 * the rail's own width says it should be. The kit moves them by CSS, so the
 * reader is `hold` (`motion-reading.ts`). That nothing bounces, outlasts
 * 350 ms or moves under reduced motion is asked of every story, these too
 * (`.storybook/motion.setup.ts`).
 */
const meta = {
  title: "MD3/Interactions/Rail motion",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const RAILS = [
  { name: "Left to right", dir: "ltr", isNarrow: false },
  { name: "Right to left", dir: "rtl", isNarrow: false },
  { name: "Narrow", dir: "ltr", isNarrow: true },
] as const;

/** The same rails in one state, which three buttons change: `Toggle` turns
    them, `Clear and toggle` takes the count away too, and `Draw again` mounts
    new ones as they are, to be read at rest. */
function Rails() {
  const [isExpanded, setExpanded] = React.useState(false);
  const [count, setCount] = React.useState(3);
  const [drawing, setDrawing] = React.useState(0);
  const items = [
    { id: "home", label: "Home", icon: Home },
    { id: "mail", label: "Mail", icon: Mail, badge: count },
    { id: "alerts", label: "Alerts", icon: Bell, badge: 1200 },
    { id: "chat", label: "Chat", icon: MessageSquare, badge: true as const },
  ];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <Button onPress={() => setExpanded(!isExpanded)}>Toggle</Button>
        <Button
          onPress={() => {
            setExpanded(!isExpanded);
            setCount(0);
          }}
        >
          Clear and toggle
        </Button>
        <Button onPress={() => setDrawing(drawing + 1)}>Draw again</Button>
      </div>
      {RAILS.map(({ name, dir, isNarrow }) => (
        <div key={name} dir={dir} className="flex h-80 w-80">
          <NavigationRail
            key={drawing}
            items={items}
            defaultSelectedKey="mail"
            isExpanded={isExpanded}
            isNarrow={isNarrow}
            aria-label={name}
          />
        </div>
      ))}
    </div>
  );
}

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Presses one of the buttons as assistive technology does, which leaves the
    focus where it is. */
const press = (root: HTMLElement, name: string) =>
  fireEvent.click(within(root).getByRole("button", { name }));

const railsIn = (root: HTMLElement) =>
  RAILS.map(({ name, dir }) => ({
    name,
    dir,
    rail: within(root).getByRole("navigation", { name }),
  }));

/** A destination's own text: its label is read before any badge. */
const nameOf = (item: HTMLElement) => /Home|Mail|Alerts|Chat/.exec(item.textContent)![0];

/** What moves in a destination, found again at each read. */
const partsOf = (item: HTMLElement) => ({
  pill: item.firstElementChild!,
  icon: item.querySelector("svg")!,
  label: within(item).getByText(nameOf(item)),
  badge: item.querySelector('[data-slot="badge"]'),
});

type Places = Record<string, number>;

/** Where the parts are, from the rail's top and its start edge. A label is
    read by its start edge and its middle height: its text grows on the way. */
function placesIn({ rail, dir }: { rail: HTMLElement; dir: string }): Places {
  const box = rail.getBoundingClientRect();
  const places: Places = {};
  for (const item of within(rail).getAllByRole("button")) {
    const name = nameOf(item);
    for (const [part, el] of Object.entries(partsOf(item))) {
      if (!el) continue;
      const { left, right, top, bottom } = el.getBoundingClientRect();
      const [start, end] =
        dir === "rtl"
          ? [box.right - right, box.right - left]
          : [left - box.left, right - box.left];
      const at = `${name}'s ${part}`;
      places[`${at}, start`] = start;
      if (part === "label") {
        places[`${at}, middle`] = (top + bottom) / 2 - box.top;
        continue;
      }
      places[`${at}, end`] = end;
      places[`${at}, top`] = top - box.top;
      places[`${at}, bottom`] = bottom - box.top;
    }
  }
  return places;
}

const widthOf = (el: Element) => el.getBoundingClientRect().width;

type Rest = { width: number; places: Places };
const restOf = (at: ReturnType<typeof railsIn>[number]): Rest => ({
  width: widthOf(at.rail),
  places: placesIn(at),
});

/** The rails as they are first drawn in the state they are in: nothing plays. */
async function drawnAgain(root: HTMLElement) {
  await press(root, "Draw again");
  const rails = railsIn(root);
  for (const at of rails)
    await expect(at.rail.getAnimations({ subtree: true })).toEqual([]);
  await nextFrame();
  for (const at of rails)
    await expect(at.rail.getAnimations({ subtree: true })).toEqual([]);
  return rails.map(restOf);
}

/** What is not where it should be, by more than `within` pixels. */
const misplaced = (actual: Places, wanted: Places, within: number) =>
  Object.keys({ ...actual, ...wanted })
    .filter((at) => !(Math.abs(actual[at]! - wanted[at]!) <= within))
    .map((at) => `${at}: ${actual[at]?.toFixed(1)}, not ${wanted[at]?.toFixed(1)}`);

/** Every part is as far on its way as the rail's width is on its own, within
    2 px, and not past either end. */
async function expectInStep(
  at: ReturnType<typeof railsIn>[number],
  from: Rest,
  to: Rest,
  time: number | "end",
) {
  const { width, places } = restOf(at);
  const done = (width - from.width) / (to.width - from.width);
  const wanted: Places = {};
  const past: string[] = [];
  for (const [part, a] of Object.entries(from.places)) {
    const b = to.places[part]!;
    wanted[part] = a + (b - a) * done;
    const now = places[part]!;
    if (now < Math.min(a, b) - 0.5 || now > Math.max(a, b) + 0.5)
      past.push(`${part}: ${now.toFixed(1)}, between ${a.toFixed(1)} and ${b.toFixed(1)}`);
  }
  await expect({ rail: at.name, time, off: misplaced(places, wanted, 2), past }).toEqual({
    rail: at.name,
    time,
    off: [],
    past: [],
  });
}

/** Colours, and a badge that leaves, keep a time of their own: the rest is the
    glide. */
const glidesOf = (rail: HTMLElement) =>
  rail
    .getAnimations({ subtree: true })
    .filter(
      (a) => !/color|fill|stroke|gradient|opacity|^scale$/.test(
          (a as CSSTransition).transitionProperty,
        ),
    )
    .map((a) => ({
      property: (a as CSSTransition).transitionProperty,
      duration: Number(a.effect!.getComputedTiming().duration),
      easing: a.effect!.getComputedTiming().easing,
    }));

/** Once the rail has set off, its glide: one time and one curve, the width's. */
async function glideOf(rail: HTMLElement, isNew = (_: number) => true) {
  const width = () => glidesOf(rail).find((g) => g.property === "width");
  await waitFor(() => {
    if (!width() || !isNew(width()!.duration))
      throw new Error("the rail's width does not move");
  });
  await nextFrame();
  const { duration, easing } = width()!;
  await expect(
    glidesOf(rail).filter(
      (g) => Math.abs(g.duration - duration) > 0.1 || g.easing !== easing,
    ),
  ).toEqual([]);
  return duration;
}

/** Expanding and collapsing, each part goes straight from its place in one
    state to its place in the other, in step with the rail's width: left to
    right, right to left and narrow, with a count, a dot and no badge. The
    parts are the same ones all along, and the focus stays. */
export const ExpandsAndCollapses: Story = {
  render: () => <Rails />,
  play: async ({ canvasElement, step }) => {
    await document.fonts.ready;
    const collapsed = await drawnAgain(canvasElement);
    await press(canvasElement, "Toggle");
    const expanded = await drawnAgain(canvasElement);
    await press(canvasElement, "Toggle");
    await drawnAgain(canvasElement);

    const rails = railsIn(canvasElement);
    const mail = within(rails[0]!.rail).getByRole("button", { name: /Mail/ });
    mail.focus();
    const parts = partsOf(mail);

    for (const [act, from, to] of [
      ["expands", collapsed, expanded],
      ["collapses", expanded, collapsed],
    ] as const)
      await step(act, async () => {
        const held = hold();
        try {
          await press(canvasElement, "Toggle");
          for (const { rail } of rails)
            await expect(await glideOf(rail)).toBe(token("medium-2"));
          for (const time of [0, 20, 45, 80, 140, 220, "end"] as const) {
            held.at(time);
            for (const [i, at] of rails.entries()) {
              if (time === 0)
                await expect(misplaced(placesIn(at), from[i]!.places, 0.5)).toEqual([]);
              await expectInStep(at, from[i]!, to[i]!, time);
              if (time === "end")
                await expect(misplaced(placesIn(at), to[i]!.places, 0.5)).toEqual([]);
            }
          }
        } finally {
          held.release();
        }
        await expect(mail).toHaveFocus();
        await expect(mail).toHaveAttribute("aria-current", "page");
        await expect(mail).toHaveAccessibleName("Mail, 3");
        for (const [part, el] of Object.entries(partsOf(mail)))
          await expect({ part, same: el === parts[part as keyof typeof parts] }).toEqual({
            part,
            same: true,
          });
      });
  },
};

/** Turned back on its way, the rail and its parts leave from where they are
    and come back together, in the same shorter time. */
export const TurnsBackHalfWay: Story = {
  render: () => <Rails />,
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const start = await drawnAgain(canvasElement);
    const rails = railsIn(canvasElement);
    const held = hold();
    try {
      await press(canvasElement, "Toggle");
      for (const { rail } of rails) await glideOf(rail);
      // Early: the curve has most of its way behind it by the middle.
      held.at(40);
      const turned = rails.map(restOf);
      for (const [i, { width }] of turned.entries())
        await expect(width - start[i]!.width).toBeGreaterThan(20);

      await press(canvasElement, "Toggle");
      for (const { rail } of rails)
        await glideOf(rail, (duration) => duration < token("medium-2"));
      for (const time of [0, 10, 25, 50, "end"] as const) {
        held.at(time);
        for (const [i, at] of rails.entries()) {
          if (time === 0)
            await expect(misplaced(placesIn(at), turned[i]!.places, 0.5)).toEqual([]);
          await expectInStep(at, turned[i]!, start[i]!, time);
          if (time === "end")
            await expect(misplaced(placesIn(at), start[i]!.places, 0.5)).toEqual([]);
        }
      }
    } finally {
      held.release();
    }
  },
};

/** A count cleared by the act that turns the rail shrinks and fades in its
    own time, with the text it had, while it glides with the others. */
export const ABadgeLeavesAsTheRailGlides: Story = {
  render: () => <Rails />,
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const collapsed = await drawnAgain(canvasElement);
    await press(canvasElement, "Toggle");
    const expanded = await drawnAgain(canvasElement);
    await press(canvasElement, "Toggle");
    await drawnAgain(canvasElement);

    const rails = railsIn(canvasElement);
    const badges = rails.map(
      ({ rail }) => partsOf(within(rail).getByRole("button", { name: /Mail/ })).badge!,
    );
    const middle = (places: Places) =>
      (places["Mail's badge, start"]! + places["Mail's badge, end"]!) / 2;
    const held = hold();
    try {
      await press(canvasElement, "Clear and toggle");
      for (const [i, at] of rails.entries()) {
        const badge = badges[i]!;
        await waitFor(() => expect(badge).toHaveAttribute("data-exiting"));
        await glideOf(at.rail);
        await expect(badge.textContent).toBe("3");
        await expect(
          badge
            .getAnimations()
            .map((a) => [
              (a as CSSTransition).transitionProperty,
              a.effect!.getComputedTiming().endTime,
            ])
            .sort(),
        ).toEqual([
          ["opacity", token("short-4")],
          ["scale", token("short-4")],
        ]);
      }
      for (const time of [0, 45, 100]) {
        held.at(time);
        for (const [i, at] of rails.entries()) {
          const [from, to] = [collapsed[i]!, expanded[i]!];
          const { width, places } = restOf(at);
          const done = (width - from.width) / (to.width - from.width);
          const [a, b] = [middle(from.places), middle(to.places)];
          await expect(Math.abs(middle(places) - (a + (b - a) * done))).toBeLessThan(2);
        }
      }
    } finally {
      held.release();
    }
    await departed();
    for (const badge of badges) await expect(badge.isConnected).toBe(false);
  },
};

/** Beside more than the row holds, the rail keeps its width: its labels are
    placed over it and do not prop it open. */
export const KeepsItsWidthInACrowdedRow: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {[false, true].map((isExpanded) => (
        <div key={String(isExpanded)} className="flex h-40 w-96 overflow-hidden">
          <NavigationRail
            items={[{ id: "home", label: "Home", icon: Home }]}
            isExpanded={isExpanded}
            aria-label={isExpanded ? "Expanded" : "Collapsed"}
          />
          <div className="bg-surface-container w-[640px] min-w-[640px]" />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const width = (name: string) =>
      widthOf(within(canvasElement).getByRole("navigation", { name }));
    await expect({ collapsed: width("Collapsed"), expanded: width("Expanded") }).toEqual({
      collapsed: 96,
      expanded: 220,
    });
  },
};
