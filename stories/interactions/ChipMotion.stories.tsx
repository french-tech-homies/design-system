import type { Meta, StoryObj } from "@storybook/react-vite";
import { domLayout, LazyMotion, type Transition } from "motion/react";
import * as m from "motion/react-m";
import React, { type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, fireEvent, fn, userEvent, waitFor, within } from "storybook/test";

import Chip, {
  ChipGroup,
  ChipSet,
} from "@french-tech-homies/design-system/components/Chip";

import { held, type Move, movesMisses, movesOf } from "./motion-moves";
import { token } from "./motion-reading";

/**
 * Chips make room for each other (`glide.tsx`): what a set's chips do, frame
 * by frame, when one is added, removed or widens as it is selected. The first
 * story proves that the reader of these moves (`motion-moves.ts`) refuses what
 * the rule refuses, on parts that are not chips.
 */
const meta = {
  title: "MD3/Interactions/Chip motion",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/* ---- the reader -------------------------------------------------------- */

const BOUNCE = [0.42, 1.67, 0.21, 0.9] as const;

/** A square that goes 200 px to the right when it is pressed. */
function Mover({
  slot,
  transition,
}: {
  slot: string;
  transition: Transition;
}) {
  const [there, setThere] = React.useState(false);
  return (
    <LazyMotion features={domLayout} strict>
      <div className={`flex w-60 ${there ? "justify-end" : ""}`}>
        <m.button
          type="button"
          aria-label={slot}
          data-slot={slot}
          layout="position"
          transition={transition}
          onClick={() => setThere(!there)}
          className="size-10 bg-primary"
        />
      </div>
    </LazyMotion>
  );
}

export const TheReaderRefuses: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <Mover slot="long" transition={{ duration: 0.5, ease: "linear" }} />
      <Mover slot="bouncing" transition={{ duration: 0.35, ease: BOUNCE }} />
      <Mover slot="chip" transition={{ duration: 0.35, ease: BOUNCE }} />
      <Mover slot="plain" transition={{ duration: 0.2, ease: "linear" }} />
      <Mover slot="instant" transition={{ type: false }} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const play = async (name: string, act = true) => {
      const part = canvas.getByRole("button", { name });
      const moves = await movesOf(
        () => [part],
        () => act && fireEvent.click(part),
      );
      return { moves, move: moves.get(part)! };
    };

    const long = await play("long");
    await expect(movesMisses(long.moves)).toEqual([
      expect.stringContaining("moves for 500 ms"),
    ]);

    const bouncing = await play("bouncing");
    await expect(movesMisses(bouncing.moves)).toEqual([
      expect.stringMatching(/goes 1\d\.\d px past its end/),
    ]);
    await expect(bouncing.move.overshoot).toBeGreaterThan(200 * 0.05);
    await expect(bouncing.move.peakAt).toBeGreaterThan(80);
    await expect(bouncing.move.peakAt).toBeLessThan(250);
    // The same move, on a part that may.
    const chip = await play("chip");
    await expect(movesMisses(chip.moves)).toEqual([]);
    await expect(chip.move.overshoot).toBeCloseTo(bouncing.move.overshoot, 1);

    const plain = await play("plain");
    await expect(movesMisses(plain.moves)).toEqual([]);
    await expect(plain.move.end.x - plain.move.start!.x).toBeCloseTo(200, 0);
    await expect(plain.move.restsAt).toBeCloseTo(200, -1);
    await expect(movesMisses(plain.moves, { reduced: true })).toEqual([
      expect.stringContaining("still moves under reduced motion"),
    ]);

    const instant = await play("instant");
    await expect(instant.move.end.x - instant.move.start!.x).toBeCloseTo(200, 0);
    await expect(movesMisses(instant.moves, { reduced: true })).toEqual([]);
    await expect(movesMisses(instant.moves)).toEqual(["nothing moved"]);
    const nothing = await play("plain", false);
    await expect(movesMisses(nothing.moves)).toEqual(["nothing moved"]);
  },
};

