/**
 * What a move made by Motion does, frame by frame.
 *
 * `motion-reading.ts` judges a page by what the browser computed. Motion
 * (`glide.tsx`) computes its frames itself and writes them as inline styles,
 * so there is no transition and no animation to read: a glide of a second
 * would pass there. Here the move is played on a clock the test holds, and
 * each part's place is read at each frame.
 *
 *   const moves = await movesOf(chips, () => userEvent.click(add));
 *   expect(movesMisses(moves)).toEqual([]);
 *   expect(moves.get(chip)!.overshoot).toBeGreaterThan(1);
 *
 * `chips` finds the parts, and is asked again after the act, so that one the
 * act adds is read too. The rule itself is `motion-reading.ts`'s: its longest
 * time, and its list of the parts that may bounce.
 */
import {
  frameData,
  MotionGlobalConfig,
  processFrame,
  visualElementStore,
} from "motion/react";
import { waitFor } from "storybook/test";

import { LONGEST_MS, mayBounceOf } from "./motion-reading";
import { describeControl } from "./visible-focus";

/** Closer than this, in px, is there: a browser rounds a box. */
const NEAR = 0.5;
const FRAME_MS = 1000 / 60;
/** Read well past the limit, or a move that is too long would look still. */
const WATCHED_MS = 600;

export type Frame = { at: number; x: number; y: number; opacity: number };

export type Move = {
  /** Its place before the act; null for a part the act added. */
  start: Frame | null;
  /** Its last place: at rest, or as it left the page. */
  end: Frame;
  /** Every frame from the act on, `at` in ms. */
  path: Frame[];
  /** How far it goes past its end, in px, along the line it travels. */
  overshoot: number;
  /** When its overshoot is the greatest, in ms. */
  peakAt: number;
  /** From when on it stays at its end, faded or not, in ms. */
  restsAt: number;
  /** When it was off the page, in ms; null for a part that stays. */
  goneAt: number | null;
};

const frame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

const task = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });

const read = (el: Element, at: number): Frame => {
  const { x, y } = el.getBoundingClientRect();
  return { at, x, y, opacity: Number(getComputedStyle(el).opacity) };
};

const near = (a: Frame, b: Frame) =>
  Math.hypot(a.x - b.x, a.y - b.y) <= NEAR &&
  Math.abs(a.opacity - b.opacity) <= 0.01;

type Held = { projection?: { root: { isUpdateBlocked: () => boolean } } };

/** Once Motion would move each of these parts: its features are loaded, and
    250 ms have gone by since the window last changed size, as it does when a
    test's page opens. Until then nothing glides, and a test would read a
    jump.

    Two frames first. A story can be drawn, and its play begin, before the
    browser has told the page of its new size: Motion does not know yet that it
    must wait, and says that it would move. The first frame lays the page out
    at that size and the second begins by telling it.

    Then the fonts, which the page asks for as it is laid out: one that comes
    in the middle of a move changes the width of every part, and is read as a
    move of its own. */
export const held = async (parts: () => Iterable<Element>) => {
  await frame();
  await frame();
  await document.fonts.ready;
  await waitFor(() => {
    const waiting = [...parts()].filter((el) => {
      const { projection } = (visualElementStore.get(el) ?? {}) as Held;
      return projection?.root.isUpdateBlocked() !== false;
    });
    if (waiting.length)
      throw new Error(`Motion does not hold ${waiting.map(describeControl).join(", ")}`);
  });
};

/**
 * Plays `act` and every move it starts, and gives each part's. `during` runs
 * at each frame, before it is read, to do something in the middle of a move;
 * to wait there for the screen's own frame lets a CSS transition run beside it.
 */
export async function movesOf(
  parts: () => Iterable<Element>,
  act: () => unknown,
  { during }: { during?: (at: number) => unknown } = {},
): Promise<Map<Element, Move>> {
  await held(parts);
  const starts = new Map([...parts()].map((el) => [el, read(el, 0)]));
  const paths = new Map<Element, Frame[]>();
  const gone = new Map<Element, number>();

  MotionGlobalConfig.useManualTiming = true;
  const zero = performance.now();
  frameData.timestamp = zero;
  try {
    await act();
    // React draws, then Motion measures and starts: all at the held time.
    await frame();
    await frame();
    for (let i = 0; i * FRAME_MS <= WATCHED_MS; i++) {
      const at = i * FRAME_MS;
      await during?.(at);
      processFrame(zero + at);
      // What ended is taken off the page by a render of React's, a task or
      // two later. No frame is waited for: the clock is held, not the screen.
      await task();
      await task();
      for (const el of new Set([...starts.keys(), ...paths.keys(), ...parts()])) {
        if (gone.has(el)) continue;
        if (!el.isConnected) {
          gone.set(el, at);
          continue;
        }
        paths.set(el, [...(paths.get(el) ?? []), read(el, at)]);
      }
    }
  } finally {
    MotionGlobalConfig.useManualTiming = false;
  }

  const moves = new Map<Element, Move>();
  for (const el of new Set([...starts.keys(), ...paths.keys()])) {
    const start = starts.get(el) ?? null;
    const path = paths.get(el) ?? [];
    const end = path.at(-1) ?? start!;
    const goneAt = gone.get(el) ?? null;
    moves.set(el, {
      start,
      end,
      path,
      ...peakOf(start, path, end),
      restsAt:
        goneAt ??
        (path[path.findLastIndex((at) => !near(at, end)) + 1] ?? end).at,
      goneAt,
    });
  }
  return moves;
}

/** The furthest past `end`, seen along the line from `start` to it. */
function peakOf(start: Frame | null, path: Frame[], end: Frame) {
  const from = start ?? path[0] ?? end;
  const [dx, dy] = [end.x - from.x, end.y - from.y];
  const length = Math.hypot(dx, dy);
  let [overshoot, peakAt] = [0, 0];
  for (const { at, x, y } of path) {
    const past = length
      ? ((x - end.x) * dx + (y - end.y) * dy) / length
      : Math.hypot(x - end.x, y - end.y);
    if (past > overshoot) [overshoot, peakAt] = [past, at];
  }
  return { overshoot, peakAt };
}

/** A part whose place or opacity took a frame between its start and its end. */
const moved = ({ path, end }: Move) => path.some((at) => !near(at, end));

/**
 * What breaks the kit's motion rule, each by a line that names its part. An
 * act that moved nothing is a line of its own: a glide that never started
 * must not pass for one that is short. `reduced` says that the page asks for
 * reduced motion, where the first frame is the last.
 */
export function movesMisses(
  moves: Map<Element, Move>,
  { reduced = false }: { reduced?: boolean } = {},
): string[] {
  const misses: string[] = [];
  for (const [el, move] of moves) {
    const wrong = (what: string) => misses.push(`${describeControl(el)}: ${what}`);
    if (reduced) {
      if (moved(move) || move.goneAt)
        wrong("still moves under reduced motion");
      continue;
    }
    if (Math.round(move.restsAt) > LONGEST_MS)
      wrong(`moves for ${Math.round(move.restsAt)} ms`);
    if (move.overshoot > NEAR && !mayBounceOf(el).includes("translate"))
      wrong(`goes ${move.overshoot.toFixed(1)} px past its end`);
  }
  if (!reduced && ![...moves.values()].some(moved)) misses.push("nothing moved");
  return misses;
}
