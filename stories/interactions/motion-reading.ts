/**
 * Does anything on the page move longer than the kit's rule allows?
 *
 * The rule (`DESIGN.md`, "Motion"): a change moves once, from its cause;
 * nothing lasts past 350 ms with its delay, or loops, but the four parts that
 * say "working"; nothing overshoots, but the named properties of a few small
 * parts; under reduced motion everything is drawn at once.
 *
 * It is asked of what the browser computed, not of a class name and not of
 * the animations that happen to run: a transition no test plays is judged
 * like one that is played. Each element and its `::before` and `::after` are
 * read as they rest, and again with React Aria's `data-exiting` set, for the
 * length of the read, on whatever is drawn differently as it leaves. What
 * exists only under a hover, or in a part no story shows, is not read. Nor is
 * a move made by Motion (`glide.tsx`), which writes one style after another
 * and leaves nothing computed to judge: `motion-moves.ts` reads those.
 *
 * Used two ways: `.storybook/motion.setup.ts` asks it of every story, and a
 * `play` function asks it of what it opened (`motionMisses`). A `play` that
 * reads an overlay at rest waits for its entrance with `arrived`, one that
 * reads it as it moves holds the moment with `hold`, and one that ends by
 * closing something waits for it to leave with `departed`.
 */
import { expect, waitFor } from "storybook/test";

import { describeControl } from "./visible-focus";

/** The longest a change may take, its delay included. */
export const LONGEST_MS = 350;

/** What says "working" by moving, and may go on: the rule's four exceptions.
    A determinate ProgressIndicator is not one of them. */
const MAY_LOOP = [
  '[data-slot="loading-indicator"]',
  '[data-slot="progress-indicator"]:not([aria-valuenow])',
  '[data-slot="skeleton"]',
  '[data-slot="button-spinner"]',
].join(",");

/** What may pass its end and come back, by part (`data-slot`) and by property:
    corners, widths and positions. `scale` is left out of every part a person
    presses, since the press dip does not bounce. `padding-inline` is how a
    standard group's pressed button widens. Whatever the curve: a project may
    write its own. */
const MAY_BOUNCE: Record<string, readonly string[]> = {
  button: ["border-radius", "width", "padding-inline"],
  "icon-button": ["border-radius", "width", "padding-inline"],
  // An IconButton, under a name of its own.
  "grid-list-drag-handle": ["border-radius", "width", "padding-inline"],
  // Another: the cross of a surface that grew in place.
  "grow-surface-close": ["border-radius", "width", "padding-inline"],
  "switch-target": ["left", "translate"],
  "switch-handle": ["width", "height"],
  "fab-menu-fab": ["border-radius", "width", "height"],
  "fab-menu-item": ["border-radius", "width", "translate"],
  "bottom-navigation-indicator": ["width", "scale"],
  chip: ["translate"],
};

/** What `el` itself may bounce: neither its children nor its pseudo-elements. */
export const mayBounceOf = (el: Element) =>
  MAY_BOUNCE[el.getAttribute("data-slot") ?? ""] ?? [];

/** Storybook's own screens (its loader, its error page), hidden in the page. */
const STORYBOOKS_OWN = 'body > [class^="sb-"]';

/** The items of a computed list, whose functions hold commas of their own. */
const list = (value: string) =>
  value.split(/,(?![^(]*\))/).map((part) => part.trim());
const ms = (value: string) =>
  parseFloat(value) * (value.endsWith("ms") ? 1 : 1000);
const at = <T>(values: T[], i: number) => values[i % values.length]!;

/** A curve that passes its end and comes back. */
function overshoots(easing: string) {
  const [, name, args] = /^([\w-]+)\((.*)\)$/.exec(easing) ?? [];
  if (name === "cubic-bezier") {
    const [, y1, , y2] = args!.split(",").map(Number);
    return Math.min(y1!, y2!) < 0 || Math.max(y1!, y2!) > 1;
  }
  if (name === "linear")
    return args!.split(",").some((stop) => {
      const value = parseFloat(stop);
      return value < 0 || value > 1;
    });
  return false;
}

/** What is wrong with how `style` moves, the first thing met, or nothing: one
    utility times ten properties at once, and one line says it. A transition
    of a property in `mayBounce` may overshoot; an animation never may, since
    its style does not say what it moves. */
function judge(
  style: CSSStyleDeclaration,
  mayLoop: boolean,
  mayBounce: readonly string[],
  reduced: boolean,
) {
  const wrong: string[] = [];
  const one = (
    what: string,
    time: number,
    easing: string,
    { loops = false, bounces = false },
  ) => {
    if (time <= 0) return;
    if (reduced) wrong.push(`${what} still moves under reduced motion`);
    else if (mayLoop) return;
    else if (loops) wrong.push(`${what} repeats`);
    else if (time > LONGEST_MS) wrong.push(`${what} lasts ${Math.round(time)} ms`);
    else if (!bounces && overshoots(easing))
      wrong.push(`${what} overshoots`);
  };

  const properties = list(style.transitionProperty);
  const durations = list(style.transitionDuration).map(ms);
  const delays = list(style.transitionDelay).map(ms);
  const easings = list(style.transitionTimingFunction);
  properties.forEach((property, i) => {
    if (property === "none") return;
    one(
      `the transition of ${property}`,
      at(durations, i) + at(delays, i),
      at(easings, i),
      { bounces: mayBounce.includes(property) },
    );
  });

  const lengths = list(style.animationDuration).map(ms);
  const waits = list(style.animationDelay).map(ms);
  const counts = list(style.animationIterationCount).map((n) =>
    n === "infinite" ? Infinity : Number(n),
  );
  const curves = list(style.animationTimingFunction);
  list(style.animationName).forEach((name, i) => {
    if (name === "none" || at(lengths, i) === 0) return;
    const count = at(counts, i);
    one(
      `the animation ${name}`,
      at(lengths, i) * count + at(waits, i),
      at(curves, i),
      { loops: count > 1 },
    );
  });
  return wrong.slice(0, 1);
}

