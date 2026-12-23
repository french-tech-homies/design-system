"use client";

import React from "react";
import {
  Button as AriaButton,
  type ButtonRenderProps as AriaButtonRenderProps,
  Link as AriaLink,
} from "react-aria-components";

import { Badge, hasBadge } from "./Badge";
import {
  destinationName,
  type NavigationItem,
} from "./BottomNavigation";
import { useLeaving } from "../motion";
import StateLayer from "../primitives/StateLayer";
import { Label } from "../primitives/Typography";
import { focusRing, tv } from "../utils";

/**
 * How the rail and its destinations go from one state to the other: one time
 * and one curve for the width and for all that moves with it, so that nothing
 * drifts, and so that a rail turned back on its way comes back as one. Each
 * part names what it moves. A part that also changes colour (`indicator`,
 * `label`) keeps `short-4` for that, first in its lists.
 *
 * Both places of a part are fixed lengths from an edge of the rail that the
 * width moves. Never a percentage of a box that is itself easing: the part
 * would bulge past its end on the way. A `translate` in per cent is of the
 * part's own size, which is how one of unknown width is centred.
 */
const glide = "motion-reduce:transition-none duration-medium-2 ease-emphasized";

const styles = tv({
  slots: {
    // `…container.color` = surface, elevation 0, square corners. It does not
    // shrink in a row: its labels are placed over it, and do not prop it open.
    base: [
      "bg-surface flex h-full shrink-0 flex-col transition-[width]",
      glide,
    ],
    // `…collapsed.top-space` / `…expanded.top-space`.
    header: "flex shrink-0 flex-col items-center gap-2 px-3 pt-11 pb-10",
    list: "flex list-none flex-col",
    item: "",
    // Its side space is what gives the pill its width.
    destination: [
      focusRing(),
      "flex w-full flex-col justify-center transition-[height,padding]",
      glide,
    ],
    // Does not clip, so a badge on the icon may reach past the pill, and the
    // label under it. The icon is 16dp from its start in both states
    // (`…full-width.leading-space`; (56 - 24) / 2), and so rides it.
    indicator: [
      "relative flex shrink-0 items-center rounded-shape-full px-4",
      "transition-[background-color,height,margin] motion-reduce:transition-none",
      "duration-[var(--md3-duration-short-4),var(--md3-duration-medium-2),var(--md3-duration-medium-2)]",
      "ease-[var(--default-transition-timing-function),var(--md-sys-motion-easing-emphasized),var(--md-sys-motion-easing-emphasized)]",
    ],
    // The icon's 24dp box, which a badge is anchored on.
    iconBox: "relative flex shrink-0",
    icon: "transition-colors motion-reduce:transition-none duration-short-4",
    // The label's line and a large badge's: under the pill, then beside the
    // icon in it.
    text: ["absolute flex items-center transition-[inset,height]", glide],
    // What the badge leaves of the line, which cuts a long label.
    labelBox: "flex min-w-0 flex-1",
    // Where the label is in it: centred, then at its start.
    labelPlace: [
      "relative flex min-w-0 max-w-full transition-[inset-inline-start,translate]",
      glide,
    ],
    // Its text is laid out at its size in every frame, never scaled. Its box is
    // as wide as the text: a pixel a side keeps what cuts a long label from
    // shaving the edge of a letter.
    label: [
      "-mx-px truncate px-px",
      "transition-[color,font-size,line-height,letter-spacing] motion-reduce:transition-none",
      "duration-[var(--md3-duration-short-4),var(--md3-duration-medium-2),var(--md3-duration-medium-2),var(--md3-duration-medium-2)]",
      "ease-[var(--default-transition-timing-function),var(--md-sys-motion-easing-emphasized),var(--md-sys-motion-easing-emphasized),var(--md-sys-motion-easing-emphasized)]",
    ],
    // Where a large badge is: on the icon, then at the pill's trailing edge.
    // Around the `Badge` and not on it: its exit has a transition of its own.
    badgePlace: [
      "flex shrink-0 transition-[inset-inline-end,translate,margin]",
      glide,
    ],
  },
  variants: {
    isExpanded: {
      // `…collapsed.container.width` (96dp) — the narrow case is a compound.
      false: {
        base: "w-24",
        // `…item.container.height` 64dp, `…collapsed.item.vertical-space` 4dp.
        destination: "h-16 px-5",
        // `…item.vertical.active-indicator.{width,height}` = 56 × 32: the 96dp
        // less 20dp a side. Under it, 4dp and the label's line.
        indicator: "h-8 mb-[calc(var(--text-label-medium--line-height)+0.25rem)]",
        // 4dp under the pill, and to 8dp from the rail's edges: 80dp wide.
        text: "top-9 h-(--text-label-medium--line-height) -start-3 -end-3",
        // The middle of those 80dp, less half the label.
        labelPlace: "start-10 -translate-x-1/2 rtl:translate-x-1/2",
        // Starts at the icon's middle, 2dp above its box, as an anchored
        // `Badge` does. Up from the middle of the label's line: half the line,
        // the 32dp to the icon's top, those 2dp, less half the badge's 16dp;
        // twice that as a margin, half of which goes under what is centred. A
        // `translate` would leave it between two pixels where a theme's line
        // is an odd height. The margin at its start is out of use here, and is
        // where the one it has in the line starts from: no room taken from
        // the label at first.
        badgePlace:
          "absolute end-10 -ms-10.5 translate-x-full rtl:-translate-x-full -mt-[calc(3.25rem+var(--text-label-medium--line-height))]",
      },
      // `…expanded.container.width.minimum`; cap with `maxWidth`.
      true: {
        base: "w-55",
        // The whole row is the indicator when expanded, so the destination is
        // just its container: 56dp tall with 16dp of side space.
        destination: "h-14 px-4",
        indicator: "h-14 mb-0",
        // From 8dp after the icon to the pill's 16dp of trailing space.
        text: "top-0 h-14 start-12 end-4",
        labelPlace: "start-0 translate-x-0",
        badgePlace: "relative end-0 ms-2 translate-x-0 mt-0",
      },
    },
    isNarrow: { true: {}, false: {} },
    isActive: {
      true: {
        indicator: "bg-secondary-container",
        icon: "text-on-secondary-container",
      },
      false: {
        icon: "text-on-surface-variant",
        label: "text-on-surface-variant",
      },
    },
  },
  compoundVariants: [
    // `…collapsed.narrow.container.width`: the same pill with 12dp a side,
    // and a label of 72dp at most, 4dp from the rail's edges.
    {
      isExpanded: false,
      isNarrow: true,
      class: {
        base: "w-20",
        destination: "px-3",
        text: "-start-1 -end-1",
        labelPlace: "start-8",
        badgePlace: "end-8",
      },
    },
    // The active label is `secondary` collapsed (`…item.active.label-text
    // .color`) and `on-secondary-container` inside the expanded pill, where it
    // sits on the indicator rather than beside it.
    { isActive: true, isExpanded: false, class: { label: "text-secondary" } },
    {
      isActive: true,
      isExpanded: true,
      class: { label: "text-on-secondary-container" },
    },
  ],
  defaultVariants: { isExpanded: false, isNarrow: false, isActive: false },
});