/* ---- the sets ---------------------------------------------------------- */

const NAMES = ["Ada", "Grace", "Linus", "Margaret", "Barbara", "Edsger"];

/** A set, and what a page does to it. "Grace" is the second chip, and the one
    that is removed and put back. */
function Changing({
  className,
  render,
  children,
}: {
  className?: string;
  render: (names: string[]) => ReactNode;
  children?: ReactNode;
}) {
  const [names, setNames] = React.useState(NAMES);
  const [open, setOpen] = React.useState(false);
  const [, again] = React.useReducer((n: number) => n + 1, 0);
  const without = names.filter((name) => name !== "Grace");
  const buttons: [string, () => void][] = [
    ["Add", () => setNames(["Alan", ...names])],
    ["Remove", () => setNames(without)],
    ["Remove last", () => setNames(names.slice(0, -1))],
    ["Put back", () => setNames(NAMES)],
    ["Render", again],
    [
      "Open and remove",
      () => {
        setOpen(true);
        setNames(without);
      },
    ],
  ];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        {buttons.map(([name, act]) => (
          <button key={name} type="button" onClick={act}>
            {name}
          </button>
        ))}
      </div>
      {open && <div className="h-25" />}
      <div className={className}>{render(names)}</div>
      {children}
    </div>
  );
}

const filters = (names: string[]) => (
  <ChipGroup aria-label="People" selectionMode="multiple">
    {names.map((name) => (
      <Chip key={name} id={name} variant="filter">
        {name}
      </Chip>
    ))}
  </ChipGroup>
);

const ONE_ROW = "w-150";
const ROWS = "w-64";

const setIn = (root: Element) =>
  root.querySelector<HTMLElement>('[data-slot="chip-set"], [role="toolbar"]')!;
const chipsIn = (root: Element) => () =>
  root.querySelectorAll<HTMLElement>('[data-slot="chip"]');
const named = (root: Element, name: string) =>
  [...chipsIn(root)()].find((chip) => chip.textContent === name)!;
const press = (root: Element, name: string) => () =>
  fireEvent.click(within(root as HTMLElement).getByRole("button", { name }));

const furthest = (off: number[]) => Math.max(...off.map(Math.abs));
const length = ({ start, end }: Move) =>
  start ? Math.hypot(end.x - start.x, end.y - start.y) : 0;

/** Of the theme drawn now: a preset may write a flat curve. */
const bounces = () =>
  Number(
    getComputedStyle(document.documentElement)
      .getPropertyValue("--md-sys-motion-easing-expressive-fast-spatial")
      .split(",")[1],
  ) > 1;

/** Each neighbour starts where it was, goes past its new place where the
    theme bounces, and rests there in time. */
async function expectToGlide(
  moves: Map<Element, Move>,
  { bounce, time }: { bounce: boolean; time: number },
) {
  await expect(movesMisses(moves)).toEqual([]);
  const glided = [...moves].filter(([, move]) => length(move) > 5);
  await expect(glided.length).toBeGreaterThan(0);
  for (const [el, move] of glided) {
    const far = length(move);
    const first = move.path[0]!;
    await expect(Math.hypot(first.x - move.start!.x, first.y - move.start!.y)).toBeLessThan(1);
    if (bounce) {
      await expect(move.overshoot).toBeGreaterThan(far * 0.05);
      await expect(move.overshoot).toBeLessThan(far * 0.12);
    } else await expect(move.overshoot).toBeLessThan(0.5);
    await expect(Math.floor(move.restsAt)).toBeLessThanOrEqual(time);
    // Where the layout has it, and not where a transform left it.
    const box = (el as HTMLElement).offsetParent!.getBoundingClientRect();
    const { offsetLeft, offsetTop } = el as HTMLElement;
    await expect(Math.abs(move.end.x - box.x - offsetLeft)).toBeLessThan(1);
    await expect(Math.abs(move.end.y - box.y - offsetTop)).toBeLessThan(1);
  }
  return glided.map(([, move]) => move);
}