/**
 * Throws where the reader cannot see: a transition of 400 ms, added for the
 * length of the read, must be reported. Storybook stops every transition by a
 * style sheet while axe reads the page, and takes it away before the tests'
 * own hooks. Left there by an update, it would make every page read as still
 * and every story pass.
 */
function expectToSee(reduced: boolean) {
  const el = document.createElement("div");
  el.style.transition = "opacity 400ms";
  document.body.append(el);
  try {
    if (!judge(getComputedStyle(el), false, [], reduced).length)
      throw new Error(
        "the motion reader sees no transition on this page: a style sheet stops them all, Storybook's perhaps",
      );
  } finally {
    el.remove();
  }
}

/**
 * Everything in `root` that breaks the rule, each by a line that names it.
 * `reduced` says that the browser was asked for reduced motion, where nothing
 * may move: it is said and not asked of `matchMedia`, which a story may stand
 * in for. The page is left as it was found.
 */
export function motionMisses(
  root: Element = document.body,
  { reduced = false }: { reduced?: boolean } = {},
): string[] {
  const misses = new Set<string>();
  const read = (el: Element, state = "") => {
    const mayLoop = el.closest(MAY_LOOP) !== null;
    const mayBounce = mayBounceOf(el);
    for (const pseudo of [undefined, "::before", "::after"]) {
      const style = getComputedStyle(el, pseudo);
      if (pseudo && style.content === "none") continue;
      for (const wrong of judge(
        style,
        mayLoop,
        pseudo ? [] : mayBounce,
        reduced,
      ))
        misses.add(
          `${describeControl(el)}${pseudo ?? ""}${state}: ${wrong} (class "${(el.getAttribute("class") ?? "").slice(0, 80)}")`,
        );
    }
  };

  const before = new Set(document.getAnimations());
  expectToSee(reduced);
  try {
    const all = [root, ...root.querySelectorAll("*")].filter(
      (el) => !el.closest(STORYBOOKS_OWN),
    );
    for (const el of all) read(el);
    for (const el of all) {
      if (!el.getAttribute("class")?.includes("data-exiting:")) continue;
      if (el.hasAttribute("data-exiting")) continue;
      el.setAttribute("data-exiting", "");
      for (const part of [el, ...el.querySelectorAll("*")])
        read(part, " as it leaves");
      el.removeAttribute("data-exiting");
      // Computed once more, so that what the attribute started ends here.
      void getComputedStyle(el).opacity;
    }
  } finally {
    for (const animation of document.getAnimations())
      if (animation instanceof CSSTransition && !before.has(animation))
        animation.cancel();
  }
  return [...misses];
}

const frame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/**
 * What was found, once the entrance it is part of has ended: its box is then
 * the one it rests in, and it can be seen.
 *
 *   const dialog = await arrived(screen.findByRole("dialog"));
 */
export async function arrived<T extends Element>(found: Promise<T>) {
  const el = await found;
  for (;;) {
    // An overlay is placed in one frame and set off in the next.
    await frame();
    await frame();
    const moving: Animation[] = [];
    for (let at: Element | null = el; at; at = at.parentElement)
      moving.push(
        ...at.getAnimations().filter((a) => a instanceof CSSTransition),
      );
    if (!moving.length && !el.closest("[data-entering]")) return el;
    await Promise.allSettled(moving.map((a) => a.finished));
  }
}

/** A named duration, as the theme drawn now writes it. */
export const token = (name: string) => {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(`--md3-duration-${name}`)
    .trim();
  return parseFloat(value) * (value.endsWith("ms") ? 1 : 1000);
};

/** Pauses each transition as it starts, until `release` lets them end. */
export function hold() {
  // Kept: one put past its own end is no longer among the page's, and what
  // waits for it to finish would wait for ever.
  const paused = new Set<Animation>();
  const pause = () => {
    for (const animation of document.getAnimations()) {
      if (animation.playState !== "paused") animation.pause();
      paused.add(animation);
    }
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
      for (const animation of new Set([...paused, ...document.getAnimations()]))
        if (animation instanceof CSSTransition && animation.playState !== "idle")
          animation.finish();
    },
  };
}

/**
 * Once everything that was closed has left the page: what a `play` ends on
 * when its last act closes or replaces something.
 *
 *   await userEvent.keyboard("{Escape}");
 *   await departed();
 *
 * Storybook takes every transition away as soon as `play` returns, to hold the
 * page still for axe. React Aria, since 1.23, never removes what was leaving
 * when its transition is cancelled, so it would stay in the page and in the
 * story's pictures.
 */
export async function departed() {
  // What a key or a press closed starts to leave in the next frames.
  await frame();
  await frame();
  await waitFor(() =>
    expect(document.querySelector("[data-exiting]")).toBeNull(),
  );
}