export type NavigationRailProps = Omit<
  React.ComponentPropsWithoutRef<"nav">,
  "children"
> & {
  /** The destinations, in order. Same shape `BottomNavigation` takes. */
  items: NavigationItem[];
  /** Controlled: the id of the active destination (`null` for none). */
  selectedKey?: string | null;
  /** Uncontrolled starting value. */
  defaultSelectedKey?: string | null;
  /** Fired with the id of the destination that was activated. */
  onSelectionChange?: (key: string) => void;
  /** Horizontal items at 220dp instead of vertical ones at 96dp. */
  isExpanded?: boolean;
  /** 80dp instead of 96dp when collapsed (`…collapsed.narrow`). */
  isNarrow?: boolean;
  /** Above the destinations: a menu button, a FAB, or both. */
  header?: React.ReactNode;
  /** Pinned to the bottom of the rail — an account button, a theme toggle. */
  footer?: React.ReactNode;
};

/**
 * Material navigation rail — the vertical destination list a medium or
 * expanded window carries down its leading edge, in the spec's two states.
 *
 *   <NavigationRail items={items} selectedKey="orders" header={<Fab />} />
 *   <NavigationRail items={items} isExpanded />
 *
 * Spec: https://m3.material.io/components/navigation-rail/overview ·
 * .../specs · .../guidelines · .../accessibility
 *
 * **Collapsed** (the default) is 96dp wide — 80dp with `isNarrow` — with 44dp
 * of top space and vertical items: a 56×32 pill indicator behind a 24dp icon,
 * the label 4dp under it, in a 64dp row
 * (`md.comp.nav-rail.collapsed.container.width`, `…collapsed.top-space`,
 * `…item.container.height`, `…item.vertical.active-indicator.{width,height}`).
 * **Expanded** is the same rail at 220dp — the spec's minimum; widen it up to
 * the 360dp maximum with `className` — with the items turned horizontal: icon
 * then label inside
 * a full-width 56dp pill, 16dp of leading and trailing space
 * (`…expanded.container.width.{minimum,maximum}`,
 * `…item.horizontal.active-indicator.height`,
 * `…item.horizontal.full-width.{leading,trailing}-space`). Both states are one
 * component because they are one component in the spec, and because an app
 * that lets the reader collapse its rail needs the transition between them.
 *
 * **Between the two**, the rail glides: when `isExpanded` changes, each icon,
 * label, badge and indicator moves to its new place in step with the rail's
 * width, in `medium-2` on `emphasized`, with no bounce, and at once under
 * reduced motion. Change the prop on one rail: two rails swapped for each
 * other do not glide. A collapsed rail is 96dp or, with `isNarrow`, 80dp, and
 * its destinations are placed for those: `className` widens the expanded one
 * only. The rail keeps its width in a row too narrow for it.
 *
 * Colours are the tokens: the active indicator is `secondary-container` with
 * an `on-secondary-container` icon, the active label is `secondary`, and
 * everything inactive is `on-surface-variant` (`md.comp.nav-rail.item.*`).
 *
 * Like `BottomNavigation`, this is a `<nav>` of links (items with `href`) or
 * buttons with `aria-current="page"` on the active one — **not** a tab set. A
 * rail navigates; it does not swap a panel, so Tab moves between destinations
 * and the arrow keys are not bound.
 *
 * `header` is the spec's own slot for what sits above the destinations — a
 * menu button, a FAB, or both (its "Configurations" figure). It keeps the 40dp
 * minimum gap the spec asks for (`…item.header-space-minimum`).
 *
 * A destination's `badge` is the kit's `Badge`, read after its name. It sits
 * on the icon; on an expanded rail, where the label follows the icon, a large
 * badge goes to the trailing edge of the pill instead, as Material's badge
 * guidelines ask, and the small dot stays on the icon. Its `badgeColor`
 * draws it in another role than Material's `error` (`Badge`'s `color`). A
 * badge that is cleared shrinks and fades away.
 *
 * Deviations, the two `BottomNavigation` documents: no filled active icon
 * unless the item carries an `activeIcon` (the kit ships no icon library to
 * pull the filled member from), and the baseline rail rather than any
 * Expressive variant.
 */