/** Adds, removes, puts back and selects, and holds each to the glide. */
async function expectEachChangeToGlide(root: HTMLElement, rows: boolean) {
  const look = { bounce: bounces(), time: token("medium-3") };
  const chips = chipsIn(root);
  for (const act of [
    press(root, "Remove"),
    press(root, "Put back"),
    press(root, "Add"),
    // It gains its check, and widens.
    () => userEvent.click(named(root, "Ada")),
  ]) {
    const moves = await expectToGlide(await movesOf(chips, act), look);
    const across = moves.some(({ start, end }) => start!.y !== end.y);
    if (!rows) await expect(across).toBe(false);
  }
  await expect(named(root, "Ada")).toHaveAttribute("aria-pressed", "true");
}

/** On one row, then across rows. A chip that comes in is at its place at
    once: it has nowhere to come from. */
export const ChipsMakeRoom: Story = {
  render: () => <Changing className={ONE_ROW} render={filters} />,
  play: ({ canvasElement }) => expectEachChangeToGlide(canvasElement, false),
};

export const ChipsMakeRoomAcrossRows: Story = {
  render: () => <Changing className={ROWS} render={filters} />,
  play: async ({ canvasElement }) => {
    const chips = chipsIn(canvasElement);
    const moves = await movesOf(chips, press(canvasElement, "Remove"));
    await expect(
      [...moves.values()].some((move) => move.start!.y - move.end.y > 30),
    ).toBe(true);
    await movesOf(chips, press(canvasElement, "Put back"));
    await expectEachChangeToGlide(canvasElement, true);
  },
};

/** A look that wants no bounce writes a flat curve, and edits no component. */
export const ALookWithNoBounce: Story = {
  render: () => (
    <div
      style={
        {
          "--md-sys-motion-easing-expressive-fast-spatial":
            "cubic-bezier(0.4, 0, 0.2, 1)",
          "--md3-duration-medium-3": "0.2s",
        } as React.CSSProperties
      }
    >
      <Changing className={ONE_ROW} render={filters} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectToGlide(
      await movesOf(chipsIn(canvasElement), press(canvasElement, "Remove")),
      { bounce: false, time: 200 },
    );
  },
};

const guests = (names: string[]) => (
  <ChipSet role="group" aria-label="Guests">
    {names.map((name) => (
      <Chip key={name} variant="input" onPress={fn()} onRemove={fn()}>
        {name}
      </Chip>
    ))}
    {names.includes("Grace") && (
      <>
        <Chip>Together</Chip>
        <Chip>In a fragment</Chip>
      </>
    )}
  </ChipSet>
);

/**
 * The chip that is removed fades where it was, out of the flow and inert, and
 * is gone in 200 ms: a filter chip, and an input chip of two buttons, whole.
 * One that is put back before then is itself again.
 */
export const AChipLeaves: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      <Changing className={ONE_ROW} render={filters} />
      <Changing className="w-200" render={guests} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const root of canvasElement.firstElementChild!.children) {
      const chips = chipsIn(root);
      const grace = named(root, "Grace");
      const seen: string[] = [];
      const moves = await movesOf(chips, press(root, "Remove"), {
        during: (at) => {
          if (at > 80 && at < 120)
            seen.push(getComputedStyle(grace).position, String(grace.inert));
        },
      });
      await expect(new Set(seen)).toEqual(new Set(["absolute", "true"]));
      await expect(movesMisses(moves)).toEqual([]);
      const { start, path, goneAt } = moves.get(grace)!;
      await expect(goneAt).not.toBeNull();
      // A frame more: the page is read after the one that ends it.
      await expect(goneAt!).toBeLessThanOrEqual(token("short-4") + 17);
      const fades = path.map((at) => at.opacity);
      await expect(fades).toEqual(fades.toSorted((a, b) => b - a));
      await expect(
        path.filter((at) => Math.hypot(at.x - start!.x, at.y - start!.y) > 0.5),
      ).toEqual([]);
      await expect(path.at(-1)!.opacity).toBeLessThan(0.5);

      await movesOf(chips, press(root, "Put back"));
      const back = await movesOf(chips, press(root, "Remove"), {
        during: async (at) => {
          if (at > 90 && at < 110) await press(root, "Put back")();
        },
      });
      const again = named(root, "Grace");
      await expect(again.inert).toBe(false);
      await expect(back.get(again)!.end.opacity).toBe(1);
      await expect(again).toBeVisible();
    }
  },
};

