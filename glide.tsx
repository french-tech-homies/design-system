"use client";

/**
 * How the kit uses Motion, and the only file that imports it.
 *
 * CSS animates what an element looks like, not a change of its place in the
 * layout: when a chip is removed, the others jump. What makes room glides
 * with Motion instead, by three parts used together:
 *
 *   <GlideSet className={glideBounce}>        the set's box
 *     <GlideChildren>{children}</GlideChildren>   a removed child leaves
 *   </GlideSet>
 *
 * and in each child, `useGliding` (a React Aria component's `render`) or
 * `<GlidePart>`. Outside a set both draw the plain element.
 *
 * - **Loading.** Motion's light form (`m`) comes with the page and its
 *   features after it (`glide-features.ts`). Until they are there, or if they
 *   never are, a child is at its place and one that is removed goes at once.
 * - **Timing.** It is the theme's, never a number here: four variables on the
 *   set's box (`--glide-time`, `--glide-ease`, `--leave-time`,
 *   `--leave-ease`), read as each move starts. A set brings its own as
 *   classes, like `glideBounce`. A Motion spring would not follow a theme that
 *   writes a flat curve.
 * - **Reduced motion.** Those classes are under `motion-safe:`. With reduced
 *   motion the variables have no value, and no value is drawn at once: fades
 *   too, and from the next move when the setting changes on a drawn page.
 * - **Only the place moves.** `layout="position"`: a child that changes size
 *   has its new size at once, since scaling it would stretch its text.
 */
import {
  AnimatePresence,
  LazyMotion,
  type HTMLMotionProps,
  type Transition,
  useComposedRefs,
} from "motion/react";
import * as m from "motion/react-m";
import {
  Children,
  type ComponentProps,
  createContext,
  isValidElement,
  type JSX,
  type ReactNode,
  useContext,
  useState,
} from "react";

/** A set whose children bounce as they make room, and fade as they leave. */
export const glideBounce = [
  "motion-safe:[--glide-time:var(--md3-duration-medium-3)]",
  "motion-safe:[--glide-ease:var(--md-sys-motion-easing-expressive-fast-spatial)]",
  "motion-safe:[--leave-time:var(--md3-duration-short-4)]",
  "motion-safe:[--leave-ease:var(--md-sys-motion-easing-emphasized-accelerate)]",
].join(" ");

const loadFeatures = () => import("./glide-features").then((f) => f.default);

const seconds = (time: string) =>
  (parseFloat(time) || 0) / (time.endsWith("ms") ? 1000 : 1);

/** Motion takes a bezier's four numbers. Any other curve is drawn linear. */
function easeOf(curve: string) {
  const [x1, y1, x2, y2, ...more] =
    /^cubic-bezier\((.*)\)$/.exec(curve)?.[1]?.split(",").map(Number) ?? [];
  return y2 === undefined || more.length
    ? ("linear" as const)
    : ([x1!, y1!, x2!, y2] as const);
}

/** Read from the set's box when Motion asks, which is as a move starts:
    never while React renders, and always the theme drawn now. */
function timing(box: () => Element | null, of: "glide" | "leave") {
  const read = (name: string) => {
    const el = box();
    return el
      ? getComputedStyle(el).getPropertyValue(`--${of}-${name}`).trim()
      : "";
  };
  return {
    get type() {
      return read("time") ? "tween" : false;
    },
    get duration() {
      return seconds(read("time"));
    },
    get ease() {
      return easeOf(read("ease"));
    },
  } as Transition;
}

type Timing = { glide: Transition; leave: Transition };

/** A set's timings, and the ref that gives them its box. */
function newTiming() {
  let box: Element | null = null;
  const boxOf = () => box;
  return {
    ref: (el: HTMLDivElement | null) => void (box = el),
    glide: timing(boxOf, "glide"),
    leave: timing(boxOf, "leave"),
  };
}

const SetTiming = createContext<Timing | null>(null);

/** DOM events whose names Motion takes for its own: heard in the capture
    phase instead, they still reach whoever asked for them. */
const TAKEN = ["onAnimationStart", "onDrag", "onDragStart", "onDragEnd"] as const;

function domProps<Tag extends "div" | "button" | "a" | "span">(
  props: JSX.IntrinsicElements[Tag],
) {
  const own: Record<string, unknown> = { ...props };
  for (const name of TAKEN) {
    if (!own[name]) continue;
    own[`${name}Capture`] ??= own[name];
    delete own[name];
  }
  return own as HTMLMotionProps<Tag>;
}

/**
 * The box of a set. Its own place is laid out by Motion too, and changes at
 * once: a child then glides relative to the box, and stays still in it when
 * the page around it moves. (Motion's `layoutRoot` says the same, and makes a
 * child that renders again during its glide jump.)
 *
 * It must be positioned (`relative`), since a child that leaves is placed
 * against it.
 */
export function GlideSet({ ref, ...props }: ComponentProps<"div">) {
  const [set] = useState(newTiming);
  const composed = useComposedRefs<HTMLDivElement>(set.ref, ref ?? null);
  return (
    <LazyMotion features={loadFeatures} strict>
      <SetTiming.Provider value={set}>
        <m.div
          {...domProps<"div">(props)}
          ref={composed}
          layout="position"
          transition={{ type: false }}
        />
      </SetTiming.Provider>
    </LazyMotion>
  );
}

/** Takes no ref, on purpose. Motion lifts out of the flow what a child's ref
    reaches, which may be a part inside it, and throws on a fragment. With no
    ref it lifts the child's outermost Motion element. */
const Kept = ({ children }: { children?: ReactNode }) => <>{children}</>;

/** A set's children: one that is removed stays until it has faded, inert and
    out of the flow. Only a direct child can leave. */
export function GlideChildren({ children }: { children?: ReactNode }) {
  if (!useContext(SetTiming)) return children;
  return (
    <AnimatePresence initial={false} mode="popLayout">
      {Children.toArray(children).map((child, i) => (
        <Kept key={isValidElement(child) ? child.key : i}>{child}</Kept>
      ))}
    </AnimatePresence>
  );
}

const parts = { button: m.button, a: m.a, span: m.span };
type PartTag = keyof typeof parts;

/** An element that glides to its new place in the set around it. */
export function GlidePart<Tag extends PartTag>({
  tag,
  ...props
}: { tag: Tag } & JSX.IntrinsicElements[Tag]) {
  const set = useContext(SetTiming);
  const dom = props as JSX.IntrinsicElements["button"];
  if (!set) {
    const Plain = tag as "button";
    return <Plain {...dom} />;
  }
  const Part = parts[tag] as typeof m.button;
  return (
    <Part
      {...domProps<"button">(dom)}
      layout="position"
      // `default` is the fade's: also of one put back while it leaves.
      transition={{ layout: set.glide, default: set.leave }}
      exit={{ opacity: 0, transition: set.leave }}
    />
  );
}

/**
 * The `render` of a React Aria component that glides in the set around it. A
 * `render` of the caller's own is kept, and that one does not glide.
 *
 *   <Button {...props} render={useGliding("button", props.render)} />
 */
export function useGliding<Tag extends PartTag, Render = undefined>(
  tag: Tag,
  own?: Render,
) {
  const inSet = useContext(SetTiming) !== null;
  if (own || !inSet) return own;
  return (props: JSX.IntrinsicElements[Tag]) => (
    <GlidePart {...props} tag={tag} />
  );
}