export function NavigationRail({
  items,
  selectedKey,
  defaultSelectedKey = null,
  onSelectionChange,
  isExpanded = false,
  isNarrow = false,
  header,
  footer,
  className,
  "aria-label": ariaLabel = "Primary",
  ...navProps
}: NavigationRailProps) {
  const [ownKey, setOwnKey] = React.useState(defaultSelectedKey);
  const activeKey = selectedKey !== undefined ? selectedKey : ownKey;

  const s = styles({ isExpanded, isNarrow });

  return (
    <nav
      data-slot="navigation-rail"
      data-expanded={isExpanded || undefined}
      aria-label={ariaLabel}
      className={s.base({ className })}
      {...navProps}
    >
      {header ? (
        <div data-slot="navigation-rail-header" className={s.header()}>
          {header}
        </div>
      ) : (
        // Without a header the destinations still start at the spec's top
        // space, so a rail with and without one line up.
        <div className="h-11 shrink-0" />
      )}

      <ul className={s.list()}>
        {items.map((destination) => (
          <li key={destination.id} className={s.item()}>
            <Destination
              item={destination}
              isActive={destination.id === activeKey}
              isExpanded={isExpanded}
              isNarrow={isNarrow}
              onSelect={() => {
                // Uncontrolled only: a controlled rail follows its own prop.
                if (selectedKey === undefined) setOwnKey(destination.id);
                onSelectionChange?.(destination.id);
              }}
            />
          </li>
        ))}
      </ul>

      {footer ? (
        <div
          data-slot="navigation-rail-footer"
          className="mt-auto flex shrink-0 flex-col items-center gap-2 px-3 pb-5"
        >
          {footer}
        </div>
      ) : null}
    </nav>
  );
}