/** The page renders and a chip is pressed in the middle of a glide; and the
    page above the set opens in the commit that removes a chip. */
export const TheGlideIsNotDisturbed: Story = {
  render: () => <Changing className={ONE_ROW} render={filters} />,
  play: async ({ canvasElement }) => {
    const chips = chipsIn(canvasElement);
    const remove = press(canvasElement, "Remove");
    const linus = named(canvasElement, "Linus");
    const alone = (await movesOf(chips, remove)).get(linus)!;
    await movesOf(chips, press(canvasElement, "Put back"));
    const rendered = (
      await movesOf(chips, remove, {
        during: async (at) => {
          if (at > 90 && at < 110) await press(canvasElement, "Render")();
        },
      })
    ).get(linus)!;
    await expect(rendered.path.length).toBe(alone.path.length);
    await expect(
      furthest(rendered.path.map((at, i) => at.x - alone.path[i]!.x)),
    ).toBeLessThan(0.5);

    // The chip dips and comes back as its neighbours glide: it keeps its
    // place, less what a dip of 3 % takes at its edge.
    await movesOf(chips, press(canvasElement, "Put back"));
    const ada = named(canvasElement, "Ada");
    const user = userEvent.setup();
    await user.pointer({ keys: "[MouseLeft>]", target: ada });
    await waitFor(() => expect(getComputedStyle(ada).scale).toBe("0.97"));
    const pressed = await movesOf(
      chips,
      () => user.pointer({ keys: "[/MouseLeft]", target: ada }),
      {
        during: async (at) => {
          // The dip is the browser's, and runs on its clock.
          await new Promise((resolve) => requestAnimationFrame(resolve));
          // Pressed on its way, a chip still answers.
          if (at > 90 && at < 110) await user.click(linus);
        },
      },
    );
    await expect(ada).toHaveAttribute("aria-pressed", "true");
    await expect(linus).toHaveAttribute("aria-pressed", "true");
    const { path, end } = pressed.get(ada)!;
    await expect(furthest(path.map((at) => at.x - end.x))).toBeLessThan(
      ada.offsetWidth * 0.015 + 0.5,
    );

    // Held down as it glides, a chip dips on its way and leaves neither its
    // path nor its place.
    await movesOf(chips, () => user.click(ada));
    const free = (await movesOf(chips, () => user.click(ada))).get(linus)!;
    await movesOf(chips, () => user.click(ada));
    const dips = new Set<string>();
    const dipped = (
      await movesOf(chips, () => user.click(ada), {
        during: async (at) => {
          await new Promise((resolve) => requestAnimationFrame(resolve));
          if (at > 40 && at < 60)
            await user.pointer({ keys: "[MouseLeft>]", target: linus });
          if (at > 160 && at < 300) dips.add(getComputedStyle(linus).scale);
        },
      })
    ).get(linus)!;
    await expect(length(free)).toBeGreaterThan(15);
    await expect([...dips]).toContain("0.97");
    const edge = linus.offsetWidth * 0.015 + 0.5;
    await expect(
      furthest(dipped.path.map((at, i) => at.x - free.path[i]!.x)),
    ).toBeLessThan(edge);
    await expect(
      Math.abs(
        dipped.end.x -
          linus.offsetParent!.getBoundingClientRect().x -
          linus.offsetLeft,
      ),
    ).toBeLessThan(edge);
    await user.pointer({ keys: "[/MouseLeft]", target: linus });
    await expect(linus).toHaveAttribute("aria-pressed", "false");

    // The set jumps with the page, and its chips stay on its row.
    const set = setIn(canvasElement);
    const moves = await movesOf(
      () => [set, ...chips()],
      press(canvasElement, "Open and remove"),
    );
    const box = moves.get(set)!;
    await expect(box.end.y - box.start!.y).toBeGreaterThan(100);
    const chip = moves.get(linus)!;
    const row = chip.start!.y - box.start!.y;
    await expect(
      furthest(chip.path.map((at, i) => at.y - box.path[i]!.y - row)),
    ).toBeLessThan(0.5);
    await expect(chip.end.x).toBeLessThan(chip.start!.x - 20);
  },
};

/** Switched on a page already drawn, reduced motion draws the next change at
    once, the fade included. */
export const ReducedMotionIsAtOnce: Story = {
  render: () => <Changing className={ROWS} render={filters} />,
  play: async ({ canvasElement }) => {
    const chips = chipsIn(canvasElement);
    await held(chips);
    // The runner's browser alone can switch the setting.
    if (!("__vitest_browser__" in globalThis)) return;
    const { commands } = (await import("vitest/browser")) as unknown as {
      commands: { reducedMotion: (on: boolean) => Promise<void> };
    };
    const grace = named(canvasElement, "Grace");
    await commands.reducedMotion(true);
    try {
      const moves = await movesOf(chips, press(canvasElement, "Remove"));
      await expect(movesMisses(moves, { reduced: true })).toEqual([]);
      await expect(moves.get(grace)!.goneAt).toBe(0);
      await expect([...moves.values()].some((m) => length(m) > 5)).toBe(true);
    } finally {
      await commands.reducedMotion(false);
    }
    const moves = await movesOf(chips, press(canvasElement, "Put back"));
    await expect(movesMisses(moves)).toEqual([]);
  },
};

/** A box that scrolls and just fits its set has nothing to scroll sideways
    while the chips glide. */
export const TheBounceScrollsNothing: Story = {
  render: () => (
    <Changing
      render={(names) => (
        <div data-testid="box" className="w-fit overflow-x-auto">
          {filters(names)}
        </div>
      )}
    />
  ),
  play: async ({ canvasElement }) => {
    const box = within(canvasElement).getByTestId("box");
    for (const act of ["Remove last", "Put back", "Add"]) {
      const seen = new Set<number>();
      const moves = await movesOf(
        chipsIn(canvasElement),
        press(canvasElement, act),
        { during: () => seen.add(box.scrollWidth - box.clientWidth) },
      );
      // What a chip that comes or goes at the end moves is itself alone.
      if (act === "Add") await expect(movesMisses(moves)).toEqual([]);
      await expect([...seen]).toEqual([0]);
    }
  },
};

/** The first chip touches the set's edge, and its ring is drawn outside it:
    the picture holds the ring whole. */
export const TheFocusRingIsWhole: Story = {
  render: () => <div className="p-4">{filters(NAMES)}</div>,
  play: async ({ canvasElement }) => {
    await userEvent.tab();
    await expect(named(canvasElement, "Ada")).toHaveFocus();
    await expect(getComputedStyle(setIn(canvasElement)).overflow).toBe("visible");
  },
};

/** One row that scrolls, at its end: when its last chip goes, the row is
    shorter at once and the others glide once, in time. */