/** The states the styles read — common to React Aria `Link` and `Button`. */
type DestinationRenderProps = Pick<
  AriaButtonRenderProps,
  "isHovered" | "isPressed" | "isFocusVisible"
>;

function Destination({
  item,
  isActive,
  isExpanded,
  isNarrow,
  onSelect,
}: {
  item: NavigationItem;
  isActive: boolean;
  isExpanded: boolean;
  isNarrow: boolean;
  onSelect: () => void;
}) {
  const s = styles({ isActive, isExpanded, isNarrow });
  const Icon = (isActive && item.activeIcon) || item.icon;
  const name = destinationName(item);
  // The dot stays on the icon; a count goes from the icon to the end of the
  // expanded pill. One that leaves does so where it is.
  const { shown, leaving } = useLeaving(hasBadge(item.badge) ? item : undefined);
  const isDot = shown?.badge === true;
  const badge = shown ? (
    <Badge
      {...leaving}
      value={shown.badge}
      color={shown.badgeColor}
      anchored={isDot}
    />
  ) : null;

  // One anatomy in both states: the same elements stay, and glide.
  const content = ({
    isHovered,
    isPressed,
    isFocusVisible,
  }: DestinationRenderProps) => (
    <span className={s.indicator()}>
      {/* The state layer belongs to the indicator, as in the bar: the
          ripple passes through the pill, not the whole 64dp row. */}
      <StateLayer
        color="on-surface"
        isHovered={isHovered}
        isPressed={isPressed}
        isFocusVisible={isFocusVisible}
        className="rounded-[inherit]"
      />
      <span className={s.iconBox()}>
        <Icon size={24} className={s.icon()} />
        {isDot ? badge : null}
      </span>
      <span className={s.text()}>
        <span className={s.labelBox()}>
          <span className={s.labelPlace()}>
            <Label
              component="span"
              size={isExpanded ? "large" : "medium"}
              className={s.label()}
            >
              {item.label}
            </Label>
          </span>
        </span>
        {badge && !isDot ? (
          <span className={s.badgePlace()}>{badge}</span>
        ) : null}
      </span>
    </span>
  );

  const shared = {
    "data-slot": "navigation-rail-item",
    "data-active": isActive || undefined,
    "aria-current": isActive ? ("page" as const) : undefined,
    "aria-label": name,
    onPress: onSelect,
    className: s.destination(),
  };

  if (item.href !== undefined) {
    return (
      <AriaLink {...shared} href={item.href}>
        {content}
      </AriaLink>
    );
  }

  return <AriaButton {...shared}>{content}</AriaButton>;
}

export default NavigationRail;