export const AScrolledRowGlidesOnce: Story = {
  render: () => (
    <Changing
      className={ROWS}
      render={(names) => (
        <ChipGroup aria-label="People" selectionMode="multiple" isScrollable>
          {names.map((name) => (
            <Chip key={name} id={name} variant="filter">
              {name}
            </Chip>
          ))}
        </ChipGroup>
      )}
    />
  ),
  play: async ({ canvasElement }) => {
    const row = setIn(canvasElement);
    row.scrollLeft = row.scrollWidth;
    const before = row.scrollLeft;
    await expect(before).toBeGreaterThan(100);
    const last = named(canvasElement, "Edsger");
    const moves = await movesOf(
      chipsIn(canvasElement),
      press(canvasElement, "Remove last"),
    );
    await expect(movesMisses(moves)).toEqual([]);
    await expect(moves.get(last)!.goneAt).toBeGreaterThan(100);
    const barbara = moves.get(named(canvasElement, "Barbara"))!;
    await expect(barbara.end.x - barbara.start!.x).toBeCloseTo(
      before - row.scrollLeft,
      0,
    );
    await expect(length(barbara)).toBeGreaterThan(40);
  },
};

const both = (names: string[]) => (
  <>
    {filters(names)}
    {guests(names)}
  </>
);

/**
 * Drawn on a server, a set hydrates in place. And in the task it is drawn in,
 * before Motion's features can have loaded, it works and does not glide.
 */
export const WithoutMotionYet: Story = {
  render: () => <div data-testid="host" />,
  play: async ({ canvasElement }) => {
    const host = within(canvasElement).getByTestId("host");
    host.innerHTML = renderToString(both(NAMES));
    const drawn = [...chipsIn(host)()];
    await expect(drawn).toHaveLength(NAMES.length * 2 + 2);
    const errors: unknown[] = [];
    const hydrated = hydrateRoot(host, both(NAMES), {
      onRecoverableError: (error) => errors.push(error),
    });
    await held(chipsIn(host));
    await expect(errors).toEqual([]);
    await expect([...chipsIn(host)()]).toEqual(drawn);
    hydrated.unmount();

    const root = createRoot(host);
    // Read in the task that draws it, and judged after it.
    flushSync(() => root.render(filters(NAMES)));
    const opacity = getComputedStyle(named(host, "Grace")).opacity;
    const last = named(host, "Edsger");
    flushSync(() => last.click());
    const pressed = last.getAttribute("aria-pressed");
    flushSync(() => root.render(filters(NAMES.slice(1))));
    // The next frame, where one that faded would be there for twelve.
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const left = [...chipsIn(host)()].map((chip) => chip.textContent);
    const first = named(host, "Grace");
    const [x, transform] = [first.offsetLeft, first.style.transform];
    await expect({ opacity, pressed, left, x }).toEqual({
      opacity: "1",
      pressed: "true",
      left: NAMES.slice(1),
      x: 0,
    });
    await expect(["", "none"]).toContain(transform);
    // Left there: it is the story's picture.
  },
};

const animated = { start: 0 };

/** What a chip takes from a project still reaches its element in a set. */
export const AChipInASetKeepsItsProps: Story = {
  render: () => (
    <ChipSet aria-label="Places" role="group">
      <Chip href="#open">Open</Chip>
      <Chip href="#closed" isDisabled>
        Closed
      </Chip>
      <Chip
        // Typed by no variant, and handed on by each.
        {...{
          ref: (el: Element | null) => el?.setAttribute("data-reached", ""),
        }}
        style={({ isDisabled }) => ({ order: isDisabled ? 1 : 2 })}
        onAnimationStart={() => animated.start++}
      >
        Styled
      </Chip>
      <Chip render={(props) => <button {...props} data-own="" />}>Own</Chip>
    </ChipSet>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("link", { name: "Open" })).toHaveAttribute(
      "href",
      "#open",
    );
    // React Aria draws a disabled link as a span with the role.
    await expect(canvas.getByRole("link", { name: "Closed" }).tagName).toBe("SPAN");
    const styled = canvas.getByRole("button", { name: "Styled" });
    await expect(styled).toHaveAttribute("data-reached");
    await expect(getComputedStyle(styled).order).toBe("2");
    const before = animated.start;
    await fireEvent.animationStart(styled);
    await expect(animated.start).toBe(before + 1);
    await expect(canvas.getByRole("button", { name: "Own" })).toHaveAttribute(
      "data-own",
    );
  },
};
